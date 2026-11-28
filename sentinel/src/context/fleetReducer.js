/**
 * The REDUCER: every change to fleet/alert state goes through this one function.
 *
 *   newState = fleetReducer(oldState, action)
 *
 * Benefits for a beginner (and for a team):
 *  - One place to look when asking "what can change the data?"
 *  - It is PURE: it never calls Math.random() or Date.now() itself. Random rolls
 *    and timestamps arrive inside the action. That makes it testable and safe
 *    under React StrictMode (which deliberately runs reducers twice in dev).
 *  - When a backend exists, actions map naturally onto API calls/WebSocket events.
 */
import { classifySeverity } from '../domain/rules.js';
import { generateFleet } from '../data/mockData.js';

export const initFleetState = () => generateFleet(Date.now());

function makeAlert(state, type, camera, now, message) {
  return {
    id: `ALR-${state.nextAlertSeq}`,
    type,
    severity: classifySeverity(type, camera),
    cameraId: camera.id,
    message,
    status: 'open',
    createdAt: now,
    acknowledgedAt: null,
    resolvedAt: null,
    history: [{ at: now, text: 'Alert raised by Sentinel monitoring (simulated event)' }],
  };
}

function updateAlert(state, id, patch, historyText, now) {
  return {
    ...state,
    alerts: state.alerts.map((a) =>
      a.id === id ? { ...a, ...patch, history: [...a.history, { at: now, text: historyText }] } : a
    ),
  };
}

/** One simulation step. `rolls` = random numbers in [0,1) supplied by the caller. */
function tick(state, { now, rolls }) {
  const [rDrop, rDropPick, rRecover, rRecoverPick, rTamper, rTamperPick] = rolls;
  let cameras = state.cameras.map((c) =>
    c.status === 'offline' ? c : { ...c, lastHeartbeat: now - Math.floor(rolls[6] * 4000) }
  );
  let next = { ...state, cameras };
  const newAlerts = [];
  const online = cameras.filter((c) => c.status !== 'offline');
  const offline = cameras.filter((c) => c.status === 'offline');

  // 1) A camera drops off (capped so the demo never spirals into chaos).
  if (rDrop < 0.1 && offline.length / cameras.length < 0.12 && online.length) {
    const victim = online[Math.floor(rDropPick * online.length)];
    cameras = cameras.map((c) =>
      c.id === victim.id ? { ...c, status: 'offline', metrics: { ...c.metrics, bitrateMbps: 0 } } : c
    );
    newAlerts.push(makeAlert(next, 'disconnected', victim, now,
      `No heartbeat from ${victim.label} for over 90 seconds`));
    next = { ...next, nextAlertSeq: next.nextAlertSeq + 1 };
  }

  // 2) An offline camera comes back. Its alert stays open — a human must resolve it.
  if (rRecover < 0.12 && offline.length) {
    const back = offline[Math.floor(rRecoverPick * offline.length)];
    cameras = cameras.map((c) =>
      c.id === back.id
        ? { ...c, status: 'online', lastHeartbeat: now, metrics: { ...c.metrics, bitrateMbps: 4.2 } }
        : c
    );
    next = {
      ...next,
      alerts: next.alerts.map((a) =>
        a.cameraId === back.id && a.type === 'disconnected' && a.status !== 'resolved'
          ? { ...a, history: [...a.history, { at: now, text: 'Device heartbeat restored — awaiting operator resolution' }] }
          : a
      ),
    };
  }

  // 3) Rare device-reported tamper event.
  if (rTamper < 0.02 && online.length) {
    const cam = online[Math.floor(rTamperPick * online.length)];
    newAlerts.push(makeAlert(next, 'tampering', cam, now,
      `Device-reported tamper event (lens obstruction / view change) on ${cam.label}`));
    next = { ...next, nextAlertSeq: next.nextAlertSeq + 1 };
  }

  return { ...next, cameras, alerts: [...newAlerts, ...next.alerts] };
}

export function fleetReducer(state, action) {
  switch (action.type) {
    case 'TICK':
      return tick(state, action);

    case 'ACKNOWLEDGE_ALERT': {
      const alert = state.alerts.find((a) => a.id === action.id);
      if (!alert || alert.status !== 'open') return state;
      return updateAlert(state, action.id, { status: 'acknowledged', acknowledgedAt: action.now },
        action.note ? `Acknowledged: ${action.note}` : 'Acknowledged by operator', action.now);
    }

    case 'RESOLVE_ALERT': {
      const alert = state.alerts.find((a) => a.id === action.id);
      if (!alert || alert.status === 'resolved') return state;
      return updateAlert(state, action.id, {
        status: 'resolved',
        resolvedAt: action.now,
        acknowledgedAt: alert.acknowledgedAt ?? action.now,
      }, action.note ? `Resolved: ${action.note}` : 'Resolved by operator', action.now);
    }

    case 'REOPEN_ALERT':
      return updateAlert(state, action.id, { status: 'open', resolvedAt: null, acknowledgedAt: null },
        'Re-opened by operator', action.now);

    case 'RECORD_DIAGNOSTIC':
      return {
        ...state,
        cameras: state.cameras.map((c) =>
          c.id === action.cameraId ? { ...c, lastDiagnostic: { at: action.now, ...action.result } } : c
        ),
      };

    case 'RESET':
      return initFleetState();

    default:
      return state;
  }
}
