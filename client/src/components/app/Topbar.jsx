import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, LogOut, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';

// Top bar: mobile menu toggle, page title, shop/plan badge, user menu.
export default function Topbar({ title, onMenu }) {
  const { user, tenant, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef(null);

  // Close the user menu on outside click.
  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function handleLogout() {
    await logout();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  }

  const initials = (user?.name || '?').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-ink-100 bg-white/90 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button className="text-ink-600 lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu />
        </button>
        <h1 className="text-lg font-bold text-ink-900">{title}</h1>
      </div>

      <div className="flex items-center gap-4">
        <span className="hidden rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold capitalize text-accent-700 sm:inline">
          {tenant?.plan} · {tenant?.subscriptionStatus}
        </span>

        <div className="relative" ref={ref}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-ink-50"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold leading-tight text-ink-900">{user?.name}</span>
              <span className="block text-xs leading-tight text-ink-500">{tenant?.name}</span>
            </span>
            <ChevronDown size={16} className="text-ink-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-ink-100 bg-white py-1 shadow-lift">
              <div className="border-b border-ink-100 px-4 py-2">
                <div className="text-sm font-semibold text-ink-900">{user?.name}</div>
                <div className="truncate text-xs text-ink-500">{user?.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
