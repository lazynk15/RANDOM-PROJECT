import { Link } from 'react-router-dom';
import { MapPin, Building2, ArrowRight } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { PageHeader, Panel } from '../components/ui/Panel.jsx';
import { HealthMeter, Badge } from '../components/ui/Badge.jsx';
import { StatusBar, StatusLegend, countByStatus } from '../components/ui/StatusBar.jsx';

/** Groups cameras Site → Building and summarises each group. */
function summarise(cameras, alerts) {
  const ids = new Set(cameras.map((c) => c.id));
  return {
    total: cameras.length,
    counts: countByStatus(cameras),
    avgHealth: cameras.length ? Math.round(cameras.reduce((s, c) => s + c.health, 0) / cameras.length) : 0,
    activeAlerts: alerts.filter((a) => a.status !== 'resolved' && ids.has(a.cameraId)).length,
  };
}

export default function Locations() {
  const { sites, cameras, alerts } = useFleet();

  return (
    <>
      <PageHeader title="Locations" description="Cameras organised by site and building. Select a building to see its devices." />
      <StatusLegend />

      <div className="sites">
        {sites.map((site) => {
          const siteCams = cameras.filter((c) => c.siteId === site.id);
          const s = summarise(siteCams, alerts);
          return (
            <Panel key={site.id} padded={false}
              title={<span className="site-title"><MapPin size={16} /> {site.name}</span>}
              subtitle={`${site.type} · ${site.city} · ${site.buildings.length} buildings`}
              actions={<Link to={`/fleet?site=${site.id}`} className="btn btn--ghost btn--sm">View {s.total} cameras <ArrowRight size={14} /></Link>}>
              <div className="site-summary">
                <div><span className="kpi">{s.total}</span><span className="muted small">devices</span></div>
                <div><span className="kpi">{s.counts.online + s.counts.degraded}</span><span className="muted small">online</span></div>
                <div><span className={`kpi ${s.counts.offline ? 'tone-text--critical' : ''}`}>{s.counts.offline}</span><span className="muted small">offline</span></div>
                <div><span className="kpi">{s.activeAlerts}</span><span className="muted small">active alerts</span></div>
                <div className="site-summary__health"><span className="muted small">Average health</span><HealthMeter score={s.avgHealth} /></div>
              </div>
              <div className="table-wrap">
                <table className="table table--hover">
                  <thead>
                    <tr><th>Building</th><th className="right">Devices</th><th>Status</th><th className="right">Offline</th><th className="right">Alerts</th><th>Avg health</th><th /></tr>
                  </thead>
                  <tbody>
                    {site.buildings.map((b) => {
                      const bs = summarise(siteCams.filter((c) => c.buildingId === b.id), alerts);
                      return (
                        <tr key={b.id}>
                          <td><span className="cell-icon"><Building2 size={15} className="muted" /> {b.name}</span></td>
                          <td className="right">{bs.total}</td>
                          <td className="col-bar"><StatusBar counts={bs.counts} /></td>
                          <td className="right">{bs.counts.offline ? <Badge tone="critical">{bs.counts.offline}</Badge> : <span className="muted">0</span>}</td>
                          <td className="right">{bs.activeAlerts ? <Link className="link" to={`/alerts?q=${b.id}`}>{bs.activeAlerts}</Link> : <span className="muted">0</span>}</td>
                          <td className="col-health"><HealthMeter score={bs.avgHealth} /></td>
                          <td className="right"><Link className="link small nowrap" to={`/fleet?site=${site.id}&building=${b.id}`}>Devices →</Link></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
