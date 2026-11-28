/**
 * Horizontal stacked bar showing online / degraded / offline proportions.
 * Each segment has a hover tooltip (title) and the counts are also written as
 * text next to the bar, so nothing depends on colour alone.
 */
const SEGMENTS = [
  { key: 'online', label: 'Online', tone: 'good' },
  { key: 'degraded', label: 'Degraded', tone: 'warning' },
  { key: 'offline', label: 'Offline', tone: 'critical' },
];

export function StatusBar({ counts }) {
  const total = SEGMENTS.reduce((s, x) => s + (counts[x.key] || 0), 0) || 1;
  return (
    <div className="statusbar" role="img"
      aria-label={SEGMENTS.map((s) => `${counts[s.key] || 0} ${s.label}`).join(', ')}>
      {SEGMENTS.map((s) =>
        counts[s.key] ? (
          <div key={s.key} className={`statusbar__seg tone-bg--${s.tone}`}
            style={{ flexGrow: counts[s.key] / total }}
            title={`${s.label}: ${counts[s.key]} (${((counts[s.key] / total) * 100).toFixed(0)}%)`} />
        ) : null
      )}
    </div>
  );
}

export function StatusLegend() {
  return (
    <div className="legend">
      {SEGMENTS.map((s) => (
        <span key={s.key} className="legend__item">
          <span className={`legend__swatch tone-bg--${s.tone}`} />{s.label}
        </span>
      ))}
    </div>
  );
}

export function countByStatus(cameras) {
  const c = { online: 0, degraded: 0, offline: 0 };
  cameras.forEach((cam) => { c[cam.status] += 1; });
  return c;
}
