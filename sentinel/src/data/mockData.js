/**
 * SIMULATED DATA — NOT REAL DEVICES, NOT REAL VIDEO.
 *
 * This file invents a believable fleet of cameras, sites and alerts so the UI
 * can be built before any backend exists. Nothing here connects to a camera or
 * streams video. When the backend arrives, this file is replaced by API calls
 * that return the same *shape* of data — which is why the shape matters.
 *
 * Data shapes (think of these as the future API contract):
 *
 *   Site     { id, name, city, type, buildings: [{ id, name }] }
 *   Camera   { id, label, manufacturer, model, firmware, firmwareCurrent, ip,
 *              siteId, buildingId, zone, criticalZone, status, lastHeartbeat,
 *              installedAt, uptime30d, metrics: { temperatureC, storageUsedPct,
 *              packetLossPct, bitrateMbps }, lastDiagnostic }
 *   Alert    { id, type, severity, cameraId, message, status, createdAt,
 *              acknowledgedAt, resolvedAt, history: [{ at, text }] }
 */
import { createRng } from '../utils/random.js';
import { classifySeverity, ALERT_TYPES } from '../domain/rules.js';

const SEED = 20261128;

export const SITES = [
  {
    id: 'HQ', name: 'Central Campus HQ', city: 'Metro City', type: 'Corporate campus',
    buildings: [
      { id: 'HQ-A', name: 'Admin Block A' },
      { id: 'HQ-OPS', name: 'Operations Centre' },
      { id: 'HQ-DC', name: 'Data Hall 1' },
      { id: 'HQ-PK', name: 'Parking Structure' },
    ],
  },
  {
    id: 'NLD', name: 'North Logistics Depot', city: 'Harbour District', type: 'Logistics',
    buildings: [
      { id: 'NLD-W1', name: 'Warehouse 1' },
      { id: 'NLD-W2', name: 'Warehouse 2' },
      { id: 'NLD-GH', name: 'Gatehouse' },
    ],
  },
  {
    id: 'RCO', name: 'Riverside Civic Offices', city: 'Old Town', type: 'Government',
    buildings: [
      { id: 'RCO-MAIN', name: 'Main Building' },
      { id: 'RCO-ANX', name: 'Annex' },
    ],
  },
  {
    id: 'ETI', name: 'East Transit Interchange', city: 'Eastgate', type: 'Public transport',
    buildings: [
      { id: 'ETI-CON', name: 'Concourse' },
      { id: 'ETI-PLT', name: 'Platform Level' },
      { id: 'ETI-BUS', name: 'Bus Bays' },
    ],
  },
];

// Manufacturer-independent: a mixed estate is the normal case for our customers.
const MANUFACTURERS = [
  { name: 'Axis', models: ['P3265-LVE', 'Q6075-E', 'M3086-V'], latestFw: '11.9.60' },
  { name: 'Hanwha Vision', models: ['XNV-8080R', 'PNM-9085RQZ', 'XND-6080'], latestFw: '2.21.04' },
  { name: 'Bosch', models: ['FLEXIDOME 5100i', 'AUTODOME 7100i', 'DINION 3100i'], latestFw: '9.10.0' },
  { name: 'Avigilon', models: ['H5A-BO', 'H6SL-D', 'H5A-PTZ'], latestFw: '5.4.2' },
  { name: 'i-PRO', models: ['WV-S2136', 'WV-X1571', 'WV-S4576'], latestFw: '3.30' },
  { name: 'Vivotek', models: ['FD9389-EHV', 'IB9389-EH'], latestFw: '0310e' },
  { name: 'Mobotix', models: ['M73', 'Q71'], latestFw: 'V5.4.1' },
];

// Camera positions. `critical: true` marks zones where an outage matters more.
const ZONES = [
  { name: 'Main Entrance', critical: true },
  { name: 'Reception', critical: false },
  { name: 'Corridor 1F', critical: false },
  { name: 'Corridor 2F', critical: false },
  { name: 'Stairwell B', critical: false },
  { name: 'Emergency Exit', critical: true },
  { name: 'Loading Bay', critical: false },
  { name: 'Perimeter Fence N', critical: true },
  { name: 'Perimeter Fence S', critical: true },
  { name: 'Car Park L1', critical: false },
  { name: 'Server Room Door', critical: true },
  { name: 'Lift Lobby', critical: false },
  { name: 'Roof Access', critical: true },
  { name: 'Bike Store', critical: false },
];

