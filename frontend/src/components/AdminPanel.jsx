import { useEffect, useState } from 'react';
import { PlusCircle, Pencil, Trash2, Armchair, X } from 'lucide-react';
import api from '../api/client';

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: 'conference',
  event_date: '',
  ticket_price: '',
  seats_available: '',
};

export default function AdminPanel({ notify }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data.events);
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to load events', 'error');
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        event_date: new Date(form.event_date).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: Number(form.seats_available),
      };

      if (editingId) {
        await api.put(`/events/${editingId}`, payload);
        notify('Event updated successfully!', 'success');
      } else {
        await api.post('/events', payload);
        notify('New event published!', 'success');
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      loadEvents();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to save event', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (ev) => {
    const localIso = new Date(ev.event_date).toISOString().slice(0, 16);
    setEditingId(ev.id);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      event_date: localIso,
      ticket_price: ev.ticket_price,
      seats_available: ev.seats_available,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This will also remove associated bookings.`)) return;
    try {
      await api.delete(`/events/${id}`);
      notify('Event deleted.', 'success');
      loadEvents();
    } catch (err) {
      notify(err.response?.data?.error || 'Delete failed', 'error');
    }
  };

  const handleAddSeats = async (eventId) => {
    const seatsToAdd = Number(seatInputs[eventId]);
    if (!seatsToAdd || seatsToAdd < 1) {
      notify('Enter at least 1 seat to add', 'error');
      return;
    }
    try {
      await api.post(`/events/${eventId}/add-seats`, { seats: seatsToAdd });
      notify(`Added ${seatsToAdd} seats!`, 'success');
      setSeatInputs({ ...seatInputs, [eventId]: '' });
      loadEvents();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to add seats', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/90">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editingId ? 'Edit Event' : 'Create New Event'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each event requires a unique event code (e.g. CONF-2026)
            </p>
          </div>
          {editingId && (
            <button
              onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Event Code *</label>
            <input
              type="text"
              required
              placeholder="SUMMIT-2026"
              value={form.event_code}
              onChange={(e) => setForm({ ...form, event_code: e.target.value.toUpperCase() })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Event Name *</label>
            <input
              type="text"
              required
              placeholder="Tech Craft Conference"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Venue *</label>
            <input
              type="text"
              required
              placeholder="Bengaluru Convention Center"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white capitalize focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="conference">Conference</option>
              <option value="concert">Concert</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Date & Time *</label>
            <input
              type="datetime-local"
              required
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="499"
                value={form.ticket_price}
                onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Seats *</label>
              <input
                type="number"
                required
                min="0"
                placeholder="100"
                value={form.seats_available}
                onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 transition shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              {submitting ? 'Saving...' : editingId ? 'Update Event' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">Manage Events & Seat Inventory</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Event</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Price</th>
                <th className="py-3.5 px-4">Seats</th>
                <th className="py-3.5 px-4">Add Seats</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{ev.event_code}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{ev.name}</div>
                    <div className="text-xs text-slate-500">{ev.venue}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {new Date(ev.event_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                  </td>
                  <td className="py-3.5 px-4 font-semibold">₹{Number(ev.ticket_price)}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        ev.seats_available === 0
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {ev.seats_available}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        placeholder="+Seats"
                        value={seatInputs[ev.id] || ''}
                        onChange={(e) =>
                          setSeatInputs({ ...seatInputs, [ev.id]: e.target.value })
                        }
                        className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        onClick={() => handleAddSeats(ev.id)}
                        title="Add Seats"
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Armchair className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1">
                    <button
                      onClick={() => handleEdit(ev)}
                      title="Edit"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(ev.id, ev.name)}
                      title="Delete"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
