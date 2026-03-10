import { useState, useEffect } from 'react';
import { MessageCircle, Users, LogOut, Settings, Flame, Compass, Video, Sparkles, MessageSquare, Home, Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Discovery from './Discovery';
import Messages from './Messages';
import Friends from './Friends';
import MeatspaceEnhanced from './MeatspaceEnhanced';
import ComingSoon from './ComingSoon';
import FutureFeatures from './FutureFeatures';
import NotificationPanel from './NotificationPanel';
import CommunityRooms from './CommunityRooms';
import ProfileView from './ProfileView';
import SettingsComponent from './Settings';

type TabId = 'discovery' | 'messages' | 'friends' | 'community' | 'meatspace' | 'calls' | 'future';

export default function MainApp() {
  const [activeTab, setActiveTab] = useState<TabId>('discovery');
  const [selectedProfileForMessage, setSelectedProfileForMessage] = useState<string | null>(null);
  const [showOwnProfile, setShowOwnProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  const { profile, signOut, user } = useAuth();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        setShowUpdatePrompt(true);
      });

      navigator.serviceWorker.ready.then(registration => {
        registration.addEventListener('updatefound', () => {
          setShowUpdatePrompt(true);
        });
      });
    }
  }, []);

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleStartConversation = (profileId: string) => {
    setSelectedProfileForMessage(profileId);
    setActiveTab('messages');
  };

  const handleTabChange = (tabId: TabId) => {
    setActiveTab(tabId);
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const tabs: { id: TabId; icon: typeof Home; label: string }[] = [
    { id: 'discovery', icon: Compass, label: 'Discover' },
    { id: 'friends', icon: Users, label: 'Friends' },
    { id: 'messages', icon: MessageCircle, label: 'Messages' },
    { id: 'community', icon: MessageSquare, label: 'Community' },
    { id: 'meatspace', icon: Flame, label: 'MEATSPACE' },
    { id: 'calls', icon: Video, label: 'Calls' },
    { id: 'future', icon: Sparkles, label: 'Coming Soon' },
  ];

  const primaryMobileTabs = tabs.filter(tab => ['discovery', 'friends', 'messages', 'meatspace'].includes(tab.id));

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gray-100 dark:bg-slate-950 lg:flex lg:overflow-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[88vw] max-w-72 transform border-r border-gray-200 bg-white transition-transform duration-300 dark:border-slate-700 dark:bg-slate-900 lg:static lg:z-auto lg:w-64 lg:max-w-none lg:translate-x-0 lg:flex lg:flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-slate-700 lg:justify-start">
            <button
              onClick={() => handleTabChange('discovery')}
              className="flex min-h-[44px] flex-1 items-center gap-3 rounded-lg bg-gray-100 px-4 py-2 text-left font-semibold text-gray-900 transition-all hover:bg-gray-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <Home className="h-5 w-5" />
              Home
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="ml-3 rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-gray-200 p-3 dark:border-slate-700">
            <button
              onClick={() => {
                setShowOwnProfile(true);
                if (window.innerWidth < 1024) setSidebarOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg bg-gray-100 px-3 py-2.5 text-left transition-all hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              title="View Profile"
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-sm font-bold text-white">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile?.display_name} className="h-full w-full object-cover" />
                ) : (
                  profile?.display_name?.charAt(0) || 'U'
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-gray-900 dark:text-white">{profile?.display_name}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">View Profile</div>
              </div>
            </button>
            <button
              onClick={() => {
                setShowSettings(true);
                if (window.innerWidth < 1024) setSidebarOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 transition-all hover:bg-gray-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              title="Settings"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
            <button
              onClick={signOut}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition-all hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-[100dvh] flex-1 flex-col overflow-hidden bg-gray-50 pb-20 dark:bg-slate-950 lg:min-h-0 lg:pb-0">
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 sm:px-6 lg:px-6">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 transition-all hover:bg-gray-100 dark:hover:bg-slate-800 lg:hidden"
                title="Open menu"
              >
                <Menu className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              </button>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="hidden rounded-lg p-2 transition-all hover:bg-gray-100 dark:hover:bg-slate-800 lg:block"
                title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                ) : (
                  <Menu className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                )}
              </button>
              <h1 className="truncate text-lg font-bold text-gray-900 dark:text-white sm:text-2xl">
                {tabs.find(t => t.id === activeTab)?.label}
              </h1>
            </div>
            <div className="flex flex-shrink-0 items-center">
              <NotificationPanel />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto bg-gray-50 dark:bg-slate-950">
          <div className="mx-auto h-full max-w-[1400px] px-0 sm:px-0 lg:px-0">
            {activeTab === 'discovery' && <Discovery onStartConversation={handleStartConversation} />}
            {activeTab === 'messages' && (
              <Messages
                selectedProfileId={selectedProfileForMessage}
                onConversationOpened={() => setSelectedProfileForMessage(null)}
              />
            )}
            {activeTab === 'friends' && <Friends onStartChat={handleStartConversation} />}
            {activeTab === 'community' && <CommunityRooms />}
            {activeTab === 'meatspace' && <MeatspaceEnhanced />}
            {activeTab === 'calls' && <ComingSoon feature="calls" />}
            {activeTab === 'future' && <FutureFeatures />}
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 px-2 py-2 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {primaryMobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl px-2 py-2 text-[11px] font-medium transition-all ${
                  isActive
                    ? 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                <Icon className="mb-1 h-5 w-5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showOwnProfile && user && (
        <ProfileView
          profileId={user.id}
          onClose={() => setShowOwnProfile(false)}
        />
      )}

      {showSettings && (
        <SettingsComponent onClose={() => setShowSettings(false)} />
      )}

      {showUpdatePrompt && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg dark:bg-slate-800">
            <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">App Update Available</h3>
            <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
              A new version of the app is available. Please refresh to update to the latest version.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowUpdatePrompt(false)}
                className="flex-1 rounded-lg bg-gray-100 px-4 py-2 font-medium text-gray-900 transition-all hover:bg-gray-200 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
              >
                Later
              </button>
              <button
                onClick={handleRefresh}
                className="flex-1 rounded-lg bg-blue-500 px-4 py-2 font-medium text-white transition-all hover:bg-blue-600"
              >
                Refresh Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
