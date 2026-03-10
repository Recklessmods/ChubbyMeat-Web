import { useState } from 'react';
import { AlertTriangle, ShieldAlert, Lightbulb, Mail } from 'lucide-react';
import { CONTACT_EMAIL } from '../config/api';

interface AgeVerificationModalProps {
  onVerify: (verified: boolean) => void;
}

export default function AgeVerificationModal({ onVerify }: AgeVerificationModalProps) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Age Verification Required
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            This platform contains adult content and is restricted to users 18 years and older
          </p>
        </div>

        <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-gray-700 dark:text-gray-300">
              <p className="font-semibold mb-1">Important Notice</p>
              <p>
                By entering this site, you confirm that you are at least 18 years old and agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          </div>
        </div>

        <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-red-500/10 border border-amber-500/20">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-gray-700 dark:text-gray-300">
              <p className="font-semibold text-amber-300 mb-1">New Site - Please Be Respectful</p>
              <p>We're just getting started! Help us build a welcoming community.</p>
            </div>
          </div>
        </div>

        <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-500/20">
          <div className="flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-gray-700 dark:text-gray-300">
              <p className="font-semibold text-cyan-300 mb-1">Have Feature Ideas?</p>
              <div className="flex items-center gap-1 flex-wrap">
                <span>Send to</span>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-cyan-400 hover:text-cyan-300 transition-colors inline-flex items-center gap-1"
                >
                  <Mail className="w-3 h-3" />
                  {CONTACT_EMAIL}
                </a>
                <span>and get credited!</span>
              </div>
            </div>
          </div>
        </div>

        <label className="flex items-start gap-3 mb-6 cursor-pointer group">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-1 w-5 h-5 rounded border-2 border-gray-300 dark:border-slate-700 checked:bg-red-500 checked:border-red-500 focus:ring-2 focus:ring-red-500/20 cursor-pointer"
          />
          <span className="text-gray-700 dark:text-gray-300 text-sm group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
            I certify that I am 18 years of age or older and agree to the Terms of Service and Privacy Policy
          </span>
        </label>

        <div className="flex gap-3">
          <button
            onClick={() => onVerify(false)}
            className="flex-1 px-6 py-3 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-900 dark:text-white font-medium transition-all"
          >
            Exit
          </button>
          <button
            onClick={() => onVerify(true)}
            disabled={!checked}
            className="flex-1 px-6 py-3 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-500/30"
          >
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}
