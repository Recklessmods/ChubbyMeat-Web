import { useToast } from '../contexts/ToastContext';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div
      className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-[10000] max-w-sm w-full sm:w-96 space-y-2 pointer-events-none px-2 sm:px-0"
      role="region"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function Toast({ toast, onClose }: { toast: any; onClose: () => void }) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (toast.duration && toast.duration > 0) {
        setIsExiting(true);
        const exitTimer = setTimeout(onClose, 200);
        return () => clearTimeout(exitTimer);
      }
    }, toast.duration ?? 4000);
    return () => clearTimeout(timer);
  }, [toast.duration, onClose]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(onClose, 200);
  };

  const getStyles = () => {
    switch (toast.type) {
      case 'success':
        return {
          bg: 'from-emerald-500/20 to-green-500/10',
          border: 'border-emerald-500/30',
          icon: <CheckCircle className="w-5 h-5 text-emerald-400" />,
          title: 'text-emerald-100',
        };
      case 'error':
        return {
          bg: 'from-red-500/20 to-rose-500/10',
          border: 'border-red-500/30',
          icon: <AlertCircle className="w-5 h-5 text-red-400" />,
          title: 'text-red-100',
        };
      case 'warning':
        return {
          bg: 'from-amber-500/20 to-orange-500/10',
          border: 'border-amber-500/30',
          icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
          title: 'text-amber-100',
        };
      case 'info':
      default:
        return {
          bg: 'from-cyan-500/20 to-blue-500/10',
          border: 'border-cyan-500/30',
          icon: <Info className="w-5 h-5 text-cyan-400" />,
          title: 'text-cyan-100',
        };
    }
  };

  const styles = getStyles();

  return (
    <div
      className={`pointer-events-auto ${isExiting ? 'animate-out slide-out-to-right-96 fade-out' : 'animate-in slide-in-from-right-96 fade-in'} duration-300 p-4 rounded-xl border backdrop-blur-xl bg-gradient-to-br ${styles.bg} ${styles.border} shadow-2xl hover:shadow-3xl transition-shadow`}
      role="status"
      aria-atomic="true"
    >
      <div className="flex gap-3 items-start">
        <div className="flex-shrink-0 mt-0.5 animate-pulse">{styles.icon}</div>
        <div className="flex-1 min-w-0">
          <p className={`font-bold text-sm ${styles.title}`}>{toast.title}</p>
          {toast.message && (
            <p className="text-xs text-slate-300 mt-1">{toast.message}</p>
          )}
        </div>
        <button
          onClick={handleClose}
          className="flex-shrink-0 ml-2 p-1 hover:bg-white/20 rounded transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4 text-slate-400 hover:text-slate-200" />
        </button>
      </div>
    </div>
  );
}
