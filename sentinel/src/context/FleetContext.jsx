/**
 * FleetContext makes fleet data + actions available to ANY component without
 * passing props through every level ("prop drilling").
 *
 * Usage inside a component:
 *    const { cameras, alerts, acknowledgeAlert } = useFleet();
 *
 * Later, swap the simulation for real API calls here — pages won't need to change.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { fleetReducer, initFleetState } from './fleetReducer.js';
import { computeHealth } from '../domain/rules.js';
import { usePersistentState } from '../hooks/usePersistentState.js';

export const DEFAULT_SETTINGS = {
  simulationEnabled: true,
  tickSeconds: 5,
  heartbeatTimeoutSec: 90,
  compactTables: false,
  showResolvedByDefault: false,
  operatorName: 'Duty Operator',
};

const FleetContext = createContext(null);

export function FleetProvider({ children }) {
  const [state, dispatch] = useReducer(fleetReducer, undefined, initFleetState);
  const [settings, setSettings] = usePersistentState('sentinel.settings', DEFAULT_SETTINGS);

  // The simulation "heartbeat": every N seconds, send a TICK with fresh random rolls.
  useEffect(() => {
    if (!settings.simulationEnabled) return undefined;
    const id = setInterval(() => {
      dispatch({ type: 'TICK', now: Date.now(), rolls: Array.from({ length: 7 }, Math.random) });
    }, settings.tickSeconds * 1000);
    return () => clearInterval(id);
  }, [settings.simulationEnabled, settings.tickSeconds]);

  // Derived data: computed from state, never stored separately (avoids drift/bugs).
  const cameras = useMemo(
    () => state.cameras.map((c) => ({ ...c, health: computeHealth(c) })),
    [state.cameras]
  );
  const cameraById = useMemo(() => Object.fromEntries(cameras.map((c) => [c.id, c])), [cameras]);
  const siteById = useMemo(() => Object.fromEntries(state.sites.map((s) => [s.id, s])), [state.sites]);
  const buildingById = useMemo(
    () => Object.fromEntries(state.sites.flatMap((s) => s.buildings.map((b) => [b.id, { ...b, siteId: s.id }]))),
    [state.sites]
  );

  const acknowledgeAlert = useCallback(
    (id, note) => dispatch({ type: 'ACKNOWLEDGE_ALERT', id, note, now: Date.now() }), []);
  const resolveAlert = useCallback(
    (id, note) => dispatch({ type: 'RESOLVE_ALERT', id, note, now: Date.now() }), []);
  const reopenAlert = useCallback((id) => dispatch({ type: 'REOPEN_ALERT', id, now: Date.now() }), []);
  const resetData = useCallback(() => dispatch({ type: 'RESET' }), []);

  /** Simulated connectivity check. Returns a Promise like a real network call would. */
  const runDiagnostics = useCallback(
    (camera) =>
      new Promise((resolve) => {
        setTimeout(() => {
          const reachable = camera.status !== 'offline';
          const result = reachable
            ? { ok: true, latencyMs: Math.round(8 + Math.random() * 40), summary: 'Device reachable. Heartbeat and stream metadata OK.' }
            : { ok: false, latencyMs: null, summary: 'Timed out after 3 attempts. Check PoE switch port and network path.' };
          dispatch({ type: 'RECORD_DIAGNOSTIC', cameraId: camera.id, result, now: Date.now() });
          resolve(result);
        }, 1200);
      }),
    []
  );

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), [setSettings]);
  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), [setSettings]);

  const value = useMemo(
    () => ({
      ...state, cameras, cameraById, siteById, buildingById, settings,
      acknowledgeAlert, resolveAlert, reopenAlert, runDiagnostics, resetData, updateSettings, resetSettings,
    }),
    [state, cameras, cameraById, siteById, buildingById, settings, acknowledgeAlert, resolveAlert,
      reopenAlert, runDiagnostics, resetData, updateSettings, resetSettings]
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet() {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error('useFleet must be used inside <FleetProvider>');
  return ctx;
}
