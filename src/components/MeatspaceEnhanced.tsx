import { useEffect, useState, useRef } from 'react';
import { Heart, MessageCircle, Trash2, Send, Image as ImageIcon, Loader2, Upload, X, Award } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { meatspaceService } from '../services/meatspaceService';
import { MeatspacePost, UserPoints } from '../types/database';
import MeatspaceComments from './MeatspaceComments';

type Tab = 'feed' | 'leaderboard';

interface PostWithProfile extends MeatspacePost {
  profiles?: { display_name: string; avatar_url: string; id: string };
  reaction_counts?: Record<string, number>;
}

export default function MeatspaceEnhanced() {
  const { user, profile } = useAuth();
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('feed');
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [userPoints, setUserPoints] = useState<UserPoints | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const REACTIONS = {
    hot: '🔥',
    bearHug: '🐻',
    love: '❤️',
    bellyLove: '🍔',
  };

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      loadPosts(),
      loadUserPoints(),
      loadLeaderboard(),
    ]);
    setLoading(false);
  };

  const loadPosts = async () => {
    const data = await meatspaceService.getPosts(50);
    if (data) {
      const enrichedPosts = await enrichPosts(data);
      setPosts(enrichedPosts);
    }
  };

  const enrichPosts = async (posts: any[]) => {
    return Promise.all(
      posts.map(async (post) => {
        const reactionCounts = await meatspaceService.getPostReactions(post.id);
        return {
          ...post,
          reaction_counts: reactionCounts,
        };
      })
    );
  };

  const loadUserPoints = async () => {
    if (!user?.id) return;
    const points = await meatspaceService.getUserPoints(user.id);
    setUserPoints(points);
  };

  const loadLeaderboard = async () => {
    const data = await meatspaceService.getLeaderboard(20);
    setLeaderboard(data || []);
  };

  const handleCreatePost = async () => {
    if (!user?.id || (!newPostContent.trim() && !selectedMedia)) return;

    setUploading(true);
    try {
      let mediaUrl = null;
      let mediaType = 'image';

      if (selectedMedia) {
        const fileExt = selectedMedia.name.split('.').pop()?.toLowerCase();
        const fileName = `${Date.now()}.${fileExt}`;
        mediaType = selectedMedia.type.startsWith('video') ? 'video' : 'image';

        const { data, error } = await supabase.storage
          .from('meatspace')
          .upload(`posts/${user.id}/${fileName}`, selectedMedia);

        if (error) throw error;
        const { data: urlData } = supabase.storage
          .from('meatspace')
          .getPublicUrl(`posts/${user.id}/${fileName}`);
        mediaUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('meatspace_posts').insert({
        user_id: user.id,
        content: newPostContent.trim() || null,
        media_url: mediaUrl || '',
        media_type: mediaType,
      });

      if (error) {
        throw error;
      }

      setNewPostContent('');
      setSelectedMedia(null);
      setMediaPreview(null);
      setShowCreateModal(false);
      addToast({
        type: 'success',
        title: 'Post created',
        message: 'Your post has been shared!',
        duration: 3000,
      });
      await loadPosts();
    } catch (error) {
      console.error('Error creating post:', error);
      addToast({
        type: 'error',
        title: 'Failed to create post',
        message: error instanceof Error ? error.message : 'Unknown error',
        duration: 4000,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await supabase.from('meatspace_posts').delete().eq('id', postId);
      addToast({
        type: 'success',
        title: 'Post deleted',
        message: 'Your post has been removed',
        duration: 2000,
      });
      await loadPosts();
    } catch (error) {
      console.error('Error deleting post:', error);
      addToast({
        type: 'error',
        title: 'Failed to delete post',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  const handleReaction = async (postId: string, reactionKey: string) => {
    if (!user?.id) return;

    try {
      const existingReaction = await supabase
        .from('meatspace_reactions')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .eq('reaction_type', reactionKey)
        .maybeSingle();

      if (existingReaction.data) {
        await supabase
          .from('meatspace_reactions')
          .delete()
          .eq('id', existingReaction.data.id);
      } else {
        await supabase.from('meatspace_reactions').insert({
          post_id: postId,
          user_id: user.id,
          reaction_type: reactionKey,
        });
      }

      await loadPosts();
    } catch (error) {
      console.error('Error handling reaction:', error);
    }
  };

  const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedMedia(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6">
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-slate-700">
          <button
            onClick={() => setActiveTab('feed')}
            className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 font-medium text-center transition-colors text-sm sm:text-base ${
              activeTab === 'feed'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
            }`}
          >
            Feed
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 font-medium text-center transition-colors text-sm sm:text-base ${
              activeTab === 'leaderboard'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
            }`}
          >
            Leaderboard
          </button>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-6">
          {activeTab === 'feed' && (
            <div className="space-y-4">
              {/* Create Post Card */}
              {!showCreateModal && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="w-full p-3 sm:p-4 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left"
                >
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {profile?.display_name?.charAt(0) || 'U'}
                    </div>
                    <span className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">Share something...</span>
                  </div>
                </button>
              )}

              {/* Create Post Modal */}
              {showCreateModal && (
                <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {profile?.display_name?.charAt(0) || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <textarea
                        value={newPostContent}
                        onChange={(e) => setNewPostContent(e.target.value)}
                        placeholder="What's on your mind?"
                        className="w-full p-3 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 focus:border-blue-400 dark:focus:border-blue-600 focus:outline-none resize-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                        rows={3}
                      />
                    </div>
                  </div>

                  {mediaPreview && (
                    <div className="mb-3 relative rounded-lg overflow-hidden bg-gray-900 flex items-center justify-center" style={{ maxHeight: 'clamp(160px, 40vw, 240px)', aspectRatio: '16/9' }}>
                      <img src={mediaPreview} alt="Preview" className="w-full h-full object-contain" />
                      <button
                        onClick={() => {
                          setMediaPreview(null);
                          setSelectedMedia(null);
                        }}
                        className="absolute top-2 right-2 p-1 bg-black/50 rounded-lg hover:bg-black/70 text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 text-sm font-medium transition-all"
                    >
                      <ImageIcon className="w-4 h-4" />
                      Add Image
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleMediaSelect}
                      className="hidden"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowCreateModal(false);
                        setNewPostContent('');
                        setMediaPreview(null);
                        setSelectedMedia(null);
                      }}
                      className="flex-1 px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 font-medium transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreatePost}
                      disabled={uploading || (!newPostContent.trim() && !selectedMedia)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-medium transition-all"
                    >
                      {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                      Post
                    </button>
                  </div>
                </div>
              )}

              {/* Posts List */}
              {posts.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                  <p className="text-gray-600 dark:text-gray-400 font-medium">No posts yet</p>
                  <p className="text-gray-500 dark:text-gray-500 text-sm">Be the first to share something!</p>
                </div>
              ) : (
                posts.map((post) => (
                  <div key={post.id} className="p-3 sm:p-4 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 transition-all">
                    {/* Post Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {post.profiles?.avatar_url ? (
                          <img
                            src={post.profiles.avatar_url}
                            alt={post.profiles.display_name}
                            className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {post.profiles?.display_name?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white truncate">
                            {post.profiles?.display_name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(post.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {post.user_id === user?.id && (
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="p-2 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Post Content */}
                    {post.content && (
                      <p className="text-gray-700 dark:text-gray-300 mb-3 break-words leading-relaxed text-sm">
                        {post.content}
                      </p>
                    )}

                    {/* Media */}
                    {post.media_url && (
                      <div className="mb-3 rounded-lg overflow-hidden bg-gray-900 dark:bg-slate-950 flex items-center justify-center" style={{ maxHeight: 'clamp(180px, 50vw, 280px)', aspectRatio: '16/9' }}>
                        {post.media_type === 'video' ? (
                          <video src={post.media_url} controls className="w-full h-full object-contain" />
                        ) : (
                          <img src={post.media_url} alt="Post" className="w-full h-full object-contain" />
                        )}
                      </div>
                    )}

                    {/* Reactions */}
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(REACTIONS).map(([key, emoji]) => {
                        const count = post.reaction_counts?.[key] || 0;
                        return (
                          <button
                            key={key}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReaction(post.id, key);
                            }}
                            className={`px-3 py-1.5 rounded-full font-medium transition-all flex items-center gap-1 text-sm ${
                              count > 0
                                ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                                : 'bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 border border-gray-200 dark:border-slate-600'
                            }`}
                          >
                            <span className="text-lg">{emoji}</span>
                            {count > 0 && <span className="text-xs font-semibold text-gray-700 dark:text-amber-200">{count}</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Comments Section */}
                    <MeatspaceComments postId={post.id} />
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="space-y-2">
              {leaderboard.length === 0 ? (
                <div className="text-center py-12">
                  <Award className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                  <p className="text-gray-600 dark:text-gray-400 font-medium">Leaderboard coming soon</p>
                  <p className="text-gray-500 dark:text-gray-500 text-sm">Create posts to climb the ranks!</p>
                </div>
              ) : (
                leaderboard.map((entry, idx) => (
                  <div key={entry.user_id} className="p-4 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 flex items-center justify-between transition-all">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0 ${
                        idx === 0 ? 'bg-amber-400' :
                        idx === 1 ? 'bg-gray-400' :
                        idx === 2 ? 'bg-orange-500' :
                        'bg-blue-400'
                      }`}>
                        {idx < 3 ? ['🥇', '🥈', '🥉'][idx] : idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {typeof entry.profiles === 'object' ? entry.profiles.display_name : 'User'}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Level {entry.level}</div>
                      </div>
                    </div>
                    <div className="text-right ml-4 flex-shrink-0">
                      <div className="font-bold text-amber-600 dark:text-amber-400 text-lg">{entry.total_points}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">points</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
