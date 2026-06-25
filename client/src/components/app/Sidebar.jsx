import { NavLink } from 'react-router-dom';
import Logo from '../landing/Logo.jsx';
import { NAV_ITEMS } from './navItems.js';

// Left navigation. On desktop it's always visible; on mobile it slides in as a
// drawer controlled by `open` / `onClose` from AppLayout.
export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink-100 bg-white
          transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center border-b border-ink-100 px-5">
          <Logo />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900'}`
              }
            >
              <item.icon size={18} />
              <span className="flex-1">{item.label}</span>
              {!item.ready && (
                <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold text-ink-400">
                  Soon
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-ink-100 p-4 text-xs text-ink-400">
          MartOS v1.0 · MVP
        </div>
      </aside>
    </>
  );
}
