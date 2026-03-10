import { useState, useEffect } from 'react';
import { Users, Plus, Send, MoreVertical, X, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { emailService } from '../services/emailService';

interface Group {
  id: string;
  name: string;
  description: string;
  avatar_url: string;
  created_by: string;
  created_at: string;
}

interface GroupMessage {
  id: string;
  group_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender: {
    username: string;
    avatar_url: string;
  };
}

export default function GroupChats() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [showGroupListMobile, setShowGroupListMobile] = useState(true);

  useEffect(() => {
    loadGroups();
  }, [user]);

  useEffect(() => {
    if (selectedGroup) {
      loadMessages(selectedGroup.id);
      subscribeToMessages(selectedGroup.id);
      if (window.innerWidth < 768) setShowGroupListMobile(false);
    }
  }, [selectedGroup]);

  const loadGroups = async () => {
    if (!user) return;

    const { data: memberData } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', user.id);

    if (memberData && memberData.length > 0) {
      const groupIds = memberData.map((m) => m.group_id);
      const { data: groupsData } = await supabase
        .from('group_chats')
        .select('*')
        .in('id', groupIds)
        .order('created_at', { ascending: false });

      if (groupsData) setGroups(groupsData);
    }
  };

  const loadMessages = async (groupId: string) => {
    const { data } = await supabase
      .from('group_messages')
      .select(`
        *,
        sender:profiles!sender_id(username, avatar_url)
      `)
      .eq('group_id', groupId)
      .order('created_at', { ascending: true });

    if (data) setMessages(data as any);
  };

  const subscribeToMessages = (groupId: string) => {
    const channel = supabase
      .channel(`group_messages:${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_messages',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          loadMessages(groupId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const createGroup = async () => {
    if (!user || !newGroupName.trim()) return;

    const { data: group } = await supabase
      .from('group_chats')
      .insert({
        name: newGroupName,
        description: newGroupDescription,
        created_by: user.id,
      })
      .select()
      .single();

    if (group) {
      await supabase.from('group_members').insert({
        group_id: group.id,
        user_id: user.id,
        role: 'admin',
      });

      setNewGroupName('');
      setNewGroupDescription('');
      setShowCreateGroup(false);
      loadGroups();
    }
  };

  const sendMessage = async () => {
    if (!user || !selectedGroup || !newMessage.trim()) return;

    await supabase.from('group_messages').insert({
      group_id: selectedGroup.id,
      sender_id: user.id,
      content: newMessage,
    });

    const { data: senderProfile } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    const { data: groupMembers } = await supabase
      .from('group_members')
      .select('user_id')
      .eq('group_id', selectedGroup.id)
      .neq('user_id', user.id);

    if (groupMembers && groupMembers.length > 0) {
      const notifications = groupMembers.map(member => ({
        user_id: member.user_id,
        type: 'group_message',
        title: `New message in ${selectedGroup.name}`,
        message: `${senderProfile?.display_name || 'Someone'}: ${newMessage.trim()}`,
        from_user_id: user.id,
        from_user_name: senderProfile?.display_name || 'Someone',
        from_user_avatar: senderProfile?.avatar_url || null,
        group_id: selectedGroup.id,
      }));

      await supabase.from('notifications').insert(notifications);

      for (const member of groupMembers) {
        emailService.sendGroupMessageEmail(
          member.user_id,
          senderProfile?.display_name || 'Someone',
          selectedGroup.name,
          newMessage.trim()
        );
      }
    }

    setNewMessage('');
  };

  return (
    <div className="flex min-h-[100dvh] bg-gray-900">
      <div className={`${showGroupListMobile ? "flex" : "hidden"} w-full flex-col border-r border-gray-700 bg-gray-800 md:flex md:w-80`}>
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5" />
            Groups
          </h2>
          <button
            onClick={() => setShowCreateGroup(true)}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5 text-gray-300" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {groups.map((group) => (
            <button
              key={group.id}
              onClick={() => {
                setSelectedGroup(group);
                if (window.innerWidth < 768) setShowGroupListMobile(false);
              }}
              className={`w-full p-4 flex items-center gap-3 hover:bg-gray-700 transition-colors ${
                selectedGroup?.id === group.id ? 'bg-gray-700' : ''
              }`}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {group.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 text-left">
                <div className="font-medium text-white">{group.name}</div>
                <div className="text-sm text-gray-400 truncate">{group.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className={`${showGroupListMobile ? "hidden" : "flex"} flex-1 flex-col md:flex`}>
        {selectedGroup ? (
          <>
            <div className="flex min-h-16 items-center justify-between border-b border-gray-700 bg-gray-800 px-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGroupListMobile(true)}
                    className="rounded-lg p-2 text-gray-300 hover:bg-gray-700 md:hidden"
                    aria-label="Back to groups"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <h3 className="truncate font-bold text-white">{selectedGroup.name}</h3>
                </div>
                <p className="truncate text-sm text-gray-400">{selectedGroup.description}</p>
              </div>
              <button className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
                <MoreVertical className="w-5 h-5 text-gray-300" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.sender_id === user?.id ? 'flex-row-reverse' : ''
                  }`}
                >
                  <img
                    src={message.sender.avatar_url || `https://ui-avatars.com/api/?name=${message.sender.username}`}
                    alt={message.sender.username}
                    className="w-10 h-10 rounded-full"
                  />
                  <div
                    className={`max-w-lg ${
                      message.sender_id === user?.id ? 'text-right' : ''
                    }`}
                  >
                    <div className="text-sm text-gray-400 mb-1">{message.sender.username}</div>
                    <div
                      className={`inline-block break-words px-4 py-2 rounded-2xl ${
                        message.sender_id === user?.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-800 text-white'
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-700 bg-gray-800 p-4 sm:p-6">
              <div className="flex gap-2 sm:gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-3 bg-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendMessage}
                  className="rounded-lg bg-blue-600 px-4 py-3 transition-colors hover:bg-blue-700 sm:px-6"
                >
                  <Send className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center px-4 text-center text-gray-500">
            <div className="text-center">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Select a group to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {showCreateGroup && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black bg-opacity-50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl bg-gray-800 p-4 sm:rounded-lg sm:p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Create Group</h3>
              <button
                onClick={() => setShowCreateGroup(false)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-300" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Group Name
                </label>
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter group name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={newGroupDescription}
                  onChange={(e) => setNewGroupDescription(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none"
                  placeholder="Enter group description"
                />
              </div>

              <button
                onClick={createGroup}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
              >
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
