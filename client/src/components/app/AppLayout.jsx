import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { NAV_ITEMS } from './navItems.js';

// The authenticated app frame: sidebar + topbar + routed content (<Outlet/>).
export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Derive the page title from the current route.
  const current = NAV_ITEMS.find((i) => location.pathname.startsWith(i.to));
  const title = current?.label || 'MartOS';

  return (
    <div className="min-h-screen bg-ink-50/50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Content shifts right of the fixed sidebar on desktop. */}
      <div className="lg:pl-64">
        <Topbar title={title} onMenu={() => setSidebarOpen(true)} />
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
