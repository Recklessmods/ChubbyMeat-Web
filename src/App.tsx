import { useState, useEffect, Component, ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { CallProvider } from './contexts/CallContext';
import { ToastProvider } from './contexts/ToastContext';
import { ThemeProvider } from './contexts/ThemeContext';
import LandingPage from './components/LandingPage';
import AuthPages from './components/AuthPages';
import MainApp from './components/MainApp';
import AgeVerificationModal from './components/AgeVerificationModal';
import BetaNotice from './components/BetaNotice';
import ToastContainer from './components/ToastContainer';
import { supabase } from './lib/supabase';
import { REDIRECT_CONFIG } from './config/redirects';

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <div className="text-6xl mb-4">😕</div>
            <h1 className="text-2xl font-bold text-white mb-4">Something went wrong</h1>
            <p className="text-slate-400 mb-6">
              The app encountered an error. Please refresh the page to continue.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white rounded-lg font-bold hover:from-rose-600 hover:to-fuchsia-600 transition-all"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const [view, setView] = useState<'landing' | 'login' | 'signup' | 'app'>('landing');
  const [ageVerified, setAgeVerified] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { user, loading } = useAuth();

  useEffect(() => {
    const verified = localStorage.getItem('ageVerified');
    if (verified === 'true') {
      setAgeVerified(true);
    }
  }, []);

  const handleAgeVerification = (verified: boolean) => {
    if (verified) {
      localStorage.setItem('ageVerified', 'true');
      setAgeVerified(true);
    } else {
      window.location.href = REDIRECT_CONFIG.AGE_VERIFICATION_FAIL_URL;
    }
  };

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    if (user) {
      loadTheme();
    }
  }, [user]);

  const loadTheme = async () => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('theme')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (error) {
        console.error('Theme load error:', error);
        applyTheme('dark');
        return;
      }

      if (data?.theme) {
        applyTheme(data.theme);
      } else {
        applyTheme('dark');
      }
    } catch (err) {
      console.error('Theme load exception:', err);
      applyTheme('dark');
    }
  };

  const applyTheme = (selectedTheme: 'light' | 'dark' | 'auto') => {
    let finalTheme = selectedTheme;

    if (selectedTheme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      finalTheme = prefersDark ? 'dark' : 'light';
    }

    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(finalTheme);
  };

  if (!ageVerified) {
    return <AgeVerificationModal onVerify={handleAgeVerification} />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-white mb-4">Connection Error</h1>
          <p className="text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => {
              setError(null);
              window.location.reload();
            }}
            className="px-6 py-3 bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white rounded-lg font-bold hover:from-rose-600 hover:to-fuchsia-600 transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Loading ChubbyMeat...</p>
          <p className="text-slate-400 text-sm mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <ErrorBoundary>
        <MainApp />
      </ErrorBoundary>
    );
  }

  if (view === 'landing') {
    return (
      <ErrorBoundary>
        <LandingPage
          onGetStarted={() => setView('signup')}
          onLogin={() => setView('login')}
        />
      </ErrorBoundary>
    );
  }

  if (view === 'login' || view === 'signup') {
    return (
      <ErrorBoundary>
        <AuthPages
          mode={view}
          onBack={() => setView('landing')}
          onSuccess={() => setView('app')}
        />
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white text-lg">Initializing...</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <ThemeProvider>
            <NotificationProvider>
              <CallProvider>
                <BetaNotice />
                <AppContent />
                <ToastContainer />
              </CallProvider>
            </NotificationProvider>
          </ThemeProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