const CAMERAS_PER_BUILDING = [6, 12]; // min, max

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Build the whole simulated world relative to `now`. */
export function generateFleet(now = Date.now()) {
  const rng = createRng(SEED);
  const cameras = [];
  const alerts = [];
  let alertSeq = 1000;

  const pushAlert = (type, camera, { createdAt, status = 'open', downtimeMs = 0, detail }) => {
    const severity = classifySeverity(type, camera, { downtimeMs });
    const history = [{ at: createdAt, text: 'Alert raised by Sentinel monitoring' }];
    let acknowledgedAt = null;
    let resolvedAt = null;
    if (status === 'acknowledged' || status === 'resolved') {
      acknowledgedAt = createdAt + rng.int(2, 25) * MIN;
      history.push({ at: acknowledgedAt, text: 'Acknowledged by operator (demo)' });
    }
    if (status === 'resolved') {
      resolvedAt = acknowledgedAt + rng.int(10, 180) * MIN;
      history.push({ at: resolvedAt, text: 'Resolved by operator (demo)' });
    }
    alerts.push({
      id: `ALR-${alertSeq++}`,
      type, severity, cameraId: camera.id,
      message: detail ?? `${ALERT_TYPES[type].label} — ${camera.label}`,
      status, createdAt, acknowledgedAt, resolvedAt, history,
    });
  };

  for (const site of SITES) {
    for (const building of site.buildings) {
      const count = rng.int(...CAMERAS_PER_BUILDING);
      for (let i = 1; i <= count; i++) {
        const maker = rng.pick(MANUFACTURERS);
        const zone = rng.pick(ZONES);
        const firmwareCurrent = rng.chance(0.78);
        const roll = rng.next();
        const status = roll < 0.07 ? 'offline' : roll < 0.13 ? 'degraded' : 'online';
        const offlineFor = status === 'offline' ? rng.int(4, 11 * 60) * MIN : 0;
        const id = `CAM-${building.id}-${String(i).padStart(3, '0')}`;

        const camera = {
          id,
          label: `${building.name} · ${zone.name}`,
          manufacturer: maker.name,
          model: rng.pick(maker.models),
          firmware: firmwareCurrent ? maker.latestFw : `${maker.latestFw} (outdated)`,
          firmwareCurrent,
          ip: `10.${SITES.indexOf(site) + 10}.${site.buildings.indexOf(building) + 1}.${20 + i}`,
          siteId: site.id,
          buildingId: building.id,
          zone: zone.name,
          criticalZone: zone.critical,
          status,
          lastHeartbeat: status === 'offline' ? now - offlineFor : now - rng.int(1, 28) * 1000,
          installedAt: now - rng.int(60, 1800) * DAY,
          uptime30d: Number((status === 'offline' ? rng.float(88, 98.5) : rng.float(97.2, 100)).toFixed(2)),
          metrics: {
            temperatureC: rng.int(28, status === 'degraded' ? 68 : 55),
            storageUsedPct: rng.int(30, status === 'degraded' ? 99 : 90),
            packetLossPct: Number((status === 'degraded' ? rng.float(1.2, 6) : rng.float(0, 0.9)).toFixed(1)),
            bitrateMbps: status === 'offline' ? 0 : Number(rng.float(2.5, 9).toFixed(1)),
          },
          lastDiagnostic: null,
        };
        cameras.push(camera);

        // --- Alerts that follow logically from the camera's state ---
        if (status === 'offline') {
          pushAlert('disconnected', camera, {
            createdAt: camera.lastHeartbeat + 90_000,
            status: rng.chance(0.35) ? 'acknowledged' : 'open',
            detail: `No heartbeat from ${camera.label} for over 90 seconds`,
          });
          if (offlineFor > 2 * HOUR) {
            pushAlert('downtime', camera, {
              createdAt: camera.lastHeartbeat + 2 * HOUR,
              downtimeMs: offlineFor,
              detail: `${camera.label} has been offline for an unusually long period`,
            });
          }
        } else if (rng.chance(0.035)) {
          pushAlert('tampering', camera, {
            createdAt: now - rng.int(3, 240) * MIN,
            status: rng.chance(0.4) ? 'acknowledged' : 'open',
            detail: `Device-reported tamper event (lens obstruction / view change) on ${camera.label}`,
          });
        }

        // Historical, already-resolved alerts give the incident log some depth.
        if (rng.chance(0.12)) {
          const type = rng.pick(['disconnected', 'tampering', 'downtime']);
          pushAlert(type, camera, {
            createdAt: now - rng.int(6, 72) * HOUR,
            status: 'resolved',
            downtimeMs: rng.int(1, 10) * HOUR,
          });
        }
      }
    }
  }

  alerts.sort((a, b) => b.createdAt - a.createdAt);
  return {
    sites: SITES,
    cameras,
    alerts,
    nextAlertSeq: alertSeq,
    // The platform itself "booted" 47 days ago — shown as platform uptime.
    platformStartedAt: now - 47 * DAY - 6 * HOUR,
  };
}
