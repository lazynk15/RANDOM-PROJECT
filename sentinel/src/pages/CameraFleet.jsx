import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CameraOff, X } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { useNow } from '../hooks/useNow.js';
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel.jsx';
import { StatusBadge, HealthMeter } from '../components/ui/Badge.jsx';
import { FilterBar, SearchInput, Select } from '../components/ui/FilterBar.jsx';
import { SortHeader, sortRows } from '../components/ui/SortHeader.jsx';
import { CameraDrawer } from '../components/fleet/CameraDrawer.jsx';
import { timeAgo } from '../utils/format.js';

/**
 * Filters live in the URL (?status=offline&site=HQ). That means:
 *  - links from other pages can open the fleet pre-filtered,
 *  - the browser Back button works,
 *  - a filtered view can be bookmarked or shared.
 */
export default function CameraFleet() {
  const { cameras, sites, siteById, buildingById, cameraById, settings } = useFleet();
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState({ field: 'id', dir: 'asc' });
  const now = useNow(1000);

  const q = params.get('q') ?? '';
  const status = params.get('status') ?? 'all';
  const site = params.get('site') ?? 'all';
  const building = params.get('building') ?? 'all';
  const manufacturer = params.get('manufacturer') ?? 'all';
  const selected = cameraById[params.get('camera')] ?? null;

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key); else next.set(key, value);
    if (key === 'site') next.delete('building'); // building list depends on site
    setParams(next, { replace: key === 'q' });
  };

  const manufacturers = useMemo(() => [...new Set(cameras.map((c) => c.manufacturer))].sort(), [cameras]);
  const buildingOptions = site === 'all' ? sites.flatMap((s) => s.buildings) : siteById[site]?.buildings ?? [];

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = cameras.filter((c) =>
      (status === 'all' || c.status === status || (status === 'online' && c.status === 'degraded')) &&
      (site === 'all' || c.siteId === site) &&
      (building === 'all' || c.buildingId === building) &&
      (manufacturer === 'all' || c.manufacturer === manufacturer) &&
      (!needle || [c.id, c.label, c.model, c.ip, c.manufacturer].some((f) => f.toLowerCase().includes(needle)))
    );
    return sortRows(filtered, sort, {
      location: (c) => c.label,
      status: (c) => ({ offline: 0, degraded: 1, online: 2 }[c.status]),
      lastHeartbeat: (c) => c.lastHeartbeat,
    });
  }, [cameras, q, status, site, building, manufacturer, sort]);

  const onSort = (field) =>
    setSort((s) => ({ field, dir: s.field === field && s.dir === 'asc' ? 'desc' : 'asc' }));
  const hasFilters = q || status !== 'all' || site !== 'all' || building !== 'all' || manufacturer !== 'all';

  return (
    <>
      <PageHeader title="Camera Fleet"
        description={`${rows.length} of ${cameras.length} devices shown. Select a row for device details.`} />

      <Panel padded={false}>
        <FilterBar>
          <SearchInput value={q} onChange={(v) => setParam('q', v)} placeholder="Search ID, location, model, IP…" />
          <Select label="Status" value={status} onChange={(v) => setParam('status', v)} options={[
            { value: 'all', label: 'All' }, { value: 'online', label: 'Online (incl. degraded)' },
            { value: 'degraded', label: 'Degraded' }, { value: 'offline', label: 'Offline' }]} />
          <Select label="Site" value={site} onChange={(v) => setParam('site', v)}
            options={[{ value: 'all', label: 'All sites' }, ...sites.map((s) => ({ value: s.id, label: s.name }))]} />
          <Select label="Building" value={building} onChange={(v) => setParam('building', v)}
            options={[{ value: 'all', label: 'All buildings' }, ...buildingOptions.map((b) => ({ value: b.id, label: b.name }))]} />
          <Select label="Manufacturer" value={manufacturer} onChange={(v) => setParam('manufacturer', v)}
            options={[{ value: 'all', label: 'All' }, ...manufacturers.map((m) => ({ value: m, label: m }))]} />
          {hasFilters && (
            <button className="btn btn--ghost btn--sm" onClick={() => setParams({})}><X size={14} /> Clear filters</button>
          )}
        </FilterBar>

        {rows.length === 0 ? (
          <EmptyState icon={CameraOff} title="No cameras match these filters">Try clearing a filter.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className={`table table--hover ${settings.compactTables ? 'table--compact' : ''}`}>
              <thead>
                <tr>
                  <SortHeader label="Camera ID" field="id" sort={sort} onSort={onSort} />
                  <SortHeader label="Manufacturer" field="manufacturer" sort={sort} onSort={onSort} />
                  <SortHeader label="Location" field="location" sort={sort} onSort={onSort} />
                  <SortHeader label="Connection" field="status" sort={sort} onSort={onSort} />
                  <SortHeader label="Last heartbeat" field="lastHeartbeat" sort={sort} onSort={onSort} />
                  <SortHeader label="Device health" field="health" sort={sort} onSort={onSort} />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} onClick={() => setParam('camera', c.id)} tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setParam('camera', c.id)}
                    className={selected?.id === c.id ? 'is-selected' : ''}>
                    <td className="mono nowrap">{c.id}</td>
                    <td>{c.manufacturer}<div className="muted small">{c.model}</div></td>
                    <td>{c.zone}<div className="muted small">{siteById[c.siteId].name} · {buildingById[c.buildingId].name}</div></td>
                    <td><StatusBadge status={c.status} /></td>
                    <td className="nowrap">
                      <span className={now - c.lastHeartbeat > settings.heartbeatTimeoutSec * 1000 ? 'tone-text--critical' : ''}>
                        {timeAgo(c.lastHeartbeat, now)}
                      </span>
                    </td>
                    <td className="col-health"><HealthMeter score={c.health} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <CameraDrawer camera={selected} onClose={() => setParam('camera', null)} />
    </>
  );
}
