import { Fragment, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BellOff, Check, ChevronDown, ChevronRight, X } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { useNow } from '../hooks/useNow.js';
import { useToast } from '../components/ui/Toast.jsx';
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel.jsx';
import { SeverityBadge, AlertStatusBadge, AlertTypeTag } from '../components/ui/Badge.jsx';
import { FilterBar, SearchInput, Select } from '../components/ui/FilterBar.jsx';
import { AlertActions } from '../components/alerts/AlertActions.jsx';
import { ConfirmDialog } from '../components/ui/Drawer.jsx';
import { ALERT_TYPES, SEVERITIES, SEVERITY_META, ALERT_STATUSES } from '../domain/rules.js';
import { timeAgo, formatDateTime } from '../utils/format.js';

export default function Alerts() {
  const { alerts, cameraById, siteById, settings, acknowledgeAlert } = useFleet();
  const toast = useToast();
  const now = useNow(1000);
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  // Default view hides resolved alerts unless the user chose otherwise in Settings.
  const status = params.get('status') ?? (settings.showResolvedByDefault ? 'all' : 'active');
  const severity = params.get('severity') ?? 'all';
  const type = params.get('type') ?? 'all';
  const camera = params.get('camera') ?? '';
  const q = params.get('q') ?? '';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || (value === 'all' && key !== 'status')) next.delete(key); else next.set(key, value);
    setParams(next, { replace: key === 'q' });
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return alerts
      .filter((a) =>
        (status === 'all' || (status === 'active' ? a.status !== 'resolved' : a.status === status)) &&
        (severity === 'all' || a.severity === severity) &&
        (type === 'all' || a.type === type) &&
        (!camera || a.cameraId === camera) &&
        (!needle || [a.id, a.cameraId, a.message, cameraById[a.cameraId]?.label ?? ''].some((f) => f.toLowerCase().includes(needle)))
      )
      // Sort: unresolved first, then by severity, then newest first.
      .sort((a, b) =>
        (a.status === 'resolved') - (b.status === 'resolved') ||
        SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
        b.createdAt - a.createdAt
      );
  }, [alerts, status, severity, type, camera, q, cameraById]);

  const openInView = rows.filter((a) => a.status === 'open');
  const counts = Object.fromEntries(Object.keys(ALERT_STATUSES).map((s) => [s, alerts.filter((a) => a.status === s).length]));

  const bulkAcknowledge = () => {
    openInView.forEach((a) => acknowledgeAlert(a.id, `bulk, by ${settings.operatorName || 'operator'}`));
    toast(`${openInView.length} alerts acknowledged`);
    setConfirmBulk(false);
  };

  return (
    <>
      <PageHeader title="Alerts & Incidents"
        description={`${counts.open} open · ${counts.acknowledged} acknowledged · ${counts.resolved} resolved`}
        actions={
          <button className="btn btn--ghost" disabled={!openInView.length} onClick={() => setConfirmBulk(true)}>
            <Check size={15} /> Acknowledge {openInView.length || ''} open in view
          </button>
        } />

      <div className="tabs" role="tablist" aria-label="Alert status">
        {[['active', 'Active'], ['open', 'Open'], ['acknowledged', 'Acknowledged'], ['resolved', 'Resolved'], ['all', 'All']].map(([v, l]) => (
          <button key={v} role="tab" aria-selected={status === v} className={`tab ${status === v ? 'is-active' : ''}`}
            onClick={() => setParam('status', v)}>{l}</button>
        ))}
      </div>

      <Panel padded={false}>
        <FilterBar>
          <SearchInput value={q} onChange={(v) => setParam('q', v)} placeholder="Search alert ID, camera, message…" />
          <Select label="Severity" value={severity} onChange={(v) => setParam('severity', v)}
            options={[{ value: 'all', label: 'All' }, ...SEVERITIES.map((s) => ({ value: s, label: SEVERITY_META[s].label }))]} />
          <Select label="Type" value={type} onChange={(v) => setParam('type', v)}
            options={[{ value: 'all', label: 'All types' }, ...Object.entries(ALERT_TYPES).map(([v, t]) => ({ value: v, label: t.label }))]} />
          {camera && (
            <button className="chip" onClick={() => setParam('camera', null)}>Camera {camera} <X size={13} /></button>
          )}
        </FilterBar>

        {rows.length === 0 ? (
          <EmptyState icon={BellOff} title="No alerts match this view">All clear for the current filters.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className={`table ${settings.compactTables ? 'table--compact' : ''}`}>
              <thead>
                <tr><th aria-label="Expand" /><th>Severity</th><th>Alert</th><th>Camera / location</th><th>Raised</th><th>Status</th><th className="right">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const cam = cameraById[a.cameraId];
                  const isOpen = expanded === a.id;
                  return (
                    <Fragment key={a.id}>
                      <tr className={a.status === 'resolved' ? 'is-dim' : ''}>
                        <td>
                          <button className="icon-btn icon-btn--sm" aria-expanded={isOpen}
                            aria-label={isOpen ? 'Hide timeline' : 'Show timeline'}
                            onClick={() => setExpanded(isOpen ? null : a.id)}>
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>
                        <td><SeverityBadge severity={a.severity} /></td>
                        <td>
                          <AlertTypeTag type={a.type} />
                          <div className="small alert-msg">{a.message}</div>
                          <div className="muted small mono">{a.id}</div>
                        </td>
                        <td>
                          <Link className="link mono" to={`/fleet?camera=${a.cameraId}`}>{a.cameraId}</Link>
                          <div className="muted small">{cam ? siteById[cam.siteId].name : ''}</div>
                        </td>
                        <td className="nowrap" title={formatDateTime(a.createdAt)}>{timeAgo(a.createdAt, now)}</td>
                        <td><AlertStatusBadge status={a.status} /></td>
                        <td className="right"><AlertActions alert={a} /></td>
                      </tr>
                      {isOpen && (
                        <tr className="timeline-row">
                          <td />
                          <td colSpan={6}>
                            <ol className="timeline">
                              {a.history.map((h, i) => (
                                <li key={i}><span className="mono small muted">{formatDateTime(h.at)}</span> {h.text}</li>
                              ))}
                            </ol>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="legend-note muted small">
        <strong>Severity classification:</strong> disconnections and tamper events in critical zones (entrances, perimeters,
        server rooms, exits, roof access) are <em>Critical</em>, elsewhere <em>High</em>. Unusual downtime is graded by duration.
        Tamper events are reported by the device itself; Sentinel does not analyse video.
      </div>

      <ConfirmDialog open={confirmBulk} title="Acknowledge alerts?"
        message={`This will acknowledge ${openInView.length} open alert(s) in the current view.`}
        confirmLabel="Acknowledge all" onConfirm={bulkAcknowledge} onCancel={() => setConfirmBulk(false)} />
    </>
  );
}
