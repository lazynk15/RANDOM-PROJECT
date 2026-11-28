import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, Pause, Radio } from 'lucide-react';
import { NAV_ITEMS } from './navigation.js';
import { useFleet } from '../../context/FleetContext.jsx';
import { useNow } from '../../hooks/useNow.js';

export function Topbar({ onMenu }) {
  const { pathname } = useLocation();
  const { alerts, settings, updateSettings } = useFleet();
  const now = useNow(1000);
  const page = NAV_ITEMS.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));
  const openCritical = alerts.filter((a) => a.status === 'open' && a.severity === 'critical').length;
  const open = alerts.filter((a) => a.status === 'open').length;

  return (
    <header className="topbar">
      <button className="icon-btn topbar__menu" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
      <div className="topbar__title">{page?.label ?? 'Sentinel'}</div>

      <div className="topbar__right">
        <button
          className={`sim-pill ${settings.simulationEnabled ? 'is-live' : ''}`}
          onClick={() => updateSettings({ simulationEnabled: !settings.simulationEnabled })}
          title={settings.simulationEnabled ? 'Pause the simulation' : 'Resume the simulation'}
        >
          {settings.simulationEnabled ? <Radio size={14} /> : <Pause size={14} />}
          <span>{settings.simulationEnabled ? 'Simulation live' : 'Simulation paused'}</span>
        </button>
        <time className="clock" dateTime={new Date(now).toISOString()}>
          {new Date(now).toLocaleTimeString(undefined, { hour12: false })}
        </time>
        <Link to="/alerts?status=open" className="icon-btn bell" aria-label={`${open} open alerts`}>
          <Bell size={18} />
          {open > 0 && <span className={`bell__dot ${openCritical ? 'is-critical' : ''}`}>{open}</span>}
        </Link>
      </div>
    </header>
  );
}
