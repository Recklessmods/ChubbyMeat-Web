import { Home, MessageSquare, Users, Users as Users2, MessageCircle, Phone, Zap } from 'lucide-react';

export const MAIN_NAV_TABS = [
  { id: 'discovery', label: 'Discovery', icon: Home },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'community', label: 'Community', icon: Users2 },
  { id: 'meatspace', label: 'Meatspace', icon: MessageCircle },
  { id: 'calls', label: 'Calls', icon: Phone },
  { id: 'future', label: 'Features', icon: Zap },
] as const;

export const PROFILE_EDITOR_TABS = [
  { id: 'basic', label: 'Basic Info' },
  { id: 'career', label: 'Career' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'attributes', label: 'Attributes' },
  { id: 'social', label: 'Social' },
] as const;
