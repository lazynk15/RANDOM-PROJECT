/**
 * DOMAIN RULES — the "business logic" of Sentinel, kept separate from the UI.
 *
 * If a rule changes (e.g. "tampering on a perimeter camera is now critical"),
 * you change it HERE and every page updates. Later, the same rules can move to
 * the backend unchanged because they are plain JavaScript functions.
 */

export const STATUS = {
  online: { label: 'Online', tone: 'good' },
  degraded: { label: 'Degraded', tone: 'warning' },
  offline: { label: 'Offline', tone: 'critical' },
};

export const ALERT_TYPES = {
  disconnected: { label: 'Camera disconnected', short: 'Disconnected' },
  tampering: { label: 'Possible tampering', short: 'Tampering' },
  downtime: { label: 'Unusual downtime', short: 'Downtime' },
};

// Ordered most → least severe. The order is used for sorting.
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const SEVERITY_META = {
  critical: { label: 'Critical', tone: 'critical' },
  high: { label: 'High', tone: 'serious' },
  medium: { label: 'Medium', tone: 'warning' },
  low: { label: 'Low', tone: 'neutral' },
};

export const ALERT_STATUSES = {
  open: { label: 'Open', tone: 'critical' },
  acknowledged: { label: 'Acknowledged', tone: 'warning' },
  resolved: { label: 'Resolved', tone: 'good' },
};

/**
 * Severity classification. Inputs: what happened + which camera.
 * "Critical zones" (perimeters, server rooms, entrances) escalate severity.
 */
export function classifySeverity(type, camera, { downtimeMs = 0 } = {}) {
  const critical = camera?.criticalZone;
  switch (type) {
    case 'disconnected':
      return critical ? 'critical' : 'high';
    case 'tampering':
      return critical ? 'critical' : 'high';
    case 'downtime': {
      const hours = downtimeMs / 3_600_000;
      if (hours >= 8 || (critical && hours >= 2)) return 'high';
      if (hours >= 2) return 'medium';
      return 'low';
    }
    default:
      return 'low';
  }
}

/**
 * Device health score 0–100, derived from telemetry. Each problem subtracts
 * points. Transparent and easy to tune — no magic.
 */
export function computeHealth(camera) {
  if (camera.status === 'offline') return Math.min(25, Math.round(camera.uptime30d / 4));
  let score = 100;
  const m = camera.metrics;
  if (m.temperatureC > 60) score -= 25; else if (m.temperatureC > 50) score -= 10;
  if (m.storageUsedPct > 95) score -= 20; else if (m.storageUsedPct > 85) score -= 8;
  if (m.packetLossPct > 3) score -= 25; else if (m.packetLossPct > 1) score -= 10;
  if (!camera.firmwareCurrent) score -= 8;
  if (camera.uptime30d < 97) score -= 12; else if (camera.uptime30d < 99.5) score -= 4;
  if (camera.status === 'degraded') score -= 15;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function healthBand(score) {
  if (score >= 80) return { label: 'Good', tone: 'good' };
  if (score >= 50) return { label: 'Fair', tone: 'warning' };
  return { label: 'Poor', tone: 'critical' };
}

/** List of human-readable issues for a camera — used by Device Health. */
export function healthIssues(camera) {
  const issues = [];
  const m = camera.metrics;
  if (camera.status === 'offline') issues.push('No heartbeat — device unreachable');
  if (m.temperatureC > 50) issues.push(`High temperature (${m.temperatureC}°C)`);
  if (m.storageUsedPct > 85) issues.push(`Edge storage ${m.storageUsedPct}% full`);
  if (m.packetLossPct > 1) issues.push(`Packet loss ${m.packetLossPct}%`);
  if (!camera.firmwareCurrent) issues.push('Firmware out of date');
  if (camera.uptime30d < 97) issues.push(`Low 30-day availability (${camera.uptime30d}%)`);
  return issues;
}
