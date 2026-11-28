import { Download, Printer, FileText } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { PageHeader, Panel } from '../components/ui/Panel.jsx';
import { HealthMeter } from '../components/ui/Badge.jsx';
import { StatusBar, countByStatus } from '../components/ui/StatusBar.jsx';
import { toCsv, downloadFile } from '../utils/csv.js';
import { ALERT_TYPES, SEVERITIES, SEVERITY_META } from '../domain/rules.js';
import { formatDateTime, formatPct } from '../utils/format.js';

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

export default function Reports() {
  const { cameras, alerts, sites, siteById, buildingById } = useFleet();
  const toast = useToast();

  const siteRows = sites.map((s) => {
    const cams = cameras.filter((c) => c.siteId === s.id);
    const ids = new Set(cams.map((c) => c.id));
    return {
      site: s, cams, counts: countByStatus(cams),
      availability: cams.reduce((t, c) => t + c.uptime30d, 0) / (cams.length || 1),
      health: Math.round(cams.reduce((t, c) => t + c.health, 0) / (cams.length || 1)),
      alerts7d: alerts.filter((a) => ids.has(a.cameraId) && a.createdAt > Date.now() - 7 * 864e5).length,
    };
  });

  const resolved = alerts.filter((a) => a.resolvedAt);
  const mttrMin = resolved.length
    ? Math.round(resolved.reduce((t, a) => t + (a.resolvedAt - a.createdAt), 0) / resolved.length / 60000) : null;

  const exports = [
    {
      title: 'Camera inventory', desc: 'Every device with location, vendor, status and health metrics.',
      run: () => downloadFile(`sentinel-inventory-${stamp()}.csv`, toCsv(cameras, [
        { label: 'Camera ID', value: (c) => c.id }, { label: 'Manufacturer', value: (c) => c.manufacturer },
        { label: 'Model', value: (c) => c.model }, { label: 'Firmware', value: (c) => c.firmware },
        { label: 'Site', value: (c) => siteById[c.siteId].name }, { label: 'Building', value: (c) => buildingById[c.buildingId].name },
        { label: 'Zone', value: (c) => c.zone }, { label: 'IP', value: (c) => c.ip }, { label: 'Status', value: (c) => c.status },
        { label: 'Last heartbeat', value: (c) => new Date(c.lastHeartbeat).toISOString() },
        { label: 'Health score', value: (c) => c.health }, { label: '30d availability %', value: (c) => c.uptime30d },
      ])),
    },
    {
      title: 'Alert & incident log', desc: 'All alerts with severity, timestamps and resolution state.',
      run: () => downloadFile(`sentinel-alerts-${stamp()}.csv`, toCsv(alerts, [
        { label: 'Alert ID', value: (a) => a.id }, { label: 'Type', value: (a) => ALERT_TYPES[a.type].label },
        { label: 'Severity', value: (a) => a.severity }, { label: 'Camera', value: (a) => a.cameraId },
        { label: 'Message', value: (a) => a.message }, { label: 'Status', value: (a) => a.status },
        { label: 'Raised', value: (a) => new Date(a.createdAt).toISOString() },
        { label: 'Acknowledged', value: (a) => (a.acknowledgedAt ? new Date(a.acknowledgedAt).toISOString() : '') },
        { label: 'Resolved', value: (a) => (a.resolvedAt ? new Date(a.resolvedAt).toISOString() : '') },
      ])),
    },
    {
      title: 'Site availability summary', desc: 'Per-site device counts, availability and health.',
      run: () => downloadFile(`sentinel-sites-${stamp()}.csv`, toCsv(siteRows, [
        { label: 'Site', value: (r) => r.site.name }, { label: 'Devices', value: (r) => r.cams.length },
        { label: 'Online', value: (r) => r.counts.online }, { label: 'Degraded', value: (r) => r.counts.degraded },
        { label: 'Offline', value: (r) => r.counts.offline }, { label: '30d availability %', value: (r) => r.availability.toFixed(2) },
        { label: 'Avg health', value: (r) => r.health }, { label: 'Alerts (7d)', value: (r) => r.alerts7d },
      ])),
    },
  ];

  return (
    <>
      <PageHeader title="Reports" description={`Generated ${formatDateTime(Date.now())} · simulated dataset`}
        actions={<button className="btn btn--ghost" onClick={() => window.print()}><Printer size={15} /> Print summary</button>} />

      <div className="export-grid">
        {exports.map((e) => (
          <div key={e.title} className="export-card">
            <FileText size={20} className="muted" aria-hidden="true" />
            <div className="export-card__body">
              <div className="export-card__title">{e.title}</div>
              <div className="muted small">{e.desc}</div>
            </div>
            <button className="btn btn--primary btn--sm" onClick={() => { e.run(); toast(`${e.title} exported`); }}>
              <Download size={14} /> CSV
            </button>
          </div>
        ))}
      </div>

      <Panel title="Site availability" subtitle="30-day availability and current state" padded={false}>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Site</th><th className="right">Devices</th><th>Current status</th><th className="right">30d availability</th><th>Avg health</th><th className="right">Alerts (7d)</th></tr></thead>
            <tbody>
              {siteRows.map((r) => (
                <tr key={r.site.id}>
                  <td>{r.site.name}<div className="muted small">{r.site.type}</div></td>
                  <td className="right">{r.cams.length}</td>
                  <td className="col-bar"><StatusBar counts={r.counts} />
                    <div className="muted small">{r.counts.online} / {r.counts.degraded} / {r.counts.offline}</div></td>
                  <td className="right mono">{formatPct(r.availability, 2)}</td>
                  <td className="col-health"><HealthMeter score={r.health} /></td>
                  <td className="right">{r.alerts7d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid-2">
        <Panel title="Alert volume by type">
          <table className="table table--plain">
            <tbody>
              {Object.entries(ALERT_TYPES).map(([k, t]) => (
                <tr key={k}><td>{t.label}</td><td className="right mono">{alerts.filter((a) => a.type === k).length}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Response performance">
          <table className="table table--plain">
            <tbody>
              {SEVERITIES.map((s) => (
                <tr key={s}><td>{SEVERITY_META[s].label} alerts</td><td className="right mono">{alerts.filter((a) => a.severity === s).length}</td></tr>
              ))}
              <tr><td>Mean time to resolve</td><td className="right mono">{mttrMin != null ? `${mttrMin} min` : '—'}</td></tr>
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
