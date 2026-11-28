import { Search } from 'lucide-react';

/** One row of filters above a table. Options: [{ value, label }]. */
export function FilterBar({ children }) {
  return <div className="filterbar">{children}</div>;
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search">
      <Search size={15} aria-hidden="true" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder} />
    </label>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <label className="select">
      <span className="select__label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
