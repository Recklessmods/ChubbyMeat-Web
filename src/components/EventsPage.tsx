import { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, Plus, X, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Event {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  location_lat: number;
  location_lng: number;
  location_name: string;
  start_time: string;
  end_time: string;
  image_url: string;
  max_attendees: number;
  created_at: string;
  attendee_count?: number;
  user_status?: string;
}

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    location_name: '',
    start_time: '',
    end_time: '',
    max_attendees: 0,
  });

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    const { data } = await supabase
      .from('events')
      .select(`
        *,
        attendees:event_attendees(count)
      `)
      .gte('start_time', new Date().toISOString())
      .order('start_time', { ascending: true });

    if (data) {
      setEvents(data.map((e: any) => ({
        ...e,
        attendee_count: e.attendees[0]?.count || 0,
      })));
    }
  };

  const createEvent = async () => {
    if (!user || !newEvent.title || !newEvent.start_time) return;

    const { data } = await supabase
      .from('events')
      .insert({
        ...newEvent,
        creator_id: user.id,
        max_attendees: newEvent.max_attendees || null,
      })
      .select()
      .single();

    if (data) {
      await supabase.from('event_attendees').insert({
        event_id: data.id,
        user_id: user.id,
        status: 'going',
      });

      setShowCreate(false);
      setNewEvent({
        title: '',
        description: '',
        location_name: '',
        start_time: '',
        end_time: '',
        max_attendees: 0,
      });
      loadEvents();
    }
  };

  const rsvpEvent = async (eventId: string, status: 'going' | 'interested' | 'not_going') => {
    if (!user) return;

    const { data: existing } = await supabase
      .from('event_attendees')
      .select('id')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('event_attendees')
        .update({ status })
        .eq('id', existing.id);
    } else {
      await supabase.from('event_attendees').insert({
        event_id: eventId,
        user_id: user.id,
        status,
      });
    }

    loadEvents();
  };

  return (
    <div className="min-h-[100dvh] bg-gray-900">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:p-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Calendar className="w-8 h-8" />
            Events
          </h1>
          <button
            onClick={() => setShowCreate(true)}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Event
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {events.map((event) => (
            <div key={event.id} className="bg-gray-800 rounded-lg overflow-hidden hover:shadow-xl transition-shadow">
              {event.image_url && (
                <img
                  src={event.image_url}
                  alt={event.title}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="p-6">
                <h3 className="text-xl font-bold text-white mb-2">{event.title}</h3>
                {event.description && (
                  <p className="text-gray-400 mb-4 line-clamp-2">{event.description}</p>
                )}

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Clock className="w-4 h-4" />
                    {new Date(event.start_time).toLocaleString()}
                  </div>
                  {event.location_name && (
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <MapPin className="w-4 h-4" />
                      {event.location_name}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Users className="w-4 h-4" />
                    {event.attendee_count} attending
                    {event.max_attendees && ` / ${event.max_attendees}`}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => rsvpEvent(event.id, 'going')}
                    className="flex-1 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white text-sm font-medium transition-colors"
                  >
                    Going
                  </button>
                  <button
                    onClick={() => rsvpEvent(event.id, 'interested')}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white text-sm font-medium transition-colors"
                  >
                    Interested
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">Create Event</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-300" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Event Title
                </label>
                <input
                  type="text"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter event title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none"
                  placeholder="Enter event description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  value={newEvent.location_name}
                  onChange={(e) => setNewEvent({ ...newEvent, location_name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter location"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Start Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newEvent.start_time}
                    onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    End Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newEvent.end_time}
                    onChange={(e) => setNewEvent({ ...newEvent, end_time: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Max Attendees (optional)
                </label>
                <input
                  type="number"
                  value={newEvent.max_attendees || ''}
                  onChange={(e) => setNewEvent({ ...newEvent, max_attendees: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Leave empty for unlimited"
                />
              </div>

              <button
                onClick={createEvent}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
              >
                Create Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
