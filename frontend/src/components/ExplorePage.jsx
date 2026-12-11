import { useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';

function formatEventDate(iso) {
  const d = new Date(iso);
  const datePart = d
    .toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} • ${timePart} IST`;
}

export default function ExplorePage({ events, loading, onSearch, onReset, onSelectEvent }) {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');

  const handleApply = (e) => {
    e.preventDefault();
    onSearch({
      name,
      venue,
      category,
      min_price: minPrice,
      max_price: maxPrice,
      start_date: startDate ? new Date(startDate).toISOString() : '',
    });
  };

  const handleClear = () => {
    setName('');
    setVenue('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    onReset();
  };

  const hasFilters = Boolean(name || venue || category || minPrice || maxPrice || startDate);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Compact Command Filter Bar */}
      <form
        onSubmit={handleApply}
        className="ec-glass-panel animate-fade-up rounded-xl p-3"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-3">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Search events..."
              className="ec-input w-full py-2 pl-8 pr-3 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="City or venue"
              className="ec-input w-full px-3 py-2 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="ec-input font-mono-tabular w-full px-3 py-2 text-xs uppercase"
            >
              <option value="">ALL CATEGORIES</option>
              <option value="concert">CONCERT</option>
              <option value="conference">CONFERENCE</option>
              <option value="sports">SPORTS</option>
              <option value="theatre">THEATRE</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ₹"
              className="ec-input font-mono-tabular w-full px-2.5 py-2 text-xs"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹"
              className="ec-input font-mono-tabular w-full px-2.5 py-2 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="ec-input font-mono-tabular w-full px-2.5 py-2 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 lg:col-span-1">
            <button type="submit" className="ec-btn-amber w-full py-2 text-xs">
              Apply
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClear}
                title="Reset filters"
                className="ec-input flex h-8 w-8 shrink-0 items-center justify-center"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* 3-Column Event Ticket Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="ec-surface-card h-56 animate-pulse rounded-xl p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="ec-surface-card mt-8 rounded-xl p-12 text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            No upcoming events matched your filter criteria.
          </p>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev, idx) => {
            const soldOut = Number(ev.seats_available) <= 0;
            return (
              <article
                key={ev.id}
                style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
                className="ec-surface-card animate-fade-up flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-tabular rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor:
                          ev.category === 'concert' ? 'var(--accent-soft)' : 'var(--glass-inset)',
                        color:
                          ev.category === 'concert' ? 'var(--accent)' : 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {ev.category}
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {ev.event_code}
                    </span>
                  </div>

                  <h3 className="mt-3.5 line-clamp-1 text-[17px] font-bold tracking-tight">
                    {ev.name}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {ev.venue}
                  </p>
                  <p
                    className="font-mono-tabular mt-1.5 text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatEventDate(ev.event_date)}
                  </p>
                </div>

                <div>
                  <div className="ec-perforation my-4" />
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono-tabular text-base font-bold">
                        ₹{Number(ev.ticket_price).toLocaleString('en-IN')}
                      </div>
                      <div
                        className="font-mono-tabular mt-0.5 text-[11px] font-medium"
                        style={{
                          color: soldOut ? 'var(--rose-text)' : 'var(--emerald-text)',
                        }}
                      >
                        {soldOut ? 'Sold Out' : `${ev.seats_available} seats left`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => onSelectEvent(ev)}
                      className="ec-btn-amber px-4 py-2 text-xs"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}