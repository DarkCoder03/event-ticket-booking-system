import { useEffect, useState } from 'react';
import { Ticket, Calendar, MapPin, XCircle, CheckCircle2, Ban } from 'lucide-react';
import api from '../api/client';

export default function MyBookings({ notify }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/me');
      setBookings(res.data.bookings);
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to fetch your bookings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      notify('Booking cancelled and seats restored.', 'success');
      loadBookings();
    } catch (err) {
      notify(err.response?.data?.error || 'Could not cancel booking', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="text-sm text-slate-500">
          View your confirmed passes or cancel upcoming reservations to release seats
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Ticket className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No bookings yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Head over to Explore Events to book your first ticket!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const isCancelled = b.status === 'cancelled';
            const isPast = new Date(b.event_date) <= new Date();

            return (
              <div
                key={b.id}
                className={`bg-white rounded-2xl border p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 ${
                  isCancelled ? 'border-slate-200 opacity-75' : 'border-slate-200/90'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-md">
                      {b.event_code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        isCancelled
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {isCancelled ? (
                        <>
                          <Ban className="w-3 h-3" /> Cancelled
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Confirmed
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{b.event_name}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {b.venue}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {new Date(b.event_date).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    <div className="text-xs text-slate-500">
                      {b.tickets} Ticket{b.tickets > 1 ? 's' : ''}
                    </div>
                    <div className="text-xl font-bold text-slate-900">
                      ₹{Number(b.total_price).toLocaleString('en-IN')}
                    </div>
                  </div>

                  {!isCancelled && !isPast && (
                    <button
                      disabled={cancellingId === b.id}
                      onClick={() => handleCancel(b.id)}
                      className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      {cancellingId === b.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
