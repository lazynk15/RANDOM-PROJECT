import { useState } from 'react';
import { RotateCcw, Database } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { PageHeader, Panel } from '../components/ui/Panel.jsx';
import { ConfirmDialog } from '../components/ui/Drawer.jsx';

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="setting">
      <div>
        <div className="setting__label">{label}</div>
        {description && <div className="muted small">{description}</div>}
      </div>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="switch__track" aria-hidden="true" />
      </span>
    </label>
  );
}

export default function Settings() {
  const { settings, updateSettings, resetSettings, resetData } = useFleet();
  const toast = useToast();
  const [confirm, setConfirm] = useState(null); // 'data' | 'settings' | null

  return (
    <>
      <PageHeader title="Settings" description="Preferences are saved in this browser only." />

      <div className="grid-2">
        <Panel title="Simulation">
          <Toggle label="Run live simulation" checked={settings.simulationEnabled}
            description="Periodically refreshes heartbeats and generates simulated disconnects, recoveries and tamper events."
            onChange={(v) => updateSettings({ simulationEnabled: v })} />
          <label className="setting">
            <div>
              <div className="setting__label">Simulation interval</div>
              <div className="muted small">How often a simulated heartbeat cycle runs.</div>
            </div>
            <select value={settings.tickSeconds} onChange={(e) => updateSettings({ tickSeconds: Number(e.target.value) })}>
              {[2, 5, 10, 30].map((s) => <option key={s} value={s}>Every {s}s</option>)}
            </select>
          </label>
          <label className="setting">
            <div>
              <div className="setting__label">Heartbeat timeout</div>
              <div className="muted small">Heartbeats older than this are highlighted in the fleet table.</div>
            </div>
            <select value={settings.heartbeatTimeoutSec} onChange={(e) => updateSettings({ heartbeatTimeoutSec: Number(e.target.value) })}>
              {[30, 60, 90, 180, 300].map((s) => <option key={s} value={s}>{s} seconds</option>)}
            </select>
          </label>
        </Panel>

        <Panel title="Display & operator">
          <label className="setting">
            <div>
              <div className="setting__label">Operator name</div>
              <div className="muted small">Recorded on alert acknowledgements and resolutions.</div>
            </div>
            <input className="input" value={settings.operatorName} maxLength={40}
              onChange={(e) => updateSettings({ operatorName: e.target.value })} />
          </label>
          <Toggle label="Compact tables" checked={settings.compactTables}
            description="Tighter row spacing for large screens." onChange={(v) => updateSettings({ compactTables: v })} />
          <Toggle label="Show resolved alerts by default" checked={settings.showResolvedByDefault}
            description="Alerts page opens on “All” instead of “Active”." onChange={(v) => updateSettings({ showResolvedByDefault: v })} />
        </Panel>
      </div>

      <Panel title="Data">
        <div className="btn-row">
          <button className="btn btn--ghost" onClick={() => setConfirm('settings')}><RotateCcw size={15} /> Restore default settings</button>
          <button className="btn btn--danger" onClick={() => setConfirm('data')}><Database size={15} /> Regenerate simulated fleet</button>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>
          Ethics & scope: Sentinel monitors the health of camera infrastructure. It does not display video, perform facial
          recognition, or track individuals.
        </p>
      </Panel>

      <ConfirmDialog open={confirm === 'data'} danger title="Regenerate simulated fleet?"
        message="All alert acknowledgements and resolutions made in this session will be discarded."
        confirmLabel="Regenerate" onCancel={() => setConfirm(null)}
        onConfirm={() => { resetData(); setConfirm(null); toast('Simulated fleet regenerated'); }} />
      <ConfirmDialog open={confirm === 'settings'} title="Restore default settings?"
        message="Your preferences will return to their defaults." confirmLabel="Restore"
        onCancel={() => setConfirm(null)}
        onConfirm={() => { resetSettings(); setConfirm(null); toast('Settings restored'); }} />
    </>
  );
}
