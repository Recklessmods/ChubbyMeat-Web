export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  threshold: number;
  color: string;
}

export const BADGES: Badge[] = [
  {
    id: 'trending_creator',
    name: 'Trending Creator',
    icon: '🔥',
    description: 'Received 100+ reactions',
    threshold: 100,
    color: 'from-orange-500 to-red-500',
  },
  {
    id: 'bear_legend',
    name: 'Bear Legend',
    icon: '🐻',
    description: 'Received 50+ bear hugs',
    threshold: 50,
    color: 'from-amber-600 to-orange-500',
  },
  {
    id: 'photo_master',
    name: 'Photo Master',
    icon: '📸',
    description: 'Posted 10+ photos',
    threshold: 10,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'content_king',
    name: 'Content King',
    icon: '👑',
    description: 'Posted 5+ times',
    threshold: 5,
    color: 'from-yellow-500 to-amber-500',
  },
  {
    id: 'community_star',
    name: 'Community Star',
    icon: '⭐',
    description: 'Earned 500+ points',
    threshold: 500,
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'warrior',
    name: 'Warrior',
    icon: '⚔️',
    description: '7-day streak',
    threshold: 7,
    color: 'from-red-600 to-orange-600',
  },
  {
    id: 'foodie_lover',
    name: 'Foodie Lover',
    icon: '🍔',
    description: 'Received 50+ belly loves',
    threshold: 50,
    color: 'from-orange-400 to-yellow-500',
  },
];
