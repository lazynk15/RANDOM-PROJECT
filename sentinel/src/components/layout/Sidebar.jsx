import { NavLink } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { NAV_ITEMS } from './navigation.js';
import { useFleet } from '../../context/FleetContext.jsx';

export function Sidebar({ open, onClose }) {
  const { alerts } = useFleet();
  const counts = { openAlerts: alerts.filter((a) => a.status === 'open').length };

  return (
    <>
      {/* On phones the sidebar slides in over the page; this backdrop closes it. */}
      <div className={`sidebar-backdrop ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <nav className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Main navigation">
        <div className="brand">
          <ShieldCheck size={24} className="brand__icon" aria-hidden="true" />
          <div>
            <div className="brand__name">SENTINEL</div>
            <div className="brand__sub">Infrastructure Command</div>
          </div>
          <button className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>

        <ul className="nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
            <li key={to}>
              {/* NavLink knows whether it matches the current URL and adds "active" for us. */}
              <NavLink to={to} end={end} onClick={onClose}
                className={({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`}>
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
                {badge && counts[badge] > 0 && (
                  <span className="nav__badge" aria-label={`${counts[badge]} open`}>{counts[badge]}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="sidebar__footer">
          <div className="sim-note">
            <strong>Prototype</strong>
            <span>All devices, alerts and metrics are simulated. No video is captured or displayed.</span>
          </div>
          <div className="muted small">v0.1 · Command Dashboard</div>
        </div>
      </nav>
    </>
  );
}
