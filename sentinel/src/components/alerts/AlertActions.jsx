import { Check, CheckCheck, RotateCcw } from 'lucide-react';
import { useFleet } from '../../context/FleetContext.jsx';
import { useToast } from '../ui/Toast.jsx';

/**
 * Acknowledge / Resolve / Re-open buttons for one alert. Reused on Overview,
 * Alerts and the camera drawer so the behaviour is identical everywhere.
 *   Acknowledge = "I've seen this and I'm on it".
 *   Resolve     = "The underlying problem is fixed".
 */
export function AlertActions({ alert, size = 'sm' }) {
  const { acknowledgeAlert, resolveAlert, reopenAlert, settings } = useFleet();
  const toast = useToast();
  const who = settings.operatorName || 'operator';
  const cls = `btn btn--${size}`;

  if (alert.status === 'resolved') {
    return (
      <div className="btn-row">
        <button className={`${cls} btn--ghost`} onClick={() => { reopenAlert(alert.id); toast(`${alert.id} re-opened`, 'info'); }}>
          <RotateCcw size={14} /> Re-open
        </button>
      </div>
    );
  }
  return (
    <div className="btn-row">
      <button
        className={`${cls} btn--ghost`}
        disabled={alert.status !== 'open'}
        onClick={() => { acknowledgeAlert(alert.id, `by ${who}`); toast(`${alert.id} acknowledged`); }}
        title={alert.status === 'open' ? 'Acknowledge' : 'Already acknowledged'}
      >
        <Check size={14} /> {alert.status === 'open' ? 'Acknowledge' : 'Acknowledged'}
      </button>
      <button className={`${cls} btn--primary`}
        onClick={() => { resolveAlert(alert.id, `by ${who}`); toast(`${alert.id} resolved`); }}>
        <CheckCheck size={14} /> Resolve
      </button>
    </div>
  );
}
