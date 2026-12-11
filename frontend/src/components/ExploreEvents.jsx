import { useEffect, useState } from 'react';
import { Search, MapPin, Calendar, Ticket, RotateCcw, SlidersHorizontal } from 'lucide-react';
import api from '../api/client';
import BookingModal from './BookingModal';

const CATEGORIES = ['all', 'conference', 'concert', 'sports', 'theatre'];

export default function ExploreEvents({ notify }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: 'all',
    min_price: '',
    max_price: '',
    start_date: '',
    end_date: '',
  });

  const fetchEvents = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (activeFilters.name.trim()) params.name = activeFilters.name.trim();
      if (activeFilters.venue.trim()) params.venue = activeFilters.venue.trim();
      if (activeFilters.category && activeFilters.category !== 'all') {
        params.category = activeFilters.category;
      }
      if (activeFilters.min_price !== '') params.min_price = activeFilters.min_price;
      if (activeFilters.max_price !== '') params.max_price = activeFilters.max_price;
      if (activeFilters.start_date) params.start_date = activeFilters.start_date;
      if (activeFilters.end_date) params.end_date = activeFilters.end_date;

      const hasFilters = Object.keys(params).length > 0;
      const res = hasFilters
        ? await api.get('/events/search', { params })
        : await api.get('/events');

      setEvents(res.data.events);
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleReset = () => {
    const empty = {
      name: '',
      venue: '',
      category: 'all',
      min_price: '',
      max_price: '',
      start_date: '',
      end_date: '',
    };
    setFilters(empty);
    fetchEvents(empty);
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
            <p className="text-sm text-slate-500">
              Filter by event name, city/venue, category, date range, or ticket price
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-full self-start">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {events.length} Event{events.length !== 1 ? 's' : ''} Found
          </span>
        </div>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search event name..."
                value={filters.name}
                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="City or venue..."
                value={filters.venue}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white capitalize focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                placeholder="Min ₹"
                value={filters.min_price}
                onChange={(e) => setFilters({ ...filters, min_price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="number"
                min="0"
                placeholder="Max ₹"
                value={filters.max_price}
                onChange={(e) => setFilters({ ...filters, max_price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Date Range:</span>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs"
              />
              <span>to</span>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Ticket className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No upcoming events match your search</h3>
          <p className="text-sm text-slate-500 mt-1">Try clearing filters to explore all scheduled events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const soldOut = event.seats_available === 0;
            const lowSeats = event.seats_available > 0 && event.seats_available <= 10;

            return (
              <div
                key={event.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold capitalize bg-indigo-50 text-indigo-700">
                      {event.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{event.event_code}</span>
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-slate-900 line-clamp-2">{event.name}</h2>
                  </div>

                  <div className="space-y-2 text-sm text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <span className="line-clamp-1">{event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        {new Date(event.event_date).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      ₹{Number(event.ticket_price).toLocaleString('en-IN')}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        soldOut
                          ? 'text-rose-600'
                          : lowSeats
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {soldOut
                        ? 'Sold Out'
                        : lowSeats
                        ? `Only ${event.seats_available} left!`
                        : `${event.seats_available} seats available`}
                    </div>
                  </div>

                  <button
                    disabled={soldOut}
                    onClick={() => setSelectedEvent(event)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                      soldOut
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20'
                    }`}
                  >
                    {soldOut ? 'Sold Out' : 'Book Now'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={(msg) => {
            notify(msg, 'success');
            fetchEvents();
          }}
        />
      )}
    </div>
  );
}
