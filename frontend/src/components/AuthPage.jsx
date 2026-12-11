import { useState } from 'react';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { generateQrMatrix } from '../utils/qr';

const USER_DEMO_POOL = [
  { name: 'Anup Ojha', email: 'anup@eventcraft.in', password: 'User@123' },
  { name: 'Arjun Mehta', email: 'arjun.demo@eventcraft.in', password: 'User@123' },
  { name: 'Kavya Nair', email: 'kavya.demo@eventcraft.in', password: 'User@123' },
  { name: 'Rohan Kulkarni', email: 'rohan.demo@eventcraft.in', password: 'User@123' },
];

const ADMIN_DEMO_POOL = [
  { name: 'Sandbox Viewer', email: 'sandbox.viewer@eventcraft.in', password: 'Demo@123' },
  { name: 'Ops Preview', email: 'ops.preview@eventcraft.in', password: 'Demo@123' },
  { name: 'Guest Auditor', email: 'auditor.demo@eventcraft.in', password: 'Demo@123' },
];

const HERO_QR = generateQrMatrix('EC-BLR-042|VIP|GATE04|SECA');

export default function AuthPage({ onAuthSuccess, api, theme, toggleTheme }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [demoHint, setDemoHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const pickRandom = (pool, currentEmail) => {
    const filtered = pool.filter((item) => item.email !== currentEmail);
    const list = filtered.length > 0 ? filtered : pool;
    return list[Math.floor(Math.random() * list.length)];
  };

  const handleFillUserDemo = () => {
    const picked = pickRandom(USER_DEMO_POOL, email);
    setMode('login');
    setName(picked.name);
    setEmail(picked.email);
    setPassword(picked.password);
    setError('');
    setDemoHint('User demo credentials filled — click Sign In to continue.');
  };

  const handleFillAdminDemo = () => {
    const picked = pickRandom(ADMIN_DEMO_POOL, email);
    setMode('login');
    setName(picked.name);
    setEmail(picked.email);
    setPassword(picked.password);
    setError('');
    setDemoHint(
      'Sandbox demo filled (read-only Admin Studio). Use README Admin ID (admin@eventcraft.in) for full edit access.'
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await api.post('/auth/register', { name, email, password });
        onAuthSuccess(res.data.token, res.data.user);
        return;
      }

      try {
        const res = await api.post('/auth/login', { email, password });
        onAuthSuccess(res.data.token, res.data.user);
      } catch (loginErr) {
        const allDemos = [...USER_DEMO_POOL, ...ADMIN_DEMO_POOL];
        const matchedDemo = allDemos.find((d) => d.email === email.trim().toLowerCase());
        if (matchedDemo && loginErr.response?.status === 401) {
          const regRes = await api.post('/auth/register', {
            name: matchedDemo.name,
            email: matchedDemo.email,
            password: matchedDemo.password,
          });
          onAuthSuccess(regRes.data.token, regRes.data.user);
        } else {
          throw loginErr;
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ec-grid-canvas flex min-h-screen flex-col">
      <header
        className="flex h-16 items-center justify-between border-b px-5 sm:px-10"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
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
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 sm:flex">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            <span
              className="font-mono-tabular text-[11px] uppercase tracking-widest"
              style={{ color: 'var(--text-secondary)' }}
            >
              INDIA • ZERO-OVERBOOKING ENGINE
            </span>
          </div>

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
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1060px] flex-1 items-center px-5 py-10 sm:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="animate-fade-up flex flex-col items-start">
            <h1 className="max-w-md text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-[46px]">
              Every seat, locked to the millisecond.
            </h1>
            <p
              className="mt-4 max-w-md text-sm leading-relaxed sm:text-[15px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Deterministic seat holds, instant UPI settlement, and cryptographic passes for
              India&apos;s largest live tours.
            </p>

            <div
              className="ec-glass-panel mt-9 w-full max-w-[400px] -rotate-2 rounded-2xl p-5 transition-transform duration-300 hover:rotate-0"
              style={{ borderColor: 'var(--border-specular)' }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-tabular text-[11px] font-semibold tracking-wider"
                  style={{ color: 'var(--accent)' }}
                >
                  EC-BLR-042
                </span>
                <span
                  className="font-mono-tabular rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-specular)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  VIP PASS
                </span>
              </div>

              <h2 className="mt-2.5 text-lg font-bold tracking-tight">
                Prateek Kuhad — Silhouettes Tour
              </h2>
              <p
                className="font-mono-tabular mt-1 text-xs uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                BENGALURU • 18 JAN
              </p>

              <div className="ec-perforation my-4" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-md bg-white p-1">
                    <svg viewBox="0 0 33 33" className="h-9 w-9" shapeRendering="crispEdges">
                      {HERO_QR.map((row, r) =>
                        row.map((cell, c) =>
                          cell ? (
                            <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#08080a" />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>
                  <div className="font-mono-tabular text-[10px] leading-tight">
                    <div style={{ color: 'var(--text-secondary)' }}>GATE 04 • SEC A</div>
                    <div className="mt-0.5 font-semibold" style={{ color: 'var(--emerald-text)' }}>
                      VERIFIED ENTRY
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div
                    className="font-mono-tabular text-[9px] uppercase tracking-widest"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    ALL INCLUSIVE
                  </div>
                  <div className="font-mono-tabular text-lg font-bold">₹2,499</div>
                </div>
              </div>
            </div>
          </div>

          <div className="animate-fade-up flex justify-center lg:justify-start">
            <div className="ec-glass-panel w-full max-w-[430px] rounded-2xl p-6 sm:p-7">
              <div
                className="flex items-center gap-6 border-b pb-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setDemoHint('');
                  }}
                  className="relative -mb-[13px] pb-3 text-sm font-semibold transition-colors"
                  style={{
                    color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  Sign In
                  {mode === 'login' && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setDemoHint('');
                  }}
                  className="relative -mb-[13px] pb-3 text-sm font-semibold transition-colors"
                  style={{
                    color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  Create Account
                  {mode === 'register' && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </button>
              </div>

              {error && (
                <div
                  className="mt-4 rounded-lg px-3.5 py-2.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--rose-bg)', color: 'var(--rose-text)' }}
                >
                  {error}
                </div>
              )}

              {demoHint && !error && (
                <div
                  className="mt-4 rounded-lg px-3.5 py-2.5 text-xs font-medium"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  {demoHint}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {mode === 'register' && (
                  <div>
                    <label
                      className="mb-1.5 block text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Anup Ojha"
                      className="ec-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="anup@eventcraft.in"
                    className="ec-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="ec-input w-full px-3.5 py-2.5 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((prev) => !prev)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="ec-btn-amber mt-2 w-full py-2.5 text-sm"
                >
                  {loading
                    ? 'Authenticating...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              <div
                className="mt-6 grid grid-cols-2 gap-3 border-t pt-5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={handleFillUserDemo}
                  className="ec-input py-2.5 text-xs font-semibold transition-opacity hover:opacity-85"
                >
                  User Demo
                </button>
                <button
                  type="button"
                  onClick={handleFillAdminDemo}
                  className="ec-input py-2.5 text-xs font-semibold transition-opacity hover:opacity-85"
                >
                  Admin Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}