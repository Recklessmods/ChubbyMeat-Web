import { useState } from 'react';
import { Shield, Copy, Check, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface TwoFactorAuthProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export default function TwoFactorAuth({ enabled, onToggle }: TwoFactorAuthProps) {
  const { user } = useAuth();
  const [showSetup, setShowSetup] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const generateSecret = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-2fa-secret`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: user?.email }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate secret');
      }

      const data = await response.json();
      setSecret(data.secret);
      setQrCode(data.qrCode);

      const codes = Array.from({ length: 10 }, () =>
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );
      setBackupCodes(codes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate 2FA secret');
    } finally {
      setLoading(false);
    }
  };

  const confirmSetup = async () => {
    try {
      if (!verificationCode.trim()) {
        setError('Please enter verification code');
        return;
      }

      if (verificationCode.length !== 6) {
        setError('Verification code must be 6 digits');
        return;
      }

      setConfirming(true);
      setError('');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-2fa-setup`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: user?.id,
            secret,
            code: verificationCode,
            backupCodes,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Invalid verification code');
      }

      onToggle(true);
      setShowSetup(false);
      setSecret(null);
      setQrCode(null);
      setBackupCodes([]);
      setVerificationCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify code');
    } finally {
      setConfirming(false);
    }
  };

  const disableTwoFactor = async () => {
    try {
      setLoading(true);
      setError('');

      const { error: updateError } = await supabase
        .from('two_factor_auth')
        .update({
          enabled: false,
          secret: null,
          backup_codes: null,
        })
        .eq('user_id', user?.id);

      if (updateError) throw updateError;

      onToggle(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!showSetup && enabled) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/30">
          <div>
            <p className="font-medium text-emerald-700 dark:text-emerald-300">
              Two-factor authentication is enabled
            </p>
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              Your account is protected
            </p>
          </div>
          <button
            onClick={disableTwoFactor}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
          >
            Disable 2FA
          </button>
        </div>
      </div>
    );
  }

  if (!showSetup) {
    return (
      <button
        onClick={() => {
          setShowSetup(true);
          generateSecret();
        }}
        className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 text-white font-medium hover:shadow-lg hover:shadow-pink-500/50 transition-all disabled:opacity-50"
        disabled={loading}
      >
        {loading ? 'Setting up...' : 'Enable Two-Factor Authentication'}
      </button>
    );
  }

  return (
    <div className="space-y-4 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
      <h3 className="font-semibold text-lg dark:text-white">Setup Two-Factor Authentication</h3>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {qrCode && (
        <div className="space-y-4">
          <div>
            <p className="text-sm dark:text-slate-400 text-gray-500 mb-3">
              Scan this code with an authenticator app (Google Authenticator, Authy, Microsoft Authenticator, etc.)
            </p>
            <div className="bg-white p-4 rounded-lg flex justify-center">
              <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
            </div>
          </div>

          {secret && (
            <div>
              <p className="text-sm dark:text-slate-400 text-gray-500 mb-2">
                Or enter this key manually:
              </p>
              <div className="flex items-center gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <code className="flex-1 font-mono text-sm break-all dark:text-slate-200 text-gray-300">{secret}</code>
                <button
                  onClick={() => copyToClipboard(secret)}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4 dark:text-slate-400 text-gray-500" />
                  )}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium dark:text-slate-300 text-gray-400 mb-2">
              Enter 6-digit code from your app
            </label>
            <input
              type="text"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              className="w-full px-4 py-2 rounded-lg dark:bg-slate-800 bg-gray-900 dark:text-white text-white dark:border-slate-700 border-gray-800 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-center text-lg tracking-widest"
            />
          </div>

          {backupCodes.length > 0 && (
            <div>
              <p className="text-sm font-medium dark:text-slate-300 text-gray-400 mb-2">
                Save these backup codes in a secure place:
              </p>
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {backupCodes.map((code, idx) => (
                  <code
                    key={idx}
                    className="text-sm font-mono dark:text-slate-200 text-gray-300 p-2 bg-white dark:bg-slate-700 rounded"
                  >
                    {code}
                  </code>
                ))}
              </div>
              <button
                onClick={() => copyToClipboard(backupCodes.join('\n'))}
                className="mt-2 w-full px-3 py-2 text-sm rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Copy all codes
              </button>
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowSetup(false);
                setSecret(null);
                setQrCode(null);
                setBackupCodes([]);
                setVerificationCode('');
                setError('');
              }}
              className="flex-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={confirmSetup}
              disabled={confirming || verificationCode.length !== 6}
              className="flex-1 px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 text-white font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {confirming ? 'Confirming...' : 'Confirm & Enable'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
