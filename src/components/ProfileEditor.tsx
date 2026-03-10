import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, Mail, Briefcase, Heart, Link, MapPin, Users, Award, Save, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import ProfilePictureUpload from './ProfilePictureUpload';
import { LANGUAGES, LIVING_OPTIONS, PET_TYPES } from '../constants';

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
  activity_status?: 'online' | 'away' | 'idle' | 'offline';
}

export default function ProfileEditor() {
  const { user, refreshProfile } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'basic' | 'career' | 'lifestyle' | 'social' | 'attributes'>('basic');
  const [username, setUsername] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const { addToast } = useToast();

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUrl(profile.avatar_url);
    } else {
      setAvatarUrl(null);
    }
  }, [profile?.avatar_url]);

  const handleAvatarUploadComplete = async (url: string | null) => {
    await refreshProfile();
  };

  const handleSaveUsername = async () => {
    if (!user || !username.trim()) {
      setMessage('Username cannot be empty');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setSavingUsername(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username })
        .eq('id', user.id);

      if (error) {
        setMessage('Failed to update username');
      } else {
        setMessage('Username updated successfully');
        await refreshProfile();
      }
    } catch (error) {
      console.error('Error updating username:', error);
      setMessage('Failed to update username');
    } finally {
      setSavingUsername(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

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
        if (data.username) {
          setUsername(data.username);
        }
        setAvatarUrl(data.avatar_url || null);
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
      addToast({
        type: 'error',
        title: 'Failed to load profile',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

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
        await new Promise(resolve => setTimeout(resolve, 500));
        await refreshProfile();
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

  if (loading) return <div className="text-center py-8 dark:text-white">Loading profile...</div>;
  if (!profile) return <div className="text-center py-8 dark:text-white">Profile not found</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex items-center gap-6 pb-6 border-b dark:border-whiteborder-gray-700/10 border-gray-200">
        <div className="flex-shrink-0">
          {profile.profile_photo_url ? (
            <img
              src={profile.profile_photo_url}
              alt={profile.display_name}
              className="w-24 h-24 rounded-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full dark:bg-white/10 bg-gray-200 flex items-center justify-center">
              <User className="w-12 h-12 dark:text-white/50text-white/40 text-gray-400" />
            </div>
          )}
        </div>
        <div className="flex-grow">
          <h1 className="text-3xl font-bold dark:text-whitetext-white text-gray-900 mb-1">{profile.display_name || 'Your Profile'}</h1>
          <p className="dark:text-slate-400text-gray-500 text-gray-600">Complete your profile to help others get to know you better</p>
        </div>
      </div>

      <div className="flex gap-4 mb-6 border-b dark:border-whiteborder-gray-700/10 border-gray-200">
        {(['basic', 'career', 'lifestyle', 'attributes', 'social'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === tab
                ? 'dark:text-whitetext-white text-gray-900 border-b-2 dark:border-whiteborder-gray-700 light:border-slate-900'
                : 'dark:text-slate-400text-gray-500 text-gray-600 hover:dark:text-slate-300 hover:light:text-slate-700'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Basic Info Tab */}
      {activeTab === 'basic' && (
        <div className="space-y-6">
          {message && (
            <div className="px-4 py-3 rounded-xl bg-gradient-to-r from-rose-500/20 to-pink-500/20 border dark:border-rose-500/30 light:border-rose-500/50 dark:text-rose-200 light:text-rose-900">
              {message}
            </div>
          )}

          <div className="p-6 rounded-xl dark:bg-white/5bg-white/3 light:bg-slate-100 border dark:border-whiteborder-gray-700/10border-white/5 light:border-slate-300">
            <ProfilePictureUpload
              currentAvatarUrl={avatarUrl}
              onUploadComplete={handleAvatarUploadComplete}
            />
          </div>

          <div className="p-6 rounded-xl dark:bg-white/5bg-white/3 light:bg-slate-100 border dark:border-whiteborder-gray-700/10border-white/5 light:border-slate-300">
            <div className="flex items-start gap-4">
              <User className="w-5 h-5 dark:text-slate-400text-gray-500 text-gray-600 mt-1" />
              <div className="flex-1">
                <h3 className="font-semibold dark:text-whitetext-white text-gray-900 mb-2">Username</h3>
                <p className="dark:text-slate-400text-gray-500 text-gray-600 text-sm mb-3">
                  Your unique identifier
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="flex-1 px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-white border dark:border-whiteborder-gray-700/10border-white/5 light:border-slate-300 dark:text-whitetext-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    onClick={handleSaveUsername}
                    disabled={savingUsername}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 text-white font-medium hover:shadow-lg transition-all disabled:opacity-50"
                  >
                    {savingUsername ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <User className="w-4 h-4 inline mr-2" />Display Name
            </label>
            <input
              type="text"
              value={profile.display_name || ''}
              onChange={(e) => updateField('display_name', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Bio</label>
            <textarea
              value={profile.bio || ''}
              onChange={(e) => updateField('bio', e.target.value)}
              rows={4}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              placeholder="Tell others about yourself..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Status</label>
            <select
              value={profile.activity_status || 'online'}
              onChange={(e) => updateField('activity_status', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="online">🟢 Online</option>
              <option value="away">🟡 Away</option>
              <option value="idle">⚫ Idle</option>
              <option value="offline">⬜ Offline</option>
            </select>
            <p className="text-xs dark:text-slate-400 text-gray-500 mt-1">Let others know your availability</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Age</label>
              <input
                type="number"
                value={profile.age || ''}
                onChange={(e) => updateField('age', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Height (cm)</label>
              <input
                type="number"
                value={profile.height || ''}
                onChange={(e) => updateField('height', e.target.value ? parseInt(e.target.value) : null)}
                className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <Heart className="w-4 h-4 inline mr-2" />Relationship Status
            </label>
            <select
              value={profile.relationship_status || ''}
              onChange={(e) => updateField('relationship_status', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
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
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">What are you looking for?</label>
            <select
              value={profile.relationship_goal || ''}
              onChange={(e) => updateField('relationship_goal', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Casual dating">Casual dating</option>
              <option value="Long-term relationship">Long-term relationship</option>
              <option value="Friendship">Friendship</option>
              <option value="Not sure yet">Not sure yet</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Communication Style</label>
            <select
              value={profile.communication_style || ''}
              onChange={(e) => updateField('communication_style', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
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
      )}

      {/* Career Tab */}
      {activeTab === 'career' && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <Briefcase className="w-4 h-4 inline mr-2" />Job Title
            </label>
            <input
              type="text"
              value={profile.job_title || ''}
              onChange={(e) => updateField('job_title', e.target.value)}
              placeholder="e.g., Software Engineer"
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Company</label>
            <input
              type="text"
              value={profile.company || ''}
              onChange={(e) => updateField('company', e.target.value)}
              placeholder="Where do you work?"
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Years of Experience</label>
            <input
              type="number"
              value={profile.years_experience || ''}
              onChange={(e) => updateField('years_experience', e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Education</label>
            <input
              type="text"
              value={profile.education || ''}
              onChange={(e) => updateField('education', e.target.value)}
              placeholder="e.g., Bachelor's in Computer Science"
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Income Level</label>
            <select
              value={profile.income_level || ''}
              onChange={(e) => updateField('income_level', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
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

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Languages</label>
            <div className="space-y-2">
              {LANGUAGES.map(lang => (
                <label key={lang} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(profile.languages || []).includes(lang)}
                    onChange={() => updateArrayField('languages', lang)}
                    className="mr-2 w-4 h-4 rounded dark:bg-white/10 dark:border-whiteborder-gray-700/20"
                  />
                  <span className="dark:text-slate-300text-gray-300 light:text-slate-700">{lang}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Lifestyle Tab */}
      {activeTab === 'lifestyle' && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <MapPin className="w-4 h-4 inline mr-2" />Living Situation
            </label>
            <select
              value={profile.living_situation || ''}
              onChange={(e) => updateField('living_situation', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Apartment">Apartment</option>
              <option value="House">House</option>
              <option value="Condo">Condo</option>
              <option value="With parents">With parents</option>
              <option value="Shared housing">Shared housing</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <Users className="w-4 h-4 inline mr-2" />Living With
            </label>
            <div className="space-y-2">
              {LIVING_OPTIONS.map(option => (
                <label key={option} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(profile.living_with || []).includes(option)}
                    onChange={() => updateArrayField('living_with', option)}
                    className="mr-2 w-4 h-4 rounded dark:bg-white/10 dark:border-whiteborder-gray-700/20"
                  />
                  <span className="dark:text-slate-300text-gray-300 light:text-slate-700">{option}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Pets</label>
            <div className="space-y-2">
              {PET_TYPES.map(pet => (
                <label key={pet} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={(profile.pets || []).includes(pet)}
                    onChange={() => updateArrayField('pets', pet)}
                    className="mr-2 w-4 h-4 rounded dark:bg-white/10 dark:border-whiteborder-gray-700/20"
                  />
                  <span className="dark:text-slate-300text-gray-300 light:text-slate-700">{pet}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Exercise Habits</label>
            <select
              value={profile.exercise || ''}
              onChange={(e) => updateField('exercise', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Very active">Very active</option>
              <option value="Moderately active">Moderately active</option>
              <option value="Lightly active">Lightly active</option>
              <option value="Sedentary">Sedentary</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Smoking</label>
            <select
              value={profile.smoking || ''}
              onChange={(e) => updateField('smoking', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Never">Never</option>
              <option value="Occasionally">Occasionally</option>
              <option value="Regularly">Regularly</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Drinking</label>
            <select
              value={profile.drinking || ''}
              onChange={(e) => updateField('drinking', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Never">Never</option>
              <option value="Occasionally">Occasionally</option>
              <option value="Socially">Socially</option>
              <option value="Regularly">Regularly</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Diet</label>
            <select
              value={profile.diet || ''}
              onChange={(e) => updateField('diet', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="">Select...</option>
              <option value="Omnivore">Omnivore</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Vegan">Vegan</option>
              <option value="Pescatarian">Pescatarian</option>
              <option value="Keto">Keto</option>
              <option value="Kosher">Kosher</option>
              <option value="Halal">Halal</option>
            </select>
          </div>
        </div>
      )}

      {/* Attributes Tab */}
      {activeTab === 'attributes' && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Body Type</label>
            <select
              value={profile.body_type || ''}
              onChange={(e) => updateField('body_type', e.target.value)}
              className="w-full px-4 py-2 rounded-lg dark:bg-slate-800bg-gray-900 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <option value="" className="dark:bg-slate-800bg-gray-900 dark:text-white">Select...</option>
              <option value="slim" className="dark:bg-slate-800bg-gray-900 dark:text-white">Slim</option>
              <option value="athletic" className="dark:bg-slate-800bg-gray-900 dark:text-white">Athletic</option>
              <option value="average" className="dark:bg-slate-800bg-gray-900 dark:text-white">Average</option>
              <option value="chubby" className="dark:bg-slate-800bg-gray-900 dark:text-white">Chubby</option>
              <option value="stocky" className="dark:bg-slate-800bg-gray-900 dark:text-white">Stocky</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              Belly Size: {profile.belly_size || 5}/10
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={profile.belly_size || 5}
              onChange={(e) => updateField('belly_size', parseInt(e.target.value))}
              className="w-full cursor-pointer accent-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              Beard Level: {profile.beard_level || 3}/5
            </label>
            <input
              type="range"
              min="0"
              max="5"
              value={profile.beard_level || 3}
              onChange={(e) => updateField('beard_level', parseInt(e.target.value))}
              className="w-full cursor-pointer accent-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              Hairiness: {profile.hairiness || 3}/5
            </label>
            <input
              type="range"
              min="0"
              max="5"
              value={profile.hairiness || 3}
              onChange={(e) => updateField('hairiness', parseInt(e.target.value))}
              className="w-full cursor-pointer accent-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              Thickness: {profile.thickness || 5}/5
            </label>
            <input
              type="range"
              min="0"
              max="5"
              value={profile.thickness || 5}
              onChange={(e) => updateField('thickness', parseInt(e.target.value))}
              className="w-full cursor-pointer accent-rose-500"
            />
          </div>
        </div>
      )}

      {/* Social/Links Tab */}
      {activeTab === 'social' && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <Link className="w-4 h-4 inline mr-2" />Website
            </label>
            <input
              type="url"
              value={profile.website || ''}
              onChange={(e) => updateField('website', e.target.value)}
              placeholder="https://example.com"
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Instagram Handle</label>
            <div className="flex items-center">
              <span className="dark:text-slate-400text-gray-500 text-gray-600 mr-2">@</span>
              <input
                type="text"
                value={profile.instagram || ''}
                onChange={(e) => updateField('instagram', e.target.value)}
                placeholder="username"
                className="flex-1 px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">Twitter Handle</label>
            <div className="flex items-center">
              <span className="dark:text-slate-400text-gray-500 text-gray-600 mr-2">@</span>
              <input
                type="text"
                value={profile.twitter || ''}
                onChange={(e) => updateField('twitter', e.target.value)}
                placeholder="username"
                className="flex-1 px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">TikTok Handle</label>
            <div className="flex items-center">
              <span className="dark:text-slate-400text-gray-500 text-gray-600 mr-2">@</span>
              <input
                type="text"
                value={profile.tiktok || ''}
                onChange={(e) => updateField('tiktok', e.target.value)}
                placeholder="username"
                className="flex-1 px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium dark:text-whitetext-white text-gray-900 mb-2">
              <Award className="w-4 h-4 inline mr-2" />Interests
            </label>
            <textarea
              value={(profile.interests || []).join(', ')}
              onChange={(e) => updateField('interests', e.target.value.split(',').map(i => i.trim()).filter(i => i))}
              placeholder="Enter interests separated by commas (e.g., hiking, photography, cooking)"
              rows={3}
              className="w-full px-4 py-2 rounded-lg dark:bg-white/10bg-white/5 light:bg-slate-100 dark:text-whitetext-white text-gray-900 dark:border-whiteborder-gray-700/20border-white/10 light:border-slate-300 border focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {profile.interests && profile.interests.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {profile.interests.map((interest, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-rose-500/20 dark:text-rose-300 light:text-rose-700 px-3 py-1 rounded-full text-sm">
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
      )}

      <div className="mt-8 flex gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-rose-500 to-pink-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
