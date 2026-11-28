import { Link } from 'react-router-dom';
import { Camera, Wifi, WifiOff, Timer, Siren, ArrowRight } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { useNow } from '../hooks/useNow.js';
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { SeverityBadge, AlertStatusBadge, AlertTypeTag } from '../components/ui/Badge.jsx';
import { StatusBar, StatusLegend, countByStatus } from '../components/ui/StatusBar.jsx';
import { AlertActions } from '../components/alerts/AlertActions.jsx';
import { SEVERITIES, SEVERITY_META } from '../domain/rules.js';
import { timeAgo, formatDuration, formatPct } from '../utils/format.js';

export default function Overview() {
  const { cameras, alerts, sites, cameraById, platformStartedAt } = useFleet();
  const now = useNow(1000);

  const counts = countByStatus(cameras);
  const online = counts.online + counts.degraded; // degraded cameras are still reachable
  const activeAlerts = alerts.filter((a) => a.status !== 'resolved');
  const openCount = alerts.filter((a) => a.status === 'open').length;
  const availability = cameras.reduce((s, c) => s + c.uptime30d, 0) / cameras.length;
  const recent = alerts.slice(0, 7);

  return (
    <>
      <PageHeader title="Command Overview"
        description="Fleet-wide status across all sites. Click any tile to drill down." />

      <div className="stats-grid">
        <StatCard label="Total cameras" value={cameras.length} icon={Camera}
          sublabel={`${sites.length} sites · ${sites.reduce((s, x) => s + x.buildings.length, 0)} buildings`} to="/fleet" />
        <StatCard label="Online cameras" value={online} icon={Wifi} tone="good"
          sublabel={`${counts.degraded} degraded · ${formatPct((online / cameras.length) * 100)} reachable`} to="/fleet?status=online" />
        <StatCard label="Offline cameras" value={counts.offline} icon={WifiOff} tone={counts.offline ? 'critical' : 'good'}
          sublabel="No heartbeat received" to="/fleet?status=offline" />
        <StatCard label="System uptime" value={formatPct(availability, 2)} icon={Timer}
          sublabel={`30-day fleet availability · platform up ${formatDuration(now - platformStartedAt)}`} />
        <StatCard label="Active alerts" value={activeAlerts.length} icon={Siren} tone={openCount ? 'serious' : 'good'}
          sublabel={`${openCount} awaiting acknowledgement`} to="/alerts" />
      </div>

      <div className="grid-2">
        <Panel title="Fleet status by site" subtitle="Reachability of devices per site"
          actions={<Link to="/locations" className="link small">Locations <ArrowRight size={13} /></Link>}>
          <StatusLegend />
          <ul className="site-bars">
            {sites.map((site) => {
              const siteCams = cameras.filter((c) => c.siteId === site.id);
              const sc = countByStatus(siteCams);
              return (
                <li key={site.id}>
                  <Link to={`/fleet?site=${site.id}`} className="site-bars__row">
                    <div className="site-bars__label">
                      <span>{site.name}</span>
                      <span className="muted small">
                        {sc.online} online · {sc.degraded} degraded · {sc.offline} offline
                      </span>
                    </div>
                    <StatusBar counts={sc} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Active alerts by severity" subtitle="Open and acknowledged">
          <ul className="sev-list">
            {SEVERITIES.map((sev) => {
              const n = activeAlerts.filter((a) => a.severity === sev).length;
              return (
                <li key={sev}>
                  <Link to={`/alerts?severity=${sev}`} className="sev-list__row">
                    <SeverityBadge severity={sev} />
                    <span className="sev-list__count">{n}</span>
                    <span className="muted small">{SEVERITY_META[sev].label.toLowerCase()} alert{n === 1 ? '' : 's'}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent incidents" subtitle="Latest alerts raised across the estate"
        actions={<Link to="/alerts?status=all" className="link small">All incidents <ArrowRight size={13} /></Link>} padded={false}>
        {recent.length === 0 ? <EmptyState icon={Siren} title="No incidents" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Severity</th><th>Type</th><th>Camera</th><th>Raised</th><th>Status</th><th className="right">Actions</th></tr>
              </thead>
              <tbody>
                {recent.map((a) => (
                  <tr key={a.id}>
                    <td><SeverityBadge severity={a.severity} /></td>
                    <td><AlertTypeTag type={a.type} /></td>
                    <td>
                      <Link className="link mono" to={`/fleet?camera=${a.cameraId}`}>{a.cameraId}</Link>
                      <div className="muted small">{cameraById[a.cameraId]?.label}</div>
                    </td>
                    <td className="nowrap">{timeAgo(a.createdAt, now)}</td>
                    <td><AlertStatusBadge status={a.status} /></td>
                    <td className="right"><AlertActions alert={a} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
