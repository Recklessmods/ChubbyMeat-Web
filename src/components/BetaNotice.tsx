import { X, AlertCircle } from 'lucide-react';
import { useState } from 'react';

export default function BetaNotice() {
  const [isVisible, setIsVisible] = useState(true);

  const handleClose = () => {
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-40 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500">
      <div className="max-w-full px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <AlertCircle className="w-5 h-5 text-white flex-shrink-0" />
            <p className="text-white font-semibold text-sm sm:text-base leading-tight">
              This is a beta version. Not everything may work properly, but we're working to improve it.
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-white/90 hover:text-white transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
