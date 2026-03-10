import { useState } from 'react';
import { Heart, Mail, Lock, User, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface AuthPagesProps {
  mode: 'login' | 'signup';
  onBack: () => void;
  onSuccess: () => void;
}

export default function AuthPages({ mode, onBack, onSuccess }: AuthPagesProps) {
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { signIn, signUp } = useAuth();
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          setError(error.message);
          addToast({
            type: 'error',
            title: 'Sign In Failed',
            message: error.message,
            sound: true,
          });
        } else {
          addToast({
            type: 'success',
            title: 'Welcome Back!',
            message: 'You have been signed in successfully',
            sound: true,
          });
          onSuccess();
        }
      } else {
        if (!username || !displayName) {
          setError('Please fill in all fields');
          addToast({
            type: 'warning',
            title: 'Missing Information',
            message: 'Please fill in all fields',
            sound: true,
          });
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, username, displayName);
        if (error) {
          setError(error.message);
          addToast({
            type: 'error',
            title: 'Sign Up Failed',
            message: error.message,
            sound: true,
          });
        } else {
          addToast({
            type: 'success',
            title: 'Account Created!',
            message: 'Welcome to Chubby Meat!',
            sound: true,
          });
          onSuccess();
        }
      }
    } catch (err) {
      const errorMsg = 'An unexpected error occurred';
      setError(errorMsg);
      addToast({
        type: 'error',
        title: 'Error',
        message: errorMsg,
        sound: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 opacity-40">
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-gradient-to-br from-rose-500 via-pink-500 to-orange-500 rounded-full filter blur-3xl animate-pulse" />
        <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 rounded-full filter blur-3xl animate-pulse delay-1000" />
        <div className="absolute bottom-0 left-1/4 w-[550px] h-[550px] bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500 rounded-full filter blur-3xl animate-pulse delay-2000" />
        <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-gradient-to-br from-amber-500 via-yellow-500 to-orange-500 rounded-full filter blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-gradient-to-br from-fuchsia-500 via-purple-500 to-pink-500 rounded-full filter blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }} />
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/50 to-slate-950 pointer-events-none" />

      <button
        onClick={onBack}
        className="absolute top-8 left-8 flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 transition-all duration-300 z-10"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 rounded-2xl mb-4 shadow-2xl shadow-fuchsia-500/50 animate-pulse">
            <User className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            {isLogin ? 'Welcome Back' : 'Join Chubby Meat'}
          </h1>
          <p className="text-slate-300 text-lg">
            {isLogin ? 'Sign in to continue your journey' : 'Create your account and start connecting'}
          </p>
        </div>

        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-300">Username</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 outline-none transition-all text-white placeholder-slate-500"
                      placeholder="Choose a username"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-300">Display Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20 outline-none transition-all text-white placeholder-slate-500"
                      placeholder="Your name"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium mb-2 text-slate-300">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/5 border border-white/10 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all text-white placeholder-slate-500"
                  placeholder="your@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-slate-300">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/5 border border-white/10 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all text-white placeholder-slate-500"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-all duration-300 shadow-2xl shadow-fuchsia-500/50 hover:shadow-fuchsia-500/70 hover:scale-105 transform flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {isLogin ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'}
                  <Heart className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-slate-300 hover:text-white transition-colors text-lg"
            >
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span className="bg-gradient-to-r from-rose-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent font-bold">{isLogin ? 'Sign Up' : 'Sign In'}</span>
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
