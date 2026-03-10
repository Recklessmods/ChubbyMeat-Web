import { useState } from 'react';
import { Search, User, MessageSquare, Users, Calendar } from 'lucide-react';
import { searchUsers, searchMessages, searchGroups, searchEvents } from '../services/searchService';
import { useAuth } from '../contexts/AuthContext';

type SearchTab = 'users' | 'messages' | 'groups' | 'events';

export default function SearchPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTab>('users');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim() || !user) return;

    setLoading(true);
    let data = null;

    switch (activeTab) {
      case 'users':
        ({ data } = await searchUsers(searchQuery));
        break;
      case 'messages':
        ({ data } = await searchMessages(searchQuery, user.id));
        break;
      case 'groups':
        ({ data } = await searchGroups(searchQuery));
        break;
      case 'events':
        ({ data } = await searchEvents(searchQuery));
        break;
    }

    setResults(data || []);
    setLoading(false);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim()) {
      handleSearch(value);
    } else {
      setResults([]);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-4 sm:p-6">
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search for users, messages, groups, or events..."
              className="w-full pl-12 pr-4 py-4 bg-slate-800 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setActiveTab('users');
              if (query) handleSearch(query);
            }}
            className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition-colors sm:px-6 ${
              activeTab === 'users'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <User className="w-4 h-4" />
            Users
          </button>
          <button
            onClick={() => {
              setActiveTab('messages');
              if (query) handleSearch(query);
            }}
            className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition-colors sm:px-6 ${
              activeTab === 'messages'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Messages
          </button>
          <button
            onClick={() => {
              setActiveTab('groups');
              if (query) handleSearch(query);
            }}
            className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition-colors sm:px-6 ${
              activeTab === 'groups'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Groups
          </button>
          <button
            onClick={() => {
              setActiveTab('events');
              if (query) handleSearch(query);
            }}
            className={`flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition-colors sm:px-6 ${
              activeTab === 'events'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Events
          </button>
        </div>

        <div className="space-y-4">
          {loading && (
            <div className="text-center py-12">
              <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {!loading && results.length === 0 && query && (
            <div className="text-center py-12 text-gray-500">
              No results found for "{query}"
            </div>
          )}

          {!loading && activeTab === 'users' && results.map((result: any) => (
            <div key={result.id} className="flex flex-col gap-3 rounded-lg bg-slate-800 p-4 transition-colors hover:bg-gray-700 sm:flex-row sm:items-center sm:gap-4">
              <img
                src={result.avatar_url || `https://ui-avatars.com/api/?name=${result.username}`}
                alt={result.username}
                className="w-12 h-12 rounded-full"
              />
              <div className="flex-1">
                <div className="font-medium text-white">{result.display_name || result.username}</div>
                <div className="text-sm text-gray-400">@{result.username}</div>
                {result.bio && <div className="text-sm text-gray-500 mt-1">{result.bio}</div>}
              </div>
            </div>
          ))}

          {!loading && activeTab === 'messages' && results.map((result: any) => (
            <div key={result.id} className="bg-slate-800 rounded-lg p-4 hover:bg-gray-700 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <img
                  src={result.sender.avatar_url || `https://ui-avatars.com/api/?name=${result.sender.username}`}
                  alt={result.sender.username}
                  className="w-8 h-8 rounded-full"
                />
                <div className="font-medium text-white">{result.sender.username}</div>
                <div className="text-sm text-gray-500">
                  {new Date(result.created_at).toLocaleDateString()}
                </div>
              </div>
              <div className="text-gray-300">{result.content}</div>
            </div>
          ))}

          {!loading && activeTab === 'groups' && results.map((result: any) => (
            <div key={result.id} className="flex flex-col gap-3 rounded-lg bg-slate-800 p-4 transition-colors hover:bg-gray-700 sm:flex-row sm:items-center sm:gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {result.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="font-medium text-white">{result.name}</div>
                {result.description && <div className="text-sm text-gray-400">{result.description}</div>}
              </div>
            </div>
          ))}

          {!loading && activeTab === 'events' && results.map((result: any) => (
            <div key={result.id} className="bg-slate-800 rounded-lg p-4 hover:bg-gray-700 transition-colors">
              <div className="font-medium text-white mb-2">{result.title}</div>
              {result.description && <div className="text-sm text-gray-400 mb-2">{result.description}</div>}
              <div className="flex flex-col gap-2 text-sm text-gray-500 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(result.start_time).toLocaleString()}
                </div>
                {result.location_name && <div>{result.location_name}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
