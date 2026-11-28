import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

/**
 * The page "frame": sidebar + top bar stay put, and <Outlet /> is where
 * React Router renders whichever page matches the URL.
 */
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <div className="sim-banner" role="note">
          SIMULATED ENVIRONMENT — device data is generated for demonstration. No camera connections or video feeds.
        </div>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
