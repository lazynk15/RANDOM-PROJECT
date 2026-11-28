import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

/** Clickable <th> that toggles sort direction. */
export function SortHeader({ label, field, sort, onSort, className }) {
  const active = sort.field === field;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={className} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className="th-btn" onClick={() => onSort(field)}>
        {label} <Icon size={13} className={active ? '' : 'muted'} aria-hidden="true" />
      </button>
    </th>
  );
}

/** Helper hook-free sorting: returns a new sorted array. */
export function sortRows(rows, { field, dir }, getters = {}) {
  const get = getters[field] ?? ((r) => r[field]);
  const mult = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mult;
    return String(va).localeCompare(String(vb), undefined, { numeric: true }) * mult;
  });
}
