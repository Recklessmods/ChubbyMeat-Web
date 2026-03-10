import { useState, useEffect } from 'react';
import { MessageCircle, Users, Plus, Send, X, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Room {
  id: string;
  name: string;
  description: string;
  icon: string;
  topic: string;
  is_public: boolean;
  created_by: string;
  created_at: string;
}

interface RoomMessage {
  id: string;
  room_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: { display_name: string; avatar_url: string };
}

export default function CommunityRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [memberCount, setMemberCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (selectedRoom) {
      loadMessages(selectedRoom.id);
      loadMemberCount(selectedRoom.id);

      const subscription = supabase
        .channel(`room:${selectedRoom.id}`)
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${selectedRoom.id}` },
          (payload) => {
            setMessages(prev => [...prev, payload.new as RoomMessage]);
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [selectedRoom]);

  const loadRooms = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('community_rooms')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: true });

    if (data) {
      setRooms(data);
      if (data.length > 0) {
        setSelectedRoom(data[0]);
      }
    }
    setLoading(false);
  };

  const loadMessages = async (roomId: string) => {
    const { data } = await supabase
      .from('room_messages')
      .select(`
        id,
        room_id,
        user_id,
        content,
        created_at,
        profiles(display_name, avatar_url)
      `)
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(50);

    if (data) {
      setMessages(data);
    }
  };

  const loadMemberCount = async (roomId: string) => {
    const { count } = await supabase
      .from('room_members')
      .select('*', { count: 'exact' })
      .eq('room_id', roomId);

    if (count !== null) {
      setMemberCount(count);
    }
  };

  const joinRoom = async (roomId: string) => {
    if (!user?.id) return;

    const { error } = await supabase
      .from('room_members')
      .insert({
        room_id: roomId,
        user_id: user.id,
      });

    if (!error) {
      loadMemberCount(roomId);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedRoom || !user?.id) return;

    const { error } = await supabase
      .from('room_messages')
      .insert({
        room_id: selectedRoom.id,
        user_id: user.id,
        content: newMessage,
      });

    if (!error) {
      setNewMessage('');
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-hidden flex flex-col lg:flex-row gap-0 lg:gap-4 p-0 lg:p-4 sm:p-6">
      {/* Rooms List - Mobile drawer / desktop sidebar */}
      <div className={`w-full lg:w-64 lg:flex-shrink-0 lg:overflow-auto space-y-2 ${selectedRoom ? 'hidden' : 'flex flex-col'} lg:flex lg:flex-col bg-gradient-to-br lg:bg-transparent from-white/5 to-white/10 lg:bg-none p-4 sm:p-6 lg:p-0 border-b lg:border-b-0 border-white/10`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Community Rooms</h2>
          {selectedRoom && (
            <button
              onClick={() => setSelectedRoom(null)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition-colors text-white"
              aria-label="Close room list"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {rooms.map(room => (
          <button
            key={room.id}
            onClick={() => setSelectedRoom(room)}
            className={`w-full text-left px-4 py-3 rounded-lg transition-all text-sm ${
              selectedRoom?.id === room.id
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                : 'bg-white/5 hover:bg-white/10 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-2xl flex-shrink-0">{room.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate text-sm">{room.name}</div>
                <div className="text-xs opacity-75 truncate">{room.description}</div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Chat Area */}
      {selectedRoom ? (
        <div className="flex-1 flex flex-col rounded-2xl lg:rounded-2xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10 backdrop-blur-lg overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSelectedRoom(null)}
                className="lg:hidden p-2 rounded-lg hover:bg-white/10 transition-colors text-white flex-shrink-0"
                aria-label="Back to rooms"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="text-2xl flex-shrink-0">{selectedRoom.icon}</span>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-white truncate">{selectedRoom.name}</h3>
                <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-400">
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Users className="w-4 h-4" />
                    {memberCount}
                  </div>
                  <p className="truncate hidden sm:block">{selectedRoom.description}</p>
                </div>
              </div>
            </div>
            {memberCount === 0 && (
              <button
                onClick={() => joinRoom(selectedRoom.id)}
                className="px-3 sm:px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold text-sm transition-all flex items-center gap-2 flex-shrink-0"
                aria-label="Join room"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Join</span>
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                <div className="text-center">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-white text-sm">No messages yet. Be the first!</p>
                </div>
              </div>
            ) : (
              messages.map(msg => (
                <div key={msg.id} className="flex gap-3 group">
                  <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">
                    {msg.profiles?.display_name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-white text-xs sm:text-sm truncate">
                        {msg.profiles?.display_name || 'Anonymous'}
                      </span>
                      <span className="text-xs text-slate-500 flex-shrink-0">
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-200 text-xs sm:text-sm break-words leading-relaxed mt-1">{msg.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <div className="p-4 sm:p-6 border-t border-white/10 flex-shrink-0">
            <div className="flex gap-2 sm:gap-3">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Say something..."
                className="flex-1 px-4 py-2 sm:py-3 rounded-lg bg-white/5 border border-white/10 focus:border-cyan-500/50 focus:outline-none text-white placeholder-slate-500 text-sm transition-colors"
                aria-label="Message input"
              />
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                className="px-3 sm:px-4 py-2 sm:py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all flex items-center gap-2 flex-shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden lg:flex flex-1 items-center justify-center">
          <p className="text-slate-400">Select a room to start chatting</p>
        </div>
      )}
    </div>
  );
}
