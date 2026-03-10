import { useEffect, useRef } from 'react';
import { useCall } from '../contexts/CallContext';
import { Mic, MicOff, Video, VideoOff, Phone, Maximize2 } from 'lucide-react';

export const VideoCall = () => {
  const {
    currentCall,
    isCallActive,
    localStream,
    remoteStream,
    endCall,
    toggleMute,
    toggleVideo,
    isMuted,
    isVideoOff,
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  if (!currentCall || currentCall.call_type !== 'video') return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col">
      <div className="flex-1 relative">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950">
            <div className="text-center">
              <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-2xl shadow-rose-500/50">
                <Video className="w-16 h-16 text-white" />
              </div>
              <p className="text-2xl text-white font-semibold mb-2">
                {isCallActive ? 'Connecting...' : 'Calling...'}
              </p>
              <p className="text-slate-400">Please wait</p>
            </div>
          </div>
        )}

        <div className="absolute top-6 right-6 w-48 h-36 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 bg-slate-900">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
              <Video className="w-8 h-8 text-slate-600" />
            </div>
          )}
          {isVideoOff && (
            <div className="absolute inset-0 bg-slate-900 flex items-center justify-center">
              <VideoOff className="w-8 h-8 text-slate-400" />
            </div>
          )}
        </div>

        <div className="absolute top-6 left-6">
          <div className="px-6 py-3 rounded-full bg-black/50 backdrop-blur-lg border border-white/10">
            <p className="text-white font-semibold">
              {currentCall.status === 'active' ? 'Connected' : 'Calling...'}
            </p>
          </div>
        </div>
      </div>

      <div className="p-8 bg-gradient-to-t from-black/80 to-transparent backdrop-blur-xl">
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={toggleMute}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg ${
              isMuted
                ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/50'
                : 'bg-white/20 hover:bg-white/30 backdrop-blur-lg'
            }`}
          >
            {isMuted ? (
              <MicOff className="w-7 h-7 text-white" />
            ) : (
              <Mic className="w-7 h-7 text-white" />
            )}
          </button>

          <button
            onClick={toggleVideo}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg ${
              isVideoOff
                ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/50'
                : 'bg-white/20 hover:bg-white/30 backdrop-blur-lg'
            }`}
          >
            {isVideoOff ? (
              <VideoOff className="w-7 h-7 text-white" />
            ) : (
              <Video className="w-7 h-7 text-white" />
            )}
          </button>

          <button
            onClick={endCall}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 flex items-center justify-center transition-all shadow-2xl shadow-rose-500/50 hover:scale-105 transform"
          >
            <Phone className="w-8 h-8 text-white rotate-[135deg]" />
          </button>

          <button className="w-16 h-16 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-lg flex items-center justify-center transition-all shadow-lg">
            <Maximize2 className="w-7 h-7 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};
