import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import SimplePeer from 'simple-peer';

interface Call {
  id: string;
  caller_id: string;
  receiver_id: string;
  call_type: 'video' | 'voice';
  status: 'pending' | 'active' | 'ended' | 'rejected' | 'missed';
  started_at: string;
  answered_at?: string;
  ended_at?: string;
}

interface CallContextType {
  currentCall: Call | null;
  incomingCall: Call | null;
  isCallActive: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  initiateCall: (receiverId: string, callType: 'video' | 'voice') => Promise<void>;
  answerCall: () => Promise<void>;
  rejectCall: () => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleVideo: () => void;
  isMuted: boolean;
  isVideoOff: boolean;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within CallProvider');
  }
  return context;
};

export const CallProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [currentCall, setCurrentCall] = useState<Call | null>(null);
  const [incomingCall, setIncomingCall] = useState<Call | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const peerRef = useRef<SimplePeer.Instance | null>(null);
  const callChannelRef = useRef<any>(null);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`calls:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'calls',
          filter: `receiver_id=eq.${user.id}`,
        },
        async (payload) => {
          const newCall = payload.new as Call;
          if (newCall.status === 'pending') {
            setIncomingCall(newCall);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'calls',
          filter: `caller_id=eq.${user.id}`,
        },
        (payload) => {
          const updatedCall = payload.new as Call;
          if (updatedCall.status === 'accepted' && currentCall?.id === updatedCall.id) {
            setCurrentCall(updatedCall);
          } else if (updatedCall.status === 'rejected' || updatedCall.status === 'ended') {
            cleanup();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'calls',
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          const updatedCall = payload.new as Call;
          if (updatedCall.status === 'ended' && currentCall?.id === updatedCall.id) {
            cleanup();
          }
        }
      )
      .subscribe();

    callChannelRef.current = channel;

    return () => {
      channel.unsubscribe();
    };
  }, [user]);

  useEffect(() => {
    if (!currentCall) return;

    const signalChannel = supabase
      .channel(`call_signals:${currentCall.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_signals',
          filter: `call_id=eq.${currentCall.id}`,
        },
        async (payload) => {
          const signal = payload.new;
          if (signal.sender_id === user?.id) return;

          if (peerRef.current) {
            if (signal.signal_type === 'offer' || signal.signal_type === 'answer') {
              peerRef.current.signal(signal.signal_data);
            } else if (signal.signal_type === 'ice-candidate') {
              peerRef.current.signal(signal.signal_data);
            }
          }
        }
      )
      .subscribe();

    return () => {
      signalChannel.unsubscribe();
    };
  }, [currentCall, user]);

  const initiateCall = async (receiverId: string, callType: 'video' | 'voice') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video',
        audio: true,
      });

      setLocalStream(stream);

      const { data: call, error } = await supabase
        .from('calls')
        .insert({
          caller_id: user!.id,
          receiver_id: receiverId,
          call_type: callType,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentCall(call);

      const peer = new SimplePeer({
        initiator: true,
        trickle: true,
        stream: stream,
      });

      peer.on('signal', async (signal) => {
        await supabase.from('call_signals').insert({
          call_id: call.id,
          sender_id: user!.id,
          signal_type: signal.type === 'offer' ? 'offer' : 'ice-candidate',
          signal_data: signal,
        });
      });

      peer.on('stream', (remoteStream) => {
        setRemoteStream(remoteStream);
        setIsCallActive(true);
      });

      peer.on('error', (err) => {
        console.error('Peer error:', err);
        endCall();
      });

      peerRef.current = peer;
    } catch (error) {
      console.error('Error initiating call:', error);
    }
  };

  const answerCall = async () => {
    if (!incomingCall) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: incomingCall.call_type === 'video',
        audio: true,
      });

      setLocalStream(stream);
      setCurrentCall(incomingCall);
      setIncomingCall(null);

      await supabase
        .from('calls')
        .update({ status: 'active', answered_at: new Date().toISOString() })
        .eq('id', incomingCall.id);

      const peer = new SimplePeer({
        initiator: false,
        trickle: true,
        stream: stream,
      });

      peer.on('signal', async (signal) => {
        await supabase.from('call_signals').insert({
          call_id: incomingCall.id,
          sender_id: user!.id,
          signal_type: signal.type === 'answer' ? 'answer' : 'ice-candidate',
          signal_data: signal,
        });
      });

      peer.on('stream', (remoteStream) => {
        setRemoteStream(remoteStream);
        setIsCallActive(true);
      });

      peer.on('error', (err) => {
        console.error('Peer error:', err);
        endCall();
      });

      peerRef.current = peer;

      const { data: signals } = await supabase
        .from('call_signals')
        .select('*')
        .eq('call_id', incomingCall.id)
        .order('created_at', { ascending: true });

      if (signals) {
        for (const signal of signals) {
          if (signal.sender_id !== user?.id) {
            peer.signal(signal.signal_data);
          }
        }
      }
    } catch (error) {
      console.error('Error answering call:', error);
    }
  };

  const rejectCall = async () => {
    if (!incomingCall) return;

    await supabase
      .from('calls')
      .update({ status: 'rejected', ended_at: new Date().toISOString() })
      .eq('id', incomingCall.id);

    setIncomingCall(null);
  };

  const endCall = async () => {
    if (currentCall) {
      await supabase
        .from('calls')
        .update({ status: 'ended', ended_at: new Date().toISOString() })
        .eq('id', currentCall.id);
    }

    cleanup();
  };

  const cleanup = () => {
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }

    setRemoteStream(null);
    setCurrentCall(null);
    setIsCallActive(false);
    setIsMuted(false);
    setIsVideoOff(false);
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  return (
    <CallContext.Provider
      value={{
        currentCall,
        incomingCall,
        isCallActive,
        localStream,
        remoteStream,
        initiateCall,
        answerCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleVideo,
        isMuted,
        isVideoOff,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};
