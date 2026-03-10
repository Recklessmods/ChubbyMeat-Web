import { useState, useEffect } from 'react';
import { X, Bell, Lock, MessageSquare, User, LogOut, ChevronRight, Menu, Briefcase, Heart, MapPin, Users, Award, Link, Save, Moon, Sun } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTheme } from '../contexts/ThemeContext';
import { THEME_OPTIONS, THEME_LABELS } from '../constants/themes';
import ProfilePhotoManager from './ProfilePhotoManager';
import ProfilePictureUpload from './ProfilePictureUpload';

interface SettingsProps {
  onClose: () => void;
}

interface ProfileData {
  id?: string;
  display_name: string;
  bio: string;
  age: number | null;
  height: number | null;
  job_title: string | null;
  company: string | null;
  years_experience: number | null;
  income_level: string | null;
  relationship_status: string | null;
  relationship_goal: string | null;
  communication_style: string | null;
  living_situation: string | null;
  living_with: string[] | null;
  website: string | null;
  instagram: string | null;
  twitter: string | null;
  tiktok: string | null;
  occupation: string | null;
  education: string | null;
  languages: string[] | null;
  pets: string[] | null;
  smoking: string | null;
  drinking: string | null;
  exercise: string | null;
  diet: string | null;
  personality_type: string | null;
  zodiac_sign: string | null;
  interests: string[] | null;
  profile_photo_url?: string | null;
  avatar_url: string | null;
  belly_size: number | null;
  beard_level: number | null;
  hairiness: number | null;
  thickness: number | null;
  body_type: string | null;
}

