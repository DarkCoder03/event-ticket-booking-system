import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';

export default function BookingModal({ event, onClose, onConfirm, bookingLoading }) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const maxTickets = Math.max(1, Number(event.seats_available));
  const totalPayable = Number(event.ticket_price) * tickets;

  const formattedDate = new Date(event.event_date).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="ec-glass-panel animate-modal-in w-full max-w-[420px] rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--accent)' }}
            >
              {event.event_code}
            </span>
            <h3 className="mt-1 text-lg font-bold tracking-tight">{event.name}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 transition-opacity hover:opacity-75"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inset Summary Box */}
        <div
          className="mt-5 space-y-2.5 rounded-xl p-4 text-xs"
          style={{
            backgroundColor: 'var(--glass-inset)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <span style={{ color: 'var(--text-secondary)' }}>Venue</span>
            <span className="text-right font-medium">{event.venue}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span style={{ color: 'var(--text-secondary)' }}>Date &amp; Time</span>
            <span className="font-mono-tabular font-medium">{formattedDate}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span style={{ color: 'var(--text-secondary)' }}>Availability</span>
            <span className="font-mono-tabular font-medium" style={{ color: 'var(--emerald-text)' }}>
              {event.seats_available} seats left
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span style={{ color: 'var(--text-secondary)' }}>Per Ticket</span>
            <span className="font-mono-tabular font-semibold">
              ₹{Number(event.ticket_price).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Stepper */}
        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm font-medium">Tickets</span>
          <div
            className="flex items-center rounded-xl border p-1"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--glass-inset)',
            }}
          >
            <button
              type="button"
              disabled={tickets <= 1}
              onClick={() => setTickets((t) => Math.max(1, t - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-opacity disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tabular w-9 text-center text-sm font-bold">{tickets}</span>
            <button
              type="button"
              disabled={tickets >= maxTickets}
              onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg transition-opacity disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div
          className="mt-5 flex items-center justify-between border-t pt-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Total Payable
          </span>
          <span className="font-mono-tabular text-xl font-extrabold">
            ₹{totalPayable.toLocaleString('en-IN')}
          </span>
        </div>

        <button
          type="button"
          disabled={bookingLoading}
          onClick={() => onConfirm(event.id, tickets)}
          className="ec-btn-amber mt-5 w-full py-3 text-sm"
        >
          {bookingLoading ? 'Locking Seats...' : 'Confirm Booking'}
        </button>
      </div>
    </div>
  );
}