import { CheckCircle2, AlertTriangle, AlertOctagon, XCircle, Circle } from 'lucide-react';
import { STATUS, SEVERITY_META, ALERT_STATUSES, ALERT_TYPES, healthBand } from '../../domain/rules.js';

// Accessibility rule: colour never carries meaning alone — every badge has an icon + text.
const TONE_ICON = {
  good: CheckCircle2,
  warning: AlertTriangle,
  serious: AlertOctagon,
  critical: XCircle,
  neutral: Circle,
};

export function Badge({ tone = 'neutral', children, icon = true, title }) {
  const Icon = TONE_ICON[tone] ?? Circle;
  return (
    <span className={`badge badge--${tone}`} title={title}>
      {icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  );
}

export const StatusBadge = ({ status }) => <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>;
export const SeverityBadge = ({ severity }) => (
  <Badge tone={SEVERITY_META[severity].tone}>{SEVERITY_META[severity].label}</Badge>
);
export const AlertStatusBadge = ({ status }) => (
  <Badge tone={ALERT_STATUSES[status].tone} icon={false}>{ALERT_STATUSES[status].label}</Badge>
);
export const AlertTypeTag = ({ type }) => <span className="tag">{ALERT_TYPES[type].label}</span>;

export function HealthMeter({ score, showLabel = true }) {
  const band = healthBand(score);
  return (
    <div className="health" title={`Health score ${score}/100 — ${band.label}`}>
      <div className="health__track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}
        aria-label="Device health">
        <div className={`health__fill tone-bg--${band.tone}`} style={{ width: `${Math.max(score, 3)}%` }} />
      </div>
      {showLabel && <span className="health__value">{score}<span className="muted"> · {band.label}</span></span>}
    </div>
  );
}
