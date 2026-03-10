import { useEffect, useState } from 'react';
import { useCall } from '../contexts/CallContext';
import { Phone, Video, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const IncomingCallNotification = () => {
  const { incomingCall, answerCall, rejectCall } = useCall();
  const [callerName, setCallerName] = useState<string>('Unknown');
  const [isRinging, setIsRinging] = useState(false);

  useEffect(() => {
    if (incomingCall) {
      setIsRinging(true);
      loadCallerName();

      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIGGe57OahTQwPVKnm8bVjHAU2jdTyzmYrBSh+zPDck0ELFFux6OmqVhQJQ5zd8sFuIAUsgs/y2Ik1CBhmuuzopk4MDlSp5vG0ZBwGN47V8sxlKgUpftDx3JJACxZasunn');
      audio.loop = true;
      audio.play();

      return () => {
        audio.pause();
        audio.currentTime = 0;
        setIsRinging(false);
      };
    }
  }, [incomingCall]);

  const loadCallerName = async () => {
    if (!incomingCall) return;

    const { data } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', incomingCall.caller_id)
      .maybeSingle();

    if (data) {
      setCallerName(data.display_name);
    }
  };

  if (!incomingCall) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative">
        <div className="absolute inset-0 opacity-50">
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-60 w-60 sm:h-80 sm:w-80 md:h-96 md:w-96 bg-gradient-to-br ${
            incomingCall.call_type === 'video' ? 'from-cyan-500 to-blue-500' : 'from-emerald-500 to-teal-500'
          } rounded-full filter blur-3xl ${isRinging ? 'animate-pulse' : ''}`} />
        </div>

        <div className="relative bg-gradient-to-br from-slate-900 to-slate-950 rounded-3xl p-6 sm:p-8 md:p-12 shadow-2xl border border-white/10 text-center w-full max-w-md">
          <div className={`h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32 mx-auto mb-6 rounded-full bg-gradient-to-br ${
            incomingCall.call_type === 'video' ? 'from-cyan-500 to-blue-500' : 'from-emerald-500 to-teal-500'
          } flex items-center justify-center shadow-2xl ${
            incomingCall.call_type === 'video' ? 'shadow-cyan-500/50' : 'shadow-emerald-500/50'
          } ${isRinging ? 'animate-pulse' : ''}`}>
            {incomingCall.call_type === 'video' ? (
              <Video className="h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 text-white" />
            ) : (
              <Phone className="h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 text-white" />
            )}
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl text-white mb-2">{callerName}</h2>
          <p className="mb-6 text-base text-slate-400 sm:mb-8 sm:text-xl">
            Incoming {incomingCall.call_type} call...
          </p>

          <div className="flex items-center justify-center gap-4 sm:gap-6">
            <button
              onClick={rejectCall}
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 flex items-center justify-center transition-all shadow-2xl shadow-rose-500/50 hover:scale-110 transform"
            >
              <X className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
            </button>

            <button
              onClick={answerCall}
              className={`h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br ${
                incomingCall.call_type === 'video'
                  ? 'from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 shadow-cyan-500/50'
                  : 'from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-emerald-500/50'
              } flex items-center justify-center transition-all shadow-2xl hover:scale-110 transform`}
            >
              {incomingCall.call_type === 'video' ? (
                <Video className="h-10 w-10 sm:h-12 sm:w-12 text-white" />
              ) : (
                <Phone className="h-10 w-10 sm:h-12 sm:w-12 text-white" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
