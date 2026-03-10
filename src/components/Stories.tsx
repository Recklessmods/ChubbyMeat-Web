import { useState, useEffect } from 'react';
import { X, Plus, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getFriendStories, viewStory, createStory, deleteStory } from '../services/storiesService';

interface Story {
  id: string;
  user_id: string;
  media_url: string;
  media_type: 'image' | 'video';
  caption: string;
  created_at: string;
  expires_at: string;
  user: {
    username: string;
    avatar_url: string;
  };
  views: { count: number }[];
}

export default function Stories() {
  const { user } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [currentStoryIndex, setCurrentStoryIndex] = useState<number | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');

  useEffect(() => {
    loadStories();
  }, []);

  const loadStories = async () => {
    const { data } = await getFriendStories();
    if (data) setStories(data as any);
  };

  const handleViewStory = async (index: number) => {
    setCurrentStoryIndex(index);
    if (user && stories[index]) {
      await viewStory(stories[index].id, user.id);
    }
  };

  const nextStory = () => {
    if (currentStoryIndex !== null && currentStoryIndex < stories.length - 1) {
      handleViewStory(currentStoryIndex + 1);
    } else {
      setCurrentStoryIndex(null);
    }
  };

  const prevStory = () => {
    if (currentStoryIndex !== null && currentStoryIndex > 0) {
      handleViewStory(currentStoryIndex - 1);
    }
  };

  const handleUpload = async () => {
    if (!user || !uploadFile) return;

    const fileExt = uploadFile.name.split('.').pop();
    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
    const filePath = `stories/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(filePath, uploadFile);

    if (uploadError) {
      console.error('Error uploading story:', uploadError);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('media')
      .getPublicUrl(filePath);

    const mediaType = uploadFile.type.startsWith('video/') ? 'video' : 'image';

    await createStory(user.id, publicUrl, mediaType, caption);
    setShowUpload(false);
    setUploadFile(null);
    setCaption('');
    loadStories();
  };

  const groupedStories = stories.reduce((acc, story) => {
    if (!acc[story.user_id]) {
      acc[story.user_id] = [];
    }
    acc[story.user_id].push(story);
    return acc;
  }, {} as Record<string, Story[]>);

  return (
    <div className="min-h-[100dvh] bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:p-6">
        <div className="flex items-center gap-3 overflow-x-auto pb-4 sm:gap-4">
          <button
            onClick={() => setShowUpload(true)}
            className="flex-shrink-0 flex flex-col items-center gap-2"
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <span className="text-sm text-gray-300">Add Story</span>
          </button>

          {Object.entries(groupedStories).map(([userId, userStories]) => (
            <button
              key={userId}
              onClick={() => handleViewStory(stories.indexOf(userStories[0]))}
              className="flex-shrink-0 flex flex-col items-center gap-2"
            >
              <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-br from-pink-500 to-orange-500">
                <img
                  src={userStories[0].user.avatar_url || `https://ui-avatars.com/api/?name=${userStories[0].user.username}`}
                  alt={userStories[0].user.username}
                  className="w-full h-full rounded-full object-cover border-2 border-gray-900"
                />
              </div>
              <span className="text-sm text-gray-300">{userStories[0].user.username}</span>
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {userStories[0].views[0]?.count || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {currentStoryIndex !== null && (
        <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
          <button
            onClick={() => setCurrentStoryIndex(null)}
            className="absolute top-4 right-4 p-2 hover:bg-slate-800 rounded-full transition-colors z-10"
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {currentStoryIndex > 0 && (
            <button
              onClick={prevStory}
              className="absolute left-4 p-3 hover:bg-slate-800 rounded-full transition-colors z-10"
            >
              <ChevronLeft className="w-8 h-8 text-white" />
            </button>
          )}

          {currentStoryIndex < stories.length - 1 && (
            <button
              onClick={nextStory}
              className="absolute right-4 p-3 hover:bg-slate-800 rounded-full transition-colors z-10"
            >
              <ChevronRight className="w-8 h-8 text-white" />
            </button>
          )}

          <div className="max-w-lg w-full h-full flex flex-col">
            <div className="p-4 flex items-center gap-3">
              <img
                src={stories[currentStoryIndex].user.avatar_url || `https://ui-avatars.com/api/?name=${stories[currentStoryIndex].user.username}`}
                alt={stories[currentStoryIndex].user.username}
                className="w-10 h-10 rounded-full"
              />
              <div className="flex-1">
                <div className="font-medium text-white">
                  {stories[currentStoryIndex].user.username}
                </div>
                <div className="text-sm text-gray-400">
                  {new Date(stories[currentStoryIndex].created_at).toLocaleTimeString()}
                </div>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center p-4">
              {stories[currentStoryIndex].media_type === 'video' ? (
                <video
                  src={stories[currentStoryIndex].media_url}
                  controls
                  autoPlay
                  className="max-w-full max-h-full rounded-lg"
                />
              ) : (
                <img
                  src={stories[currentStoryIndex].media_url}
                  alt="Story"
                  className="max-w-full max-h-full rounded-lg object-contain"
                />
              )}
            </div>

            {stories[currentStoryIndex].caption && (
              <div className="p-4 bg-gradient-to-t from-black to-transparent">
                <p className="text-white text-center">{stories[currentStoryIndex].caption}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Create Story</h3>
              <button
                onClick={() => setShowUpload(false)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-300" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Upload Image or Video
                </label>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Caption
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add a caption..."
                />
              </div>

              <button
                onClick={handleUpload}
                disabled={!uploadFile}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded-lg text-white font-medium transition-colors"
              >
                Post Story
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { supabase } from '../lib/supabase';
