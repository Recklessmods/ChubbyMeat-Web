import { useEffect, useState, useRef } from 'react';
import { Send, Search, Heart, Loader2, Paperclip, Smile, Image as ImageIcon, X, User, Plus, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, Message } from '../types/database';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import ProfileView from './ProfileView';
import { emailService } from '../services/emailService';
import { API_CONFIG } from '../config/api';
import { EMOJI_LIST, QUICK_REACTIONS } from '../constants';

interface Conversation {
  profile: Profile;
  lastMessage?: Message;
  unreadCount: number;
  isGroup?: boolean;
  groupId?: string;
  groupName?: string;
  groupAvatar?: string;
}

interface GroupChat {
  id: string;
  name: string;
  avatar_url: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'admin' | 'moderator' | 'member';
  joined_at: string;
}


interface MessagesProps {
  selectedProfileId?: string | null;
  onConversationOpened?: () => void;
}

export default function Messages({ selectedProfileId, onConversationOpened }: MessagesProps) {
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [groupConversations, setGroupConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<(Message & { sender: Profile })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [gifSearchQuery, setGifSearchQuery] = useState('');
  const [gifs, setGifs] = useState<any[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [showProfileView, setShowProfileView] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    if (user?.id) {
      setSelectedConversation(null);
      setLoading(true);
      loadConversations();
    }
  }, [user?.id]);

  useEffect(() => {
    if (selectedProfileId && user?.id) {
      const loadProfile = async () => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', selectedProfileId)
          .maybeSingle();

        if (profile) {
          setSelectedConversation(profile);
          loadMessages(profile.id);
          onConversationOpened?.();
        }
      };
      loadProfile();
    }
  }, [selectedProfileId, user?.id]);

  useEffect(() => {
    if (!selectedConversation || !user?.id) return;

    loadMessages(selectedConversation.id);

    const channel = supabase
      .channel(`messages-${user.id}-${selectedConversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new.sender_id === selectedConversation.id || payload.new.receiver_id === selectedConversation.id) {
            loadMessages(selectedConversation.id);
          }
          loadConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new.sender_id === selectedConversation.id || payload.new.receiver_id === selectedConversation.id) {
            loadMessages(selectedConversation.id);
          }
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConversation, user?.id]);

  const loadConversations = async () => {
    const { data: sentMessages } = await supabase
      .from('messages')
      .select('receiver_id')
      .eq('sender_id', user?.id);

    const { data: receivedMessages } = await supabase
      .from('messages')
      .select('sender_id')
      .eq('receiver_id', user?.id);

    const userIds = new Set([
      ...(sentMessages?.map(m => m.receiver_id) || []),
      ...(receivedMessages?.map(m => m.sender_id) || []),
    ]);

    const conversationsList: Conversation[] = [];

    for (const userId of userIds) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profile) {
        const { data: lastMsg } = await supabase
          .from('messages')
          .select('*')
          .or(`and(sender_id.eq.${user?.id},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${user?.id})`)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const { count } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('sender_id', userId)
          .eq('receiver_id', user?.id)
          .eq('is_read', false);

        conversationsList.push({
          profile,
          lastMessage: lastMsg || undefined,
          unreadCount: count || 0,
        });
      }
    }

    conversationsList.sort((a, b) => {
      const aTime = a.lastMessage ? new Date(a.lastMessage.created_at).getTime() : 0;
      const bTime = b.lastMessage ? new Date(b.lastMessage.created_at).getTime() : 0;
      return bTime - aTime;
    });

    setConversations(conversationsList);
    setLoading(false);
  };

  const loadMessages = async (profileId: string) => {
    const { data } = await supabase
      .from('messages')
      .select('*, sender:profiles!sender_id(*)')
      .or(`and(sender_id.eq.${user?.id},receiver_id.eq.${profileId}),and(sender_id.eq.${profileId},receiver_id.eq.${user?.id})`)
      .order('created_at', { ascending: true });

    setMessages(data as any || []);

    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', profileId)
      .eq('receiver_id', user?.id)
      .eq('is_read', false);
  };

  const searchGifs = async (query: string) => {
    if (!query.trim()) {
      setGifs([]);
      return;
    }

    try {
      const response = await fetch(
        `https://api.giphy.com/v1/gifs/search?api_key=${API_CONFIG.GIPHY_API_KEY}&q=${encodeURIComponent(query)}&limit=${API_CONFIG.GIPHY_SEARCH_LIMIT}&rating=${API_CONFIG.GIPHY_RATING}`
      );
      const data = await response.json();
      setGifs(data.data || []);
    } catch (error) {
      console.error('Error fetching GIFs:', error);
    }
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

    if (file.size > 10 * 1024 * 1024) {
      addToast({
        type: 'error',
        title: 'File too large',
        message: 'File must be less than 10MB',
      });
      return;
    }

    setSelectedMedia(file);
    setMediaPreview(URL.createObjectURL(file));
  };

  const clearMedia = () => {
    setSelectedMedia(null);
    setMediaPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadMedia = async (): Promise<string | null> => {
    if (!selectedMedia) return null;

    setUploading(true);

    const fileExt = selectedMedia.name.split('.').pop();
    const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('message-media')
      .upload(fileName, selectedMedia);

    setUploading(false);

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('message-media')
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  };

  const sendMessage = async (e: React.FormEvent, gifUrl?: string) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedMedia && !gifUrl) || !selectedConversation || sending) return;

    setSending(true);

    let mediaUrl = gifUrl || null;
    let mediaType = gifUrl ? 'gif' : null;

    if (selectedMedia && !gifUrl) {
      mediaUrl = await uploadMedia();
      mediaType = selectedMedia.type.startsWith('image/') ? 'image' : 'video';
    }

    await supabase.from('messages').insert({
      sender_id: user?.id,
      receiver_id: selectedConversation.id,
      content: newMessage.trim() || (gifUrl ? 'Sent a GIF' : 'Sent a photo'),
      media_url: mediaUrl,
      media_type: mediaType,
    });

    const { data: myProfile } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user?.id)
      .maybeSingle();

    const { error: notifError } = await supabase.from('notifications').insert({
      user_id: selectedConversation.id,
      type: 'message',
      title: 'New Message',
      message: `${myProfile?.display_name || 'Someone'}: ${newMessage.trim() || (gifUrl ? 'Sent a GIF' : 'Sent a photo')}`,
      from_user_id: user?.id,
      from_user_name: myProfile?.display_name || 'Someone',
      from_user_avatar: myProfile?.avatar_url || null,
    });

    if (notifError) {
      console.error('Notification error:', notifError);
    }

    emailService.sendMessageEmail(
      selectedConversation.id,
      myProfile?.display_name || 'Someone',
      newMessage.trim() || (gifUrl ? 'Sent a GIF' : 'Sent a photo')
    );

    setNewMessage('');
    clearMedia();
    setShowGifPicker(false);
    await loadMessages(selectedConversation.id);
    await loadConversations();
    setSending(false);
  };

  const addReaction = async (messageId: string, emoji: string) => {
    const { data: message } = await supabase
      .from('messages')
      .select('reactions')
      .eq('id', messageId)
      .maybeSingle();

    if (message) {
      const reactions = message.reactions || {};
      reactions[emoji] = (reactions[emoji] || 0) + 1;

      await supabase
        .from('messages')
        .update({ reactions })
        .eq('id', messageId);

      if (selectedConversation) {
        await loadMessages(selectedConversation.id);
      }
    }
  };

  const markAsRead = async (messageId: string) => {
    if (!user?.id) return;

    const { data: message } = await supabase
      .from('messages')
      .select('read_by')
      .eq('id', messageId)
      .maybeSingle();

    if (message) {
      const readBy = message.read_by || [];
      if (!readBy.includes(user.id)) {
        readBy.push(user.id);
        await supabase
          .from('messages')
          .update({
            read_by: readBy,
            is_read: true
          })
          .eq('id', messageId);
      }
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.profile.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.profile.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const showConversationList = !selectedConversation || window.innerWidth >= 768;

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 opacity-20 animate-ping mx-auto" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-12 h-12 animate-spin text-cyan-400" />
            </div>
          </div>
          <p className="text-white mt-6 text-lg">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col md:flex-row bg-gradient-to-br from-slate-950/50 via-slate-900/50 to-slate-950/50">
      <div className={`${showConversationList ? 'flex' : 'hidden'} w-full md:w-80 border-r border-white/10 backdrop-blur-xl bg-gradient-to-br from-white/5 to-white/10 flex-col flex-shrink-0 md:flex`}>
        <div className="p-4 border-b border-white/10 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-cyan-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all text-white placeholder-slate-500 text-sm"
                aria-label="Search conversations"
              />
            </div>
            <button
              onClick={() => setShowCreateGroup(true)}
              className="p-3 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 transition-all shadow-lg text-white flex-shrink-0"
              aria-label="Create Group"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Heart className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-white text-sm">No conversations yet</p>
              <p className="text-xs text-slate-400 mt-1">Start matching to chat!</p>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.profile.id}
                onClick={() => setSelectedConversation(conv.profile)}
                className={`w-full p-4 flex items-center gap-3 hover:bg-white/10 transition-all border-b border-white/5 ${
                  selectedConversation?.id === conv.profile.id ? 'bg-white/10' : ''
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 flex items-center justify-center text-lg font-bold overflow-hidden shadow-lg">
                    {conv.profile.avatar_url ? (
                      <img src={conv.profile.avatar_url} alt={conv.profile.display_name} className="w-full h-full object-cover" />
                    ) : (
                      conv.profile.display_name.charAt(0)
                    )}
                  </div>
                  {conv.profile.is_online && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-slate-900" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-white truncate">{conv.profile.display_name}</span>
                    {conv.unreadCount > 0 && (
                      <span className="ml-2 w-5 h-5 rounded-full bg-rose-500 text-xs flex items-center justify-center flex-shrink-0 text-white font-semibold">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  {conv.lastMessage && (
                    <p className="text-xs text-slate-400 truncate">
                      {conv.lastMessage.sender_id === user?.id ? 'You: ' : ''}
                      {conv.lastMessage.content}
                    </p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className={`${selectedConversation ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0`}>
        {selectedConversation ? (
          <>
            <div className="p-4 sm:p-6 border-b border-white/10 backdrop-blur-xl bg-gradient-to-br from-white/5 to-white/10">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedConversation(null)}
                    className="rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div
                    className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity min-w-0"
                    onClick={() => setShowProfileView(true)}
                  >
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500 flex items-center justify-center text-lg font-bold overflow-hidden shadow-lg">
                      {selectedConversation.avatar_url ? (
                        <img src={selectedConversation.avatar_url} alt={selectedConversation.display_name} className="w-full h-full object-cover" />
                      ) : (
                        selectedConversation.display_name.charAt(0)
                      )}
                    </div>
                    {selectedConversation.is_online && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-base sm:text-lg text-white flex items-center gap-2 truncate">
                      {selectedConversation.display_name}
                      <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    </div>
                    <div className="text-xs sm:text-sm text-slate-400">
                      {selectedConversation.is_online ? 'Online' : 'Offline'}
                    </div>
                  </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {messages.map((message) => {
                const isOwn = message.sender_id === user?.id;
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}
                    onMouseEnter={() => !isOwn && markAsRead(message.id)}
                  >
                    <div className="relative max-w-xs sm:max-w-md">
                      <div
                        className={`rounded-2xl ${
                          isOwn
                            ? 'bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 text-white rounded-br-sm shadow-lg'
                            : 'bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-lg border border-white/10 text-white rounded-bl-sm'
                        }`}
                      >
                      {message.media_url && (
                        <div className="p-2">
                          {message.media_type === 'image' || message.media_type === 'gif' ? (
                            <img
                              src={message.media_url}
                              alt="Shared media"
                              className="rounded-lg max-w-xs w-full"
                            />
                          ) : message.media_type === 'video' ? (
                            <video
                              src={message.media_url}
                              controls
                              className="rounded-lg max-w-xs w-full"
                            />
                          ) : null}
                        </div>
                      )}
                      {message.content && (
                        <div className="px-4 py-3">
                          <p className="break-words text-sm leading-relaxed">{message.content}</p>
                        </div>
                      )}
                      <div
                        className={`px-4 pb-3 text-xs flex items-center justify-between gap-2 ${
                          isOwn ? 'text-white/70' : 'text-slate-400'
                        }`}
                      >
                        <span className="flex-shrink-0">
                          {new Date(message.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isOwn && message.is_read && (
                          <span className="text-xs flex-shrink-0">✓ Read</span>
                        )}
                      </div>
                      {message.reactions && Object.keys(message.reactions).length > 0 && (
                        <div className="px-4 pb-3 flex flex-wrap gap-1">
                          {Object.entries(message.reactions).map(([emoji, count]) => (
                            <div key={emoji} className="text-xs bg-white/10 px-2 py-1 rounded-full flex items-center gap-1">
                              <span>{emoji}</span>
                              <span className="text-white/70 text-xs">{count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      </div>
                      <div className="absolute -top-12 right-0 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 border border-white/20 rounded-lg p-2 flex gap-1 z-10 flex-wrap">
                        {QUICK_REACTIONS.map(emoji => (
                          <button
                            key={emoji}
                            onClick={() => addReaction(message.id, emoji)}
                            className="text-lg hover:scale-125 transition-transform"
                            aria-label={`Add ${emoji} reaction`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-white/10 backdrop-blur-sm bg-white/5">
              {mediaPreview && (
                <div className="p-4 border-b border-white/10">
                  <div className="relative inline-block">
                    {selectedMedia?.type.startsWith('video/') ? (
                      <video src={mediaPreview} className="h-20 rounded-lg" controls />
                    ) : (
                      <img src={mediaPreview} alt="Preview" className="h-20 rounded-lg" />
                    )}
                    <button
                      onClick={clearMedia}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {showEmojiPicker && (
                <div className="p-4 border-b border-white/10 max-h-48 overflow-y-auto">
                  <div className="grid grid-cols-8 gap-2">
                    {EMOJI_LIST.map((emoji, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setNewMessage(newMessage + emoji);
                        }}
                        className="text-2xl hover:scale-125 hover:bg-white/10 p-1 rounded transition-all"
                        title={emoji}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showGifPicker && (
                <div className="p-4 border-b border-white/10 max-h-96 overflow-y-auto">
                  <div className="mb-3">
                    <input
                      type="text"
                      value={gifSearchQuery}
                      onChange={(e) => {
                        setGifSearchQuery(e.target.value);
                        searchGifs(e.target.value);
                      }}
                      placeholder="Search GIFs..."
                      className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-rose-500 outline-none text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {gifs.map((gif) => (
                      <button
                        key={gif.id}
                        onClick={(e) => {
                          sendMessage(e, gif.images.fixed_height.url);
                        }}
                        className="aspect-square rounded-lg overflow-hidden hover:opacity-80 transition-opacity"
                      >
                        <img
                          src={gif.images.fixed_height.url}
                          alt={gif.title}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={sendMessage} className="p-4 sm:p-6">
                <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleMediaSelect}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
                    title="Upload photo or video"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEmojiPicker(!showEmojiPicker);
                      setShowGifPicker(false);
                    }}
                    className={`p-3 rounded-xl transition-all ${showEmojiPicker ? 'bg-rose-500' : 'bg-white/5 hover:bg-white/10'}`}
                    title="Add emoji"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowGifPicker(!showGifPicker);
                      setShowEmojiPicker(false);
                    }}
                    className={`p-3 rounded-xl transition-all ${showGifPicker ? 'bg-rose-500' : 'bg-white/5 hover:bg-white/10'}`}
                    title="Send GIF"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>

                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="order-last w-full flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all text-white placeholder-slate-500 sm:order-none"
                  />

                  <button
                    type="submit"
                    disabled={(!newMessage.trim() && !selectedMedia) || sending || uploading}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-pink-500 hover:from-rose-600 hover:via-fuchsia-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 font-semibold shadow-lg shadow-fuchsia-500/50"
                  >
                    {(sending || uploading) ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-slate-400">
              <Heart className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-xl">Select a conversation to start chatting</p>
            </div>
          </div>
        )}

        {selectedConversation && showProfileView && (
          <ProfileView
            profileId={selectedConversation.id}
            onClose={() => setShowProfileView(false)}
            onMessage={(profileId) => {
              setShowProfileView(false);
            }}
          />
        )}
      </div>
    </div>
  );
}
