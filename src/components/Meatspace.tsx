import { useEffect, useState, useRef } from 'react';
import { Heart, MessageCircle, Trash2, Send, Image as ImageIcon, Video as VideoIcon, Loader2, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface Post {
  id: string;
  user_id: string;
  content: string;
  media_url: string;
  media_type: 'image' | 'video';
  likes_count: number;
  comments_count: number;
  created_at: string;
  author: {
    id: string;
    display_name: string;
    username: string;
    avatar_url: string | null;
  };
  user_has_liked: boolean;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user: {
    display_name: string;
    username: string;
    avatar_url: string | null;
  };
}

export default function Meatspace() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadPosts();

    const channel = supabase
      .channel('meatspace-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meatspace_posts' },
        () => loadPosts()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meatspace_likes' },
        () => loadPosts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadPosts = async () => {
    const { data: postsData } = await supabase
      .from('meatspace_posts')
      .select(`
        *,
        author:profiles!user_id(id, display_name, username, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (postsData) {
      const postsWithLikes = await Promise.all(
        postsData.map(async (post) => {
          const { data: likeData } = await supabase
            .from('meatspace_likes')
            .select('id')
            .eq('post_id', post.id)
            .eq('user_id', user?.id)
            .maybeSingle();

          return {
            ...post,
            author: Array.isArray(post.author) ? post.author[0] : post.author,
            user_has_liked: !!likeData,
          };
        })
      );

      setPosts(postsWithLikes);
    }

    setLoading(false);
  };

  const handleMediaSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      addToast({
        type: 'error',
        title: 'Invalid file',
        message: 'Please select an image or video file',
      });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      addToast({
        type: 'error',
        title: 'File too large',
        message: 'File must be less than 50MB',
      });
      return;
    }

    setSelectedMedia(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const uploadMedia = async (): Promise<{ url: string; type: 'image' | 'video' } | null> => {
    if (!selectedMedia) return null;

    setUploading(true);

    const fileExt = selectedMedia.name.split('.').pop();
    const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

    const { error } = await supabase.storage
      .from('meatspace-media')
      .upload(fileName, selectedMedia);

    setUploading(false);

    if (error) {
      console.error('Upload error:', error);
      addToast({
        type: 'error',
        title: 'Upload failed',
        message: 'Could not upload media',
      });
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('meatspace-media')
      .getPublicUrl(fileName);

    return {
      url: urlData.publicUrl,
      type: selectedMedia.type.startsWith('image/') ? 'image' : 'video',
    };
  };

  const createPost = async () => {
    if (!selectedMedia) {
      addToast({
        type: 'error',
        title: 'Missing media',
        message: 'Please select a photo or video',
      });
      return;
    }

    const mediaData = await uploadMedia();
    if (!mediaData) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user?.id)
      .maybeSingle();

    await supabase.from('meatspace_posts').insert({
      user_id: user?.id,
      content: newPostContent.trim(),
      media_url: mediaData.url,
      media_type: mediaData.type,
    });

    const { data: friends } = await supabase
      .from('friends')
      .select('user1_id, user2_id')
      .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`)
      .eq('status', 'accepted');

    if (friends && friends.length > 0) {
      const friendIds = friends.map(f => f.user1_id === user?.id ? f.user2_id : f.user1_id);

      const notifications = friendIds.map(friendId => ({
        user_id: friendId,
        type: 'meatspace_post',
        title: 'New Meatspace Post',
        message: `${profile?.display_name || 'Someone'} posted on Meatspace`,
        from_user_id: user?.id,
        from_user_name: profile?.display_name || 'Someone',
        from_user_avatar: profile?.avatar_url || null,
      }));

      await supabase.from('notifications').insert(notifications);
    }

    setNewPostContent('');
    setSelectedMedia(null);
    setMediaPreview(null);
    setShowCreateModal(false);
    loadPosts();
  };

  const toggleLike = async (post: Post) => {
    if (post.user_has_liked) {
      await supabase
        .from('meatspace_likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', user?.id);
    } else {
      await supabase.from('meatspace_likes').insert({
        post_id: post.id,
        user_id: user?.id,
      });
    }
    loadPosts();
  };

  const deletePost = async (postId: string) => {
    setDeleteConfirm(postId);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    await supabase.from('meatspace_posts').delete().eq('id', deleteConfirm);
    setDeleteConfirm(null);
    loadPosts();
  };

  const loadComments = async (postId: string) => {
    const { data } = await supabase
      .from('meatspace_comments')
      .select(`
        *,
        user:profiles!user_id(display_name, username, avatar_url)
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (data) {
      setComments(
        data.map((c) => ({
          ...c,
          user: Array.isArray(c.user) ? c.user[0] : c.user,
        }))
      );
    }
  };

  const addComment = async () => {
    if (!newComment.trim() || !selectedPost) return;

    await supabase.from('meatspace_comments').insert({
      post_id: selectedPost.id,
      user_id: user?.id,
      content: newComment.trim(),
    });

    setNewComment('');
    loadComments(selectedPost.id);
    loadPosts();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-rose-400" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-6">
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full p-6 rounded-2xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 text-white font-semibold text-lg shadow-lg shadow-fuchsia-500/50 transition-all flex items-center justify-center gap-3"
          >
            <Upload className="w-6 h-6" />
            Post to MEATSPACE
          </button>
        </div>

        <div className="space-y-6">
          {posts.map((post) => (
            <div
              key={post.id}
              className="rounded-2xl overflow-hidden backdrop-blur-xl dark:bg-white/5 bg-gray-100 border dark:border-white/10 border-gray-300 shadow-xl"
            >
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 flex items-center justify-center text-lg font-bold text-white overflow-hidden">
                    {post.author.avatar_url ? (
                      <img src={post.author.avatar_url} alt={post.author.display_name} className="w-full h-full object-cover" />
                    ) : (
                      post.author.display_name.charAt(0)
                    )}
                  </div>
                  <div>
                    <div className="font-semibold dark:text-white text-gray-900">{post.author.display_name}</div>
                    <div className="text-sm dark:text-slate-400 text-gray-600">@{post.author.username}</div>
                  </div>
                </div>
                {post.user_id === user?.id && (
                  <button
                    onClick={() => deletePost(post.id)}
                    className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>

              {post.media_type === 'image' ? (
                <img src={post.media_url} alt="Post" className="w-full max-h-[600px] object-cover" />
              ) : (
                <video src={post.media_url} controls className="w-full max-h-[600px]" />
              )}

              <div className="p-4">
                {post.content && (
                  <p className="dark:text-white text-gray-900 mb-3">{post.content}</p>
                )}

                <div className="flex items-center gap-4 mb-3">
                  <button
                    onClick={() => toggleLike(post)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                      post.user_has_liked
                        ? 'bg-rose-500 text-white'
                        : 'dark:bg-white/5 bg-gray-200 dark:text-slate-300 text-gray-700 hover:bg-rose-500/20'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${post.user_has_liked ? 'fill-current' : ''}`} />
                    <span className="font-semibold">{post.likes_count}</span>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedPost(post);
                      loadComments(post.id);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl dark:bg-white/5 bg-gray-200 dark:text-slate-300 text-gray-700 hover:bg-blue-500/20 transition-all"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span className="font-semibold">{post.comments_count}</span>
                  </button>
                </div>

                <div className="text-xs dark:text-slate-400 text-gray-600">
                  {new Date(post.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          ))}

          {posts.length === 0 && (
            <div className="text-center py-12 dark:text-slate-400 text-gray-600">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl font-semibold mb-2">No posts yet</p>
              <p>Be the first to post to MEATSPACE</p>
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-2xl w-full bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 from-white to-gray-50 rounded-2xl shadow-2xl border dark:border-white/10 border-gray-300 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold dark:text-white text-gray-900">Create Post</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setSelectedMedia(null);
                  setMediaPreview(null);
                  setNewPostContent('');
                }}
                className="p-2 rounded-lg dark:hover:bg-white/10 hover:bg-gray-200 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleMediaSelect}
              className="hidden"
            />

            {!mediaPreview ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-video rounded-xl border-2 border-dashed dark:border-white/20 border-gray-300 dark:hover:border-rose-500 hover:border-rose-500 transition-colors flex flex-col items-center justify-center gap-4 dark:bg-white/5 bg-gray-100"
              >
                <div className="flex gap-4">
                  <ImageIcon className="w-12 h-12 dark:text-slate-400 text-gray-600" />
                  <VideoIcon className="w-12 h-12 dark:text-slate-400 text-gray-600" />
                </div>
                <p className="dark:text-slate-300 text-gray-700 font-semibold">Click to select photo or video</p>
                <p className="text-sm dark:text-slate-400 text-gray-600">Max 50MB</p>
              </button>
            ) : (
              <div className="relative mb-4">
                {selectedMedia?.type.startsWith('image/') ? (
                  <img src={mediaPreview} alt="Preview" className="w-full rounded-xl" />
                ) : (
                  <video src={mediaPreview} controls className="w-full rounded-xl" />
                )}
                <button
                  onClick={() => {
                    setSelectedMedia(null);
                    setMediaPreview(null);
                  }}
                  className="absolute top-2 right-2 p-2 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            <textarea
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              placeholder="Add a caption... (optional)"
              className="w-full px-4 py-3 rounded-xl dark:bg-white/10 bg-white border dark:border-white/10 border-gray-300 dark:text-white text-gray-900 placeholder:dark:text-slate-500 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500 mb-4"
              rows={3}
            />

            <button
              onClick={createPost}
              disabled={!selectedMedia || uploading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 text-white font-semibold shadow-lg shadow-fuchsia-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Posting...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Post to MEATSPACE
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-2xl w-full max-h-[90vh] bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 from-white to-gray-50 rounded-2xl shadow-2xl border dark:border-white/10 border-gray-300 flex flex-col">
            <div className="flex items-center justify-between p-6 border-b dark:border-white/10 border-gray-300">
              <h2 className="text-2xl font-bold dark:text-white text-gray-900">Comments</h2>
              <button
                onClick={() => {
                  setSelectedPost(null);
                  setComments([]);
                }}
                className="p-2 rounded-lg dark:hover:bg-white/10 hover:bg-gray-200 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white overflow-hidden flex-shrink-0">
                    {comment.user.avatar_url ? (
                      <img src={comment.user.avatar_url} alt={comment.user.display_name} className="w-full h-full object-cover" />
                    ) : (
                      comment.user.display_name.charAt(0)
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold dark:text-white text-gray-900">{comment.user.display_name}</span>
                      <span className="text-xs dark:text-slate-400 text-gray-600">
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="dark:text-slate-300 text-gray-700">{comment.content}</p>
                  </div>
                </div>
              ))}

              {comments.length === 0 && (
                <div className="text-center py-8 dark:text-slate-400 text-gray-600">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No comments yet. Be the first to comment!</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t dark:border-white/10 border-gray-300">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addComment()}
                  placeholder="Write a comment..."
                  className="flex-1 px-4 py-3 rounded-xl dark:bg-white/10 bg-white border dark:border-white/10 border-gray-300 dark:text-white text-gray-900 placeholder:dark:text-slate-500 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  onClick={addComment}
                  disabled={!newComment.trim()}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-semibold shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 from-white to-gray-50 rounded-2xl shadow-2xl border dark:border-white/10 border-gray-300 p-6 max-w-sm">
            <h2 className="text-xl font-bold dark:text-white text-gray-900 mb-4">Delete Post?</h2>
            <p className="dark:text-slate-300 text-gray-700 mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-lg dark:bg-white/10 bg-gray-200 dark:hover:bg-white/20 hover:bg-gray-300 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
