import {
  LayoutDashboard, Camera, Building2, Siren, HeartPulse, FileBarChart, Settings,
} from 'lucide-react';

/**
 * Single source of truth for navigation. Add a page = add one line here
 * (plus a <Route> in App.jsx). The sidebar and top bar both read this list.
 */
export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/fleet', label: 'Camera Fleet', icon: Camera },
  { to: '/locations', label: 'Locations', icon: Building2 },
  { to: '/alerts', label: 'Alerts & Incidents', icon: Siren, badge: 'openAlerts' },
  { to: '/health', label: 'Device Health', icon: HeartPulse },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/settings', label: 'Settings', icon: Settings },
];