export default function Settings({ onClose }: SettingsProps) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'my-account' | 'profiles' | 'privacy' | 'notifications' | 'appearance' | 'accessibility' | 'voice-video' | 'text-images' | 'keybinds' | 'language' | 'advanced'>('my-account');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteEmailConfirm, setDeleteEmailConfirm] = useState('');
  const [settings, setSettings] = useState({
    notifications: true,
    soundEnabled: true,
    privateProfile: false,
    onlineStatus: true,
    messageRequests: true,
    activityStatus: true,
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Failed to load profile:', error);
      }

      if (data) {
        setProfile(data);
      } else {
        setProfile({
          id: user.id,
          display_name: '',
          bio: '',
          age: null,
          height: null,
          job_title: null,
          company: null,
          years_experience: null,
          income_level: null,
          relationship_status: null,
          relationship_goal: null,
          communication_style: null,
          living_situation: null,
          living_with: null,
          website: null,
          instagram: null,
          twitter: null,
          tiktok: null,
          occupation: null,
          education: null,
          languages: null,
          pets: null,
          smoking: null,
          drinking: null,
          avatar_url: null,
          profile_photo_url: null,
        });
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update(profile)
        .eq('id', user.id);

      if (!error) {
        addToast({
          type: 'success',
          title: 'Profile saved',
          duration: 2000,
        });
      } else {
        addToast({
          type: 'error',
          title: 'Failed to save profile',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      addToast({
        type: 'error',
        title: 'Failed to save profile',
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof ProfileData, value: any) => {
    setProfile(prev => prev ? { ...prev, [field]: value } : null);
  };

  const updateArrayField = (field: keyof ProfileData, value: string) => {
    if (!profile) return;
    const arr = (profile[field] as string[]) || [];
    const newArr = arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];
    updateField(field, newArr);
  };

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveSettings = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          notifications: settings.notifications,
          sound_enabled: settings.soundEnabled,
          private_profile: settings.privateProfile,
          online_status: settings.onlineStatus,
          message_requests: settings.messageRequests,
          activity_status: settings.activityStatus,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });

      if (!error) {
        addToast({
          type: 'success',
          title: 'Settings saved',
          duration: 2000,
        });
      } else {
        addToast({
          type: 'error',
          title: 'Failed to save settings',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      addToast({
        type: 'error',
        title: 'Failed to save settings',
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) {
      addToast({
        type: 'error',
        title: 'No email found',
        duration: 3000,
      });
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        addToast({
          type: 'error',
          title: error.message,
          duration: 3000,
        });
      } else {
        addToast({
          type: 'success',
          title: 'Password reset email sent',
          description: 'Check your email for instructions',
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('Password reset error:', error);
      addToast({
        type: 'error',
        title: 'Failed to send reset email',
        duration: 3000,
      });
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail.trim()) {
      addToast({
        type: 'error',
        title: 'Please enter a new email address',
        duration: 3000,
      });
      return;
    }

    if (newEmail === user?.email) {
      addToast({
        type: 'error',
        title: 'New email must be different from current email',
        duration: 3000,
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      addToast({
        type: 'error',
        title: 'Please enter a valid email address',
        duration: 3000,
      });
      return;
    }

    setEmailLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });

      if (error) {
        addToast({
          type: 'error',
          title: error.message,
          duration: 3000,
        });
      } else {
        addToast({
          type: 'success',
          title: 'Email change confirmation sent',
          description: 'Check both your old and new email for confirmation links',
          duration: 4000,
        });
        setShowEmailModal(false);
        setNewEmail('');
      }
    } catch (error) {
      console.error('Email change error:', error);
      addToast({
        type: 'error',
        title: 'Failed to change email',
        duration: 3000,
      });
    } finally {
      setEmailLoading(false);
    }
  };

  const [twoFASetup, setTwoFASetup] = useState({
    secret: '',
    qrCode: '',
    verificationCode: '',
  });
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [showTwoFAModal, setShowTwoFAModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  const loadTwoFAStatus = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('two_factor_auth')
        .select('enabled')
        .eq('user_id', user.id)
        .maybeSingle();

      setTwoFAEnabled(!!data?.enabled);
    } catch (error) {
      console.error('Failed to load 2FA status:', error);
    }
  };

  useEffect(() => {
    loadTwoFAStatus();
  }, [user?.id]);

  const handleGenerateTwoFASecret = async () => {
    if (!user?.email) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-2fa-secret`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ''}`,
          },
          body: JSON.stringify({ email: user.email }),
        }
      );

      const data = await response.json();
      setTwoFASetup({
        secret: data.secret,
        qrCode: data.qrCode,
        verificationCode: '',
      });
      setShowTwoFAModal(true);
    } catch (error) {
      console.error('Error generating 2FA secret:', error);
      addToast({
        type: 'error',
        title: 'Failed to generate 2FA setup',
        duration: 3000,
      });
    }
  };

  const handleVerifyAndEnable2FA = async () => {
    if (!user || !twoFASetup.verificationCode) {
      addToast({
        type: 'error',
        title: 'Please enter verification code',
        duration: 3000,
      });
      return;
    }

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-2fa-setup`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ''}`,
          },
          body: JSON.stringify({
            secret: twoFASetup.secret,
            token: twoFASetup.verificationCode,
          }),
        }
      );

      const data = await response.json();

      if (data.valid) {
        const { error } = await supabase
          .from('two_factor_auth')
          .upsert({
            user_id: user.id,
            enabled: true,
            secret: twoFASetup.secret,
            backup_codes: data.backupCodes || [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });

        if (!error) {
          setTwoFAEnabled(true);
          setShowTwoFAModal(false);
          addToast({
            type: 'success',
            title: '2FA enabled successfully',
            duration: 3000,
          });
        }
      } else {
        addToast({
          type: 'error',
          title: 'Invalid verification code',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Error verifying 2FA:', error);
      addToast({
        type: 'error',
        title: 'Failed to enable 2FA',
        duration: 3000,
      });
    }
  };

  const handleDisable2FA = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('two_factor_auth')
        .update({ enabled: false })
        .eq('user_id', user.id);

      if (!error) {
        setTwoFAEnabled(false);
        addToast({
          type: 'success',
          title: '2FA disabled',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      addToast({
        type: 'error',
        title: 'Failed to disable 2FA',
        duration: 3000,
      });
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      addToast({
        type: 'success',
        title: 'Logged out successfully',
        duration: 2000,
      });
      onClose();
    } catch (error) {
      console.error('Error logging out:', error);
      addToast({
        type: 'error',
        title: 'Failed to logout',
        duration: 3000,
      });
    }
  };

  const handleExportData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

      const { data: friends } = await supabase
        .from('friends')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`);

      const exportData = {
        exportDate: new Date().toISOString(),
        user: {
          id: user.id,
          email: user.email,
        },
        profile,
        messages,
        friends,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `data-export-${new Date().getTime()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      addToast({
        type: 'success',
        title: 'Data exported successfully',
        duration: 3000,
      });
    } catch (error) {
      console.error('Error exporting data:', error);
      addToast({
        type: 'error',
        title: 'Failed to export data',
        duration: 3000,
      });
    }
  };

  const handleDeleteAccountConfirm = async () => {
    if (!user) return;

    if (deleteEmailConfirm !== user.email) {
      addToast({
        type: 'error',
        title: 'Email does not match',
        message: 'Please type your email correctly to confirm deletion',
        duration: 3000,
      });
      return;
    }

    try {
      setSaving(true);

      // Delete from profiles (cascades to related tables)
      const { error: deleteError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (deleteError) throw deleteError;

      // Logout
      await supabase.auth.signOut();

      addToast({
        type: 'success',
        title: 'Account deleted successfully',
        duration: 3000,
      });

      onClose();
    } catch (error) {
      console.error('Error deleting account:', error);
      addToast({
        type: 'error',
        title: 'Failed to delete account',
        message: 'Please try again or contact support',
        duration: 3000,
      });
    } finally {
      setSaving(false);
      setShowDeleteConfirm(false);
      setDeleteEmailConfirm('');
    }
  };

  const settingsTabs = [
    { id: 'my-account', label: 'My Account', icon: User },
    { id: 'profiles', label: 'Profiles', icon: User },
    { id: 'privacy', label: 'Privacy & Safety', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: User },
    { id: 'accessibility', label: 'Accessibility', icon: User },
    { id: 'voice-video', label: 'Voice & Video', icon: MessageSquare },
    { id: 'text-images', label: 'Text & Images', icon: MessageSquare },
    { id: 'keybinds', label: 'Keybinds', icon: User },
    { id: 'language', label: 'Language', icon: User },
    { id: 'advanced', label: 'Advanced', icon: User },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="relative w-full max-w-4xl bg-white dark:bg-slate-800 rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 px-8 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:text-white dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex w-full mt-16 overflow-hidden bg-white dark:bg-slate-800">
          {/* Sidebar */}
          <div className={`transition-all duration-300 bg-gray-50 dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 overflow-y-auto ${
              sidebarOpen ? 'w-60' : 'w-0'
            }`}>
            <div className="p-4 space-y-2">
              {settingsTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-sm font-medium ${
                      isActive
                        ? 'bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-white dark:bg-slate-800 dark:hover:bg-slate-700 hover:border hover:border-gray-100 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="flex-1 text-left">{tab.label}</span>
                    {isActive && <ChevronRight className="w-4 h-4 text-gray-400" />}
                  </button>
                );
              })}
            </div>

            {/* Bottom Action */}
            {sidebarOpen && (
              <div className="absolute bottom-0 left-0 right-0 w-60 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-4">
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all text-sm font-medium">
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto pb-20 bg-white dark:bg-slate-800">
            {/* Basic Info Tab */}
            {/* Account Settings */}
            {/* My Account Tab */}
            {activeTab === 'my-account' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">My Account</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Manage your account security and personal details</p>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{user?.email}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Your account email</p>
                      </div>
                      <button onClick={() => setShowEmailModal(true)} className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium">Change</button>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Password</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Change your password to keep your account secure</p>
                    <button onClick={handleChangePassword} disabled={saving} className="px-4 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                      {saving ? 'Sending...' : 'Change Password'}
                    </button>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Two-Factor Authentication</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Add an extra layer of security to your account</p>
                      </div>
                      <div className="text-right">
                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${
                          twoFAEnabled
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {twoFAEnabled ? 'Enabled' : 'Not Enabled'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={twoFAEnabled ? handleDisable2FA : handleGenerateTwoFASecret}
                      disabled={saving}
                      className={`mt-4 px-4 py-2.5 rounded-lg font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        twoFAEnabled
                          ? 'bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/30 text-red-700 dark:text-red-400'
                          : 'bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-600 dark:hover:bg-blue-800 text-white'
                      }`}
                    >
                      {saving ? 'Processing...' : twoFAEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                    </button>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Backup Codes</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Save backup codes in a secure location to recover your account</p>
                    <button className="px-4 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium text-sm transition-all" disabled>
                      Generate Codes
                    </button>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Enable 2FA to generate backup codes</p>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                  </div>
                </div>
              </div>
            )}

            {/* Profiles Tab */}
            {activeTab === 'profiles' && profile && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Profiles</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Customize how your profile appears to others</p>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Picture</h3>
                    <ProfilePictureUpload currentAvatarUrl={profile?.avatar_url} />
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Basic Information</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Display Name</label>
                        <input
                          type="text"
                          value={profile.display_name || ''}
                          onChange={(e) => updateField('display_name', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Bio</label>
                        <textarea
                          value={profile.bio || ''}
                          onChange={(e) => updateField('bio', e.target.value)}
                          rows={3}
                          maxLength={500}
                          placeholder="Tell others about yourself"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm resize-none"
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{(profile.bio || '').length}/500</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Age</label>
                          <input
                            type="number"
                            value={profile.age || ''}
                            onChange={(e) => updateField('age', e.target.value ? parseInt(e.target.value) : null)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Height (cm)</label>
                          <input
                            type="number"
                            value={profile.height || ''}
                            onChange={(e) => updateField('height', e.target.value ? parseInt(e.target.value) : null)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Relationship Status</label>
                        <select
                          value={profile.relationship_status || ''}
                          onChange={(e) => updateField('relationship_status', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Single">Single</option>
                          <option value="In a relationship">In a relationship</option>
                          <option value="Married">Married</option>
                          <option value="Divorced">Divorced</option>
                          <option value="Widowed">Widowed</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Communication Style</label>
                        <select
                          value={profile.communication_style || ''}
                          onChange={(e) => updateField('communication_style', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Direct and honest">Direct and honest</option>
                          <option value="Thoughtful and careful">Thoughtful and careful</option>
                          <option value="Playful and joking">Playful and joking</option>
                          <option value="Deep and philosophical">Deep and philosophical</option>
                          <option value="Quick and casual">Quick and casual</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Career & Lifestyle</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Job Title</label>
                        <input
                          type="text"
                          value={profile.job_title || ''}
                          onChange={(e) => updateField('job_title', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Company</label>
                        <input
                          type="text"
                          value={profile.company || ''}
                          onChange={(e) => updateField('company', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Years of Experience</label>
                          <input
                            type="number"
                            value={profile.years_experience || ''}
                            onChange={(e) => updateField('years_experience', e.target.value ? parseInt(e.target.value) : null)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Income Level</label>
                          <select
                            value={profile.income_level || ''}
                            onChange={(e) => updateField('income_level', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          >
                            <option value="">Select...</option>
                            <option value="Under $30k">Under $30k</option>
                            <option value="$30k - $60k">$30k - $60k</option>
                            <option value="$60k - $100k">$60k - $100k</option>
                            <option value="$100k - $150k">$100k - $150k</option>
                            <option value="$150k+">$150k+</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Education</label>
                        <select
                          value={profile.education || ''}
                          onChange={(e) => updateField('education', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="High School">High School</option>
                          <option value="Some College">Some College</option>
                          <option value="Bachelor's">Bachelor's</option>
                          <option value="Master's">Master's</option>
                          <option value="PhD">PhD</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Languages</label>
                        <input
                          type="text"
                          value={(profile.languages || []).join(', ')}
                          onChange={(e) => updateField('languages', e.target.value.split(',').map(l => l.trim()).filter(l => l))}
                          placeholder="Enter languages separated by commas"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Living Situation</label>
                        <select
                          value={profile.living_situation || ''}
                          onChange={(e) => updateField('living_situation', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Alone">Alone</option>
                          <option value="With family">With family</option>
                          <option value="With roommates">With roommates</option>
                          <option value="With partner">With partner</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Exercise Frequency</label>
                        <select
                          value={profile.exercise || ''}
                          onChange={(e) => updateField('exercise', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Never">Never</option>
                          <option value="Occasionally">Occasionally</option>
                          <option value="A few times a week">A few times a week</option>
                          <option value="Daily">Daily</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Smoking</label>
                          <select
                            value={profile.smoking || ''}
                            onChange={(e) => updateField('smoking', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          >
                            <option value="">Select...</option>
                            <option value="Never">Never</option>
                            <option value="Occasionally">Occasionally</option>
                            <option value="Regularly">Regularly</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Drinking</label>
                          <select
                            value={profile.drinking || ''}
                            onChange={(e) => updateField('drinking', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          >
                            <option value="">Select...</option>
                            <option value="Never">Never</option>
                            <option value="Occasionally">Occasionally</option>
                            <option value="Regularly">Regularly</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Diet</label>
                        <select
                          value={profile.diet || ''}
                          onChange={(e) => updateField('diet', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Omnivore">Omnivore</option>
                          <option value="Vegetarian">Vegetarian</option>
                          <option value="Vegan">Vegan</option>
                          <option value="Keto">Keto</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Pets</label>
                        <input
                          type="text"
                          value={(profile.pets || []).join(', ')}
                          onChange={(e) => updateField('pets', e.target.value.split(',').map(p => p.trim()).filter(p => p))}
                          placeholder="Enter pets separated by commas"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Body Type</label>
                        <select
                          value={profile.body_type || ''}
                          onChange={(e) => updateField('body_type', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="Slim">Slim</option>
                          <option value="Average">Average</option>
                          <option value="Athletic">Athletic</option>
                          <option value="Stocky">Stocky</option>
                          <option value="Large">Large</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Belly Size: {profile.belly_size ?? 5}/10</label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          value={profile.belly_size ?? 5}
                          onChange={(e) => updateField('belly_size', parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Beard Level: {profile.beard_level ?? 5}/10</label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          value={profile.beard_level ?? 5}
                          onChange={(e) => updateField('beard_level', parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Hairiness: {profile.hairiness ?? 5}/10</label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          value={profile.hairiness ?? 5}
                          onChange={(e) => updateField('hairiness', parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Thickness: {profile.thickness ?? 5}/10</label>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          value={profile.thickness ?? 5}
                          onChange={(e) => updateField('thickness', parseInt(e.target.value))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Website</label>
                        <input
                          type="url"
                          value={profile.website || ''}
                          onChange={(e) => updateField('website', e.target.value)}
                          placeholder="https://example.com"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Instagram</label>
                        <div className="flex items-center">
                          <span className="text-gray-600 dark:text-gray-400 mr-2">@</span>
                          <input
                            type="text"
                            value={profile.instagram || ''}
                            onChange={(e) => updateField('instagram', e.target.value)}
                            placeholder="username"
                            className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Twitter</label>
                        <div className="flex items-center">
                          <span className="text-gray-600 dark:text-gray-400 mr-2">@</span>
                          <input
                            type="text"
                            value={profile.twitter || ''}
                            onChange={(e) => updateField('twitter', e.target.value)}
                            placeholder="username"
                            className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">TikTok</label>
                        <div className="flex items-center">
                          <span className="text-gray-600 dark:text-gray-400 mr-2">@</span>
                          <input
                            type="text"
                            value={profile.tiktok || ''}
                            onChange={(e) => updateField('tiktok', e.target.value)}
                            placeholder="username"
                            className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">Interests</label>
                        <textarea
                          value={(profile.interests || []).join(', ')}
                          onChange={(e) => updateField('interests', e.target.value.split(',').map(i => i.trim()).filter(i => i))}
                          placeholder="Enter interests separated by commas"
                          rows={3}
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 focus:border-blue-400 focus:outline-none text-sm resize-none"
                        />
                      </div>

                      {profile.interests && profile.interests.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {profile.interests.map((interest, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                              {interest}
                              <button
                                onClick={() => {
                                  const newInterests = profile.interests!.filter((_, i) => i !== idx);
                                  updateField('interests', newInterests);
                                }}
                                className="ml-1"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Photos</h3>
                    <ProfilePhotoManager userId={user?.id || ''} isOwnProfile={true} />
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6">
                    <button
                      onClick={handleSaveProfile}
                      disabled={saving}
                      className="w-full px-4 py-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-600 dark:hover:bg-blue-800 text-white font-medium text-sm transition-all disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Appearance Tab */}
            {activeTab === 'appearance' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Appearance</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Customize how the app looks</p>
                  </div>

                  <div className="space-y-4">
                    <div className="border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 dark:bg-slate-800 px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                        <h3 className="font-semibold text-gray-900 dark:text-white">Theme</h3>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Choose your preferred color scheme</p>
                      </div>
                      <div className="p-6 space-y-3">
                        {THEME_OPTIONS.map((themeOption) => (
                          <button
                            key={themeOption}
                            onClick={() => setTheme(themeOption)}
                            className={`w-full flex items-center gap-4 p-4 rounded-lg border-2 transition-all ${
                              theme === themeOption
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                : 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex-shrink-0">
                              {themeOption === 'light' && <Sun className="w-5 h-5 text-amber-500" />}
                              {themeOption === 'dark' && <Moon className="w-5 h-5 text-slate-600" />}
                            </div>
                            <div className="flex-1 text-left">
                              <p className="font-medium text-gray-900 dark:text-white">{THEME_LABELS[themeOption]}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                                {themeOption === 'light' && 'White and gray colors'}
                                {themeOption === 'dark' && 'Dark gray colors'}
                              </p>
                            </div>
                            {theme === themeOption && (
                              <div className="w-2 h-2 rounded-full bg-blue-500" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                    <button
                      onClick={handleSaveSettings}
                      disabled={saving}
                      className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Appearance Settings'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Accessibility Tab */}
            {activeTab === 'accessibility' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Accessibility</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Improve accessibility features</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Reduce Motion</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Minimize animations and transitions</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-gray-300 dark:bg-gray-600`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-1`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Screen Reader Support</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Optimize for screen reader compatibility</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-gray-300 dark:bg-gray-600`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-1`} />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Text Scaling</h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">Adjust text size for better readability</p>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-gray-600 dark:text-gray-400">A</span>
                        <input type="range" min="80" max="150" defaultValue="100" className="flex-1" />
                        <span className="text-lg text-gray-600 dark:text-gray-400">A</span>
                      </div>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all">
                        Save Accessibility Settings
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Voice & Video Tab */}
            {activeTab === 'voice-video' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Voice & Video</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Manage your audio and video settings</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">Input Device</label>
                      <select className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white transition-all">
                        <option>Default Microphone</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">Output Device</label>
                      <select className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white transition-all">
                        <option>Default Speaker</option>
                      </select>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <p className="font-medium text-gray-900 dark:text-white text-sm mb-4">Input Volume</p>
                      <input type="range" min="0" max="100" defaultValue="70" className="w-full" />
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <p className="font-medium text-gray-900 dark:text-white text-sm mb-4">Output Volume</p>
                      <input type="range" min="0" max="100" defaultValue="80" className="w-full" />
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Noise Suppression</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Reduce background noise during calls</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all">
                        Save Voice & Video Settings
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Text & Images Tab */}
            {activeTab === 'text-images' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Text & Images</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Control how text and images are displayed</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Show Images</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Display embedded images in messages</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Show GIFs</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Display animated GIF files</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Play GIFs Automatically</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Auto-play GIFs instead of showing static preview</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Link Preview Embeds</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Show previews for shared links</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all">
                        Save Text & Image Settings
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Keybinds Tab */}
            {activeTab === 'keybinds' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Keybinds</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Customize keyboard shortcuts</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Push to Talk</p>
                        <code className="px-2 py-1 rounded bg-gray-200 dark:bg-slate-700 text-xs text-gray-900 dark:text-white">None</code>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Press and hold to talk while in calls</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Toggle Mute</p>
                        <code className="px-2 py-1 rounded bg-gray-200 dark:bg-slate-700 text-xs text-gray-900 dark:text-white">None</code>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Quickly mute/unmute your microphone</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Toggle Deafen</p>
                        <code className="px-2 py-1 rounded bg-gray-200 dark:bg-slate-700 text-xs text-gray-900 dark:text-white">None</code>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Deafen/undeafen yourself in calls</p>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all">
                        Save Keybinds
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Language Tab */}
            {activeTab === 'language' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Language</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Change your interface language</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">Interface Language</label>
                      <select className="w-full px-4 py-2.5 rounded-lg bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white transition-all">
                        <option>English (US)</option>
                        <option>English (UK)</option>
                        <option>Spanish</option>
                        <option>French</option>
                        <option>German</option>
                        <option>Japanese</option>
                        <option>Korean</option>
                        <option>Portuguese (Brazil)</option>
                        <option>Russian</option>
                        <option>Chinese (Simplified)</option>
                      </select>
                    </div>

                    <p className="text-xs text-gray-600 dark:text-gray-400">The app will restart to apply the language change</p>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all">
                        Save Language Settings
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Advanced Tab */}
            {activeTab === 'advanced' && (
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Advanced</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Technical settings for developers</p>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Developer Mode</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Show user IDs, message IDs, and other developer info</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-gray-300 dark:bg-gray-600`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-1`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Hardware Acceleration</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Use GPU for better performance</p>
                      </div>
                      <button className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}>
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Reset Settings</h3>
                      <button className="px-4 py-2.5 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-600 font-medium text-sm transition-all border border-orange-200">
                        Reset Voice Settings
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Data Export</h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">Download your personal data in JSON format</p>
                      <button onClick={handleExportData} disabled={saving} className="px-4 py-2.5 rounded-lg bg-green-100 hover:bg-green-200 dark:bg-green-900/20 dark:hover:bg-green-900/30 text-green-700 dark:text-green-400 font-medium text-sm transition-all border border-green-200 dark:border-green-800 w-full disabled:opacity-50 disabled:cursor-not-allowed">
                        {saving ? 'Exporting...' : 'Export My Data'}
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-red-600 mb-4">Danger Zone</h3>
                      <button
                        onClick={() => setShowDeleteConfirm(true)}
                        disabled={saving}
                        className="px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 font-medium text-sm transition-all border border-red-200 dark:border-red-800 w-full disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Delete Account
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">This action cannot be undone. All your data will be permanently deleted.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy Settings */}
            {activeTab === 'privacy' && (
              <div className="p-8">
                <div className="max-w-2xl">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Privacy & Safety</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Private Profile</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Only friends can see your profile and posts</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('privateProfile')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.privateProfile ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.privateProfile ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Show Online Status</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Let others know when you're online</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('onlineStatus')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.onlineStatus ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.onlineStatus ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Data & Privacy</h3>
                      <button className="px-4 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-900 dark:text-white font-medium text-sm transition-all">
                        Download Your Data
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <h3 className="text-sm font-semibold text-red-600 mb-4">Danger Zone</h3>
                      <button className="px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 font-medium text-sm transition-all border border-red-200 dark:border-red-800">
                        Delete Account
                      </button>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">This action cannot be undone</p>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button
                        onClick={handleSaveSettings}
                        disabled={saving}
                        className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : 'Save Privacy Settings'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Settings */}
            {activeTab === 'notifications' && (
              <div className="p-8">
                <div className="max-w-2xl">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Notifications</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Enable Notifications</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Get alerts for messages and friend requests</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('notifications')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.notifications ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.notifications ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Notification Sounds</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Play sound when you receive notifications</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('soundEnabled')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.soundEnabled ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Friend Requests</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Notify me about new friend requests</p>
                      </div>
                      <button
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}
                      >
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Messages</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Notify me about direct messages</p>
                      </div>
                      <button
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 bg-blue-500`}
                      >
                        <span className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform translate-x-6`} />
                      </button>
                    </div>

                    <div className="border-t border-gray-200 dark:border-slate-700 pt-6 mt-6">
                      <button
                        onClick={handleSaveSettings}
                        disabled={saving}
                        className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : 'Save Notification Settings'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Messages Settings */}
            {activeTab === 'messages' && (
              <div className="p-8">
                <div className="max-w-2xl">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Messages</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Allow Message Requests</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Accept messages from anyone, not just friends</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('messageRequests')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.messageRequests ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.messageRequests ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">Activity Status</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Show when you're typing and reading messages</p>
                      </div>
                      <button
                        onClick={() => toggleSetting('activityStatus')}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors flex-shrink-0 ${
                          settings.activityStatus ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-slate-700 transition-transform ${
                            settings.activityStatus ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-slate-700">
                      <p className="font-medium text-gray-900 dark:text-white text-sm mb-2">Blocked Users</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">Manage people you've blocked</p>
                      <button className="px-4 py-2.5 rounded-lg bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 hover:border-gray-300 dark:hover:border-slate-500 text-gray-900 dark:text-white font-medium text-sm transition-all">
                        View Blocked Users
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {showTwoFAModal && (
          <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowTwoFAModal(false)}>
            <div
              className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowTwoFAModal(false)}
                className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 transition-all"
              >
                <X className="w-5 h-5 text-gray-900 dark:text-white" />
              </button>

              <div className="p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Enable Two-Factor Authentication</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Scan this QR code with your authenticator app</p>

                {twoFASetup.qrCode && (
                  <div className="flex justify-center mb-6 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg">
                    <img src={twoFASetup.qrCode} alt="2FA QR Code" className="w-48 h-48" />
                  </div>
                )}

                <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 font-medium">Or enter manually:</p>
                  <p className="text-sm font-mono text-gray-900 dark:text-white break-all">{twoFASetup.secret}</p>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Verification Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="000000"
                    value={twoFASetup.verificationCode}
                    onChange={(e) => setTwoFASetup({
                      ...twoFASetup,
                      verificationCode: e.target.value.replace(/\D/g, '').slice(0, 6),
                    })}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-center text-2xl tracking-widest font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  onClick={handleVerifyAndEnable2FA}
                  disabled={saving || twoFASetup.verificationCode.length !== 6}
                  className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Verifying...' : 'Verify & Enable'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-red-600 mb-4">Delete Account?</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">This action cannot be undone. All your data, posts, and account information will be permanently deleted.</p>

              <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 font-medium">To confirm, type your email address:</p>
              <input
                type="email"
                value={deleteEmailConfirm}
                onChange={(e) => setDeleteEmailConfirm(e.target.value)}
                placeholder={user?.email || ''}
                className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteEmailConfirm('');
                  }}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccountConfirm}
                  disabled={saving || deleteEmailConfirm !== user?.email}
                  className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showEmailModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Change Email</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Enter your new email address. You'll receive confirmation links on both your current and new email addresses.</p>

              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new@email.com"
                className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowEmailModal(false);
                    setNewEmail('');
                  }}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChangeEmail}
                  disabled={emailLoading || !newEmail.trim()}
                  className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {emailLoading ? 'Sending...' : 'Change Email'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
