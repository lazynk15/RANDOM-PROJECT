import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Loader2 } from 'lucide-react';
import { Drawer } from '../ui/Drawer.jsx';
import { StatusBadge, SeverityBadge, AlertStatusBadge, HealthMeter } from '../ui/Badge.jsx';
import { AlertActions } from '../alerts/AlertActions.jsx';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useNow } from '../../hooks/useNow.js';
import { timeAgo, formatDateTime } from '../../utils/format.js';
import { ALERT_TYPES, healthIssues } from '../../domain/rules.js';

/** Detail panel for one camera: metadata, telemetry, alerts, and a diagnostic check. */
export function CameraDrawer({ camera, onClose }) {
  const { alerts, siteById, buildingById, runDiagnostics } = useFleet();
  const toast = useToast();
  const now = useNow();
  const [running, setRunning] = useState(false);

  if (!camera) return null;
  const site = siteById[camera.siteId];
  const building = buildingById[camera.buildingId];
  const camAlerts = alerts.filter((a) => a.cameraId === camera.id);
  const issues = healthIssues(camera);

  const diagnose = async () => {
    setRunning(true);
    const result = await runDiagnostics(camera);
    setRunning(false);
    toast(result.ok ? `${camera.id}: reachable (${result.latencyMs} ms)` : `${camera.id}: unreachable`, result.ok ? 'good' : 'info');
  };

  return (
    <Drawer open title={camera.id} onClose={onClose}
      footer={
        <button className="btn btn--primary" onClick={diagnose} disabled={running}>
          {running ? <Loader2 size={15} className="spin" /> : <Activity size={15} />}
          {running ? 'Running connectivity check…' : 'Run connectivity check (simulated)'}
        </button>
      }>
      <div className="drawer-hero">
        <div>
          <div className="drawer-hero__label">{camera.label}</div>
          <div className="muted small">{site.name} · {building.name}</div>
        </div>
        <StatusBadge status={camera.status} />
      </div>

      <div className="no-feed" role="note">
        Live view is not part of Sentinel. This platform monitors device <em>infrastructure</em> health only.
      </div>

      <h3 className="section-title">Device</h3>
      <dl className="kv">
        <dt>Manufacturer</dt><dd>{camera.manufacturer}</dd>
        <dt>Model</dt><dd>{camera.model}</dd>
        <dt>Firmware</dt><dd>{camera.firmware}</dd>
        <dt>IP address</dt><dd className="mono">{camera.ip}</dd>
        <dt>Zone</dt><dd>{camera.zone}{camera.criticalZone && <span className="tag tag--warn">Critical zone</span>}</dd>
        <dt>Last heartbeat</dt><dd>{timeAgo(camera.lastHeartbeat, now)} <span className="muted small">({formatDateTime(camera.lastHeartbeat)})</span></dd>
        <dt>Installed</dt><dd>{new Date(camera.installedAt).toLocaleDateString()}</dd>
      </dl>

      <h3 className="section-title">Health</h3>
      <HealthMeter score={camera.health} />
      <dl className="kv kv--grid">
        <dt>Temperature</dt><dd>{camera.metrics.temperatureC}°C</dd>
        <dt>Edge storage</dt><dd>{camera.metrics.storageUsedPct}% used</dd>
        <dt>Packet loss</dt><dd>{camera.metrics.packetLossPct}%</dd>
        <dt>Stream bitrate</dt><dd>{camera.metrics.bitrateMbps} Mbps</dd>
        <dt>30-day availability</dt><dd>{camera.uptime30d}%</dd>
      </dl>
      {issues.length > 0 ? (
        <ul className="issues">{issues.map((i) => <li key={i}>{i}</li>)}</ul>
      ) : <p className="muted small">No issues detected.</p>}

      {camera.lastDiagnostic && (
        <div className={`diag ${camera.lastDiagnostic.ok ? 'diag--ok' : 'diag--fail'}`}>
          <strong>Last check {timeAgo(camera.lastDiagnostic.at, now)}:</strong> {camera.lastDiagnostic.summary}
          {camera.lastDiagnostic.latencyMs != null && ` Latency ${camera.lastDiagnostic.latencyMs} ms.`}
        </div>
      )}

      <h3 className="section-title">Alerts ({camAlerts.length})</h3>
      {camAlerts.length === 0 && <p className="muted small">No alerts for this device.</p>}
      <ul className="mini-alerts">
        {camAlerts.slice(0, 6).map((a) => (
          <li key={a.id}>
            <div className="mini-alerts__top">
              <SeverityBadge severity={a.severity} />
              <span>{ALERT_TYPES[a.type].label}</span>
              <AlertStatusBadge status={a.status} />
            </div>
            <div className="muted small">{a.id} · {timeAgo(a.createdAt, now)}</div>
            <AlertActions alert={a} />
          </li>
        ))}
      </ul>
      {camAlerts.length > 0 && <Link to={`/alerts?camera=${camera.id}&status=all`} className="link small">View all alerts for this camera →</Link>}
    </Drawer>
  );
}
