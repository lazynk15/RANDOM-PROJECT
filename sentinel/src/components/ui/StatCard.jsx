import { Link } from 'react-router-dom';

/**
 * A headline number ("stat tile"). If `to` is given, the whole card is a link —
 * so clicking "Offline cameras" takes you to the fleet filtered to offline.
 */
export function StatCard({ label, value, sublabel, icon: Icon, tone = 'neutral', to }) {
  const content = (
    <>
      <div className="stat__top">
        <span className="stat__label">{label}</span>
        {Icon && <span className={`stat__icon tone-text--${tone}`}><Icon size={18} aria-hidden="true" /></span>}
      </div>
      <div className="stat__value">{value}</div>
      {sublabel && <div className="stat__sub">{sublabel}</div>}
    </>
  );
  return to ? (
    <Link to={to} className={`stat stat--link stat--${tone}`}>{content}</Link>
  ) : (
    <div className={`stat stat--${tone}`}>{content}</div>
  );
}
