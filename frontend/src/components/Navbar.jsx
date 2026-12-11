import { LogOut, Moon, Sun } from 'lucide-react';

export default function Navbar({ user, activeTab, setActiveTab, theme, toggleTheme, onLogout }) {
  const tabs = [
    { id: 'explore', label: 'Explore' },
    { id: 'bookings', label: 'My Bookings' },
    { id: 'admin', label: 'Admin Studio' },
  ];

  const isReadmeAdmin = user?.role === 'admin';

  return (
    <header className="ec-glass-bar sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveTab('explore')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border"
            style={{
              borderColor: 'var(--border-specular)',
              backgroundColor: 'var(--glass-inset)',
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--accent)' }}
            />
          </span>
          <span className="text-base font-bold tracking-tight">EventCraft</span>
        </button>

        <nav className="hidden items-center gap-8 md:flex">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative py-5 text-sm font-medium transition-colors"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full transition-all"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--glass-inset)',
              color: 'var(--text-secondary)',
            }}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm font-medium">{user?.name}</span>
            <span
              className="font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: isReadmeAdmin ? 'var(--accent-soft)' : 'var(--glass-inset)',
                color: isReadmeAdmin ? 'var(--accent)' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {isReadmeAdmin ? 'ADMIN' : 'USER'}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:opacity-80"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--glass-inset)',
              color: 'var(--text-secondary)',
            }}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="flex items-center justify-around border-t px-2 md:hidden"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="relative py-2.5 text-xs font-semibold"
              style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }}
            >
              {tab.label}
              {active && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}