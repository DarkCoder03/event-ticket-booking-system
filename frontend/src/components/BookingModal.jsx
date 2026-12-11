import { useState } from 'react';
import { X, Ticket, MapPin, Calendar, Minus, Plus, CheckCircle2 } from 'lucide-react';
import api from '../api/client';

export default function BookingModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const maxSeats = event.seats_available;
  const totalAmount = (Number(event.ticket_price) * tickets).toFixed(2);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post(`/events/${event.id}/book`, { tickets: Number(tickets) });
      onBooked(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}!`);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-indigo-300">
              {event.event_code}
            </span>
            <h3 className="text-lg font-bold leading-snug">{event.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmBooking} className="p-6 space-y-5">
          <div className="space-y-2 text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                {new Date(event.event_date).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                <strong className="text-slate-900">{maxSeats}</strong> seats remaining at ₹
                {Number(event.ticket_price).toLocaleString('en-IN')} / ticket
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Select Number of Tickets
            </label>
            <div className="flex items-center justify-between bg-slate-100 p-2 rounded-xl">
              <button
                type="button"
                disabled={tickets <= 1}
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-700 disabled:opacity-40 hover:bg-slate-50 transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-xl font-bold text-slate-900">{tickets}</span>
              <button
                type="button"
                disabled={tickets >= maxSeats}
                onClick={() => setTickets((t) => Math.min(maxSeats, t + 1))}
                className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center text-slate-700 disabled:opacity-40 hover:bg-slate-50 transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-sm font-medium text-slate-500">Total Payable</span>
            <span className="text-2xl font-bold text-slate-900">
              ₹{Number(totalAmount).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || maxSeats < 1}
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-1.5 transition shadow-md shadow-indigo-600/20"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
