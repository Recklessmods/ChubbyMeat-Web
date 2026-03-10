import { useEffect, useRef, useState } from 'react';
import { useCall } from '../contexts/CallContext';
import { Mic, MicOff, Phone, Volume2 } from 'lucide-react';

export const VoiceCall = () => {
  const {
    currentCall,
    isCallActive,
    localStream,
    remoteStream,
    endCall,
    toggleMute,
    isMuted,
  } = useCall();

  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (!isCallActive) return;

    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isCallActive]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!currentCall || currentCall.call_type !== 'voice') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
      <audio ref={remoteAudioRef} autoPlay />

      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-1/4 left-1/4 h-60 w-60 sm:h-80 sm:w-80 md:h-96 md:w-96 bg-emerald-500 rounded-full filter blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 h-60 w-60 sm:h-80 sm:w-80 md:h-96 md:w-96 bg-cyan-500 rounded-full filter blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 text-center">
        <div className="mx-auto mb-6 h-28 w-28 rounded-full sm:mb-8 sm:h-36 sm:w-36 md:h-40 md:w-40 bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-2xl shadow-emerald-500/50 animate-pulse">
          <Volume2 className="h-16 w-16 sm:h-20 sm:w-20 text-white" />
        </div>

        <h2 className="mb-3 text-3xl font-bold text-white sm:mb-4 sm:text-4xl">
          {isCallActive ? 'Voice Call' : 'Calling...'}
        </h2>

        {isCallActive && (
          <div className="mb-6 text-xl font-mono text-emerald-400 sm:mb-8 sm:text-2xl">
            {formatDuration(callDuration)}
          </div>
        )}

        {!isCallActive && (
          <p className="mb-6 text-base text-slate-400 sm:mb-8 sm:text-lg">Connecting...</p>
        )}

        <div className="flex items-center justify-center gap-4 sm:gap-6 mt-12">
          <button
            onClick={toggleMute}
            className={`h-16 w-16 sm:h-20 sm:w-20 rounded-full flex items-center justify-center transition-all shadow-lg transform hover:scale-105 ${
              isMuted
                ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/50'
                : 'bg-white/20 hover:bg-white/30 backdrop-blur-lg shadow-white/20'
            }`}
          >
            {isMuted ? (
              <MicOff className="h-7 w-7 text-white sm:h-9 sm:w-9" />
            ) : (
              <Mic className="h-7 w-7 text-white sm:h-9 sm:w-9" />
            )}
          </button>

          <button
            onClick={endCall}
            className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 flex items-center justify-center transition-all shadow-2xl shadow-rose-500/50 hover:scale-110 transform"
          >
            <Phone className="h-8 w-8 sm:h-10 sm:w-10 text-white rotate-[135deg]" />
          </button>
        </div>

        <div className="mt-12 flex items-center justify-center gap-4">
          <div className={`w-3 h-3 rounded-full ${localStream ? 'bg-emerald-500' : 'bg-slate-600'} animate-pulse`} />
          <span className="text-slate-400 text-sm">
            {localStream ? 'Microphone Active' : 'No Audio'}
          </span>
        </div>
      </div>
    </div>
  );
};
