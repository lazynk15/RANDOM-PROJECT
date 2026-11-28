import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Thermometer, HardDrive, Network, Cpu, HeartPulse, ShieldAlert } from 'lucide-react';
import { useFleet } from '../context/FleetContext.jsx';
import { PageHeader, Panel, EmptyState } from '../components/ui/Panel.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { HealthMeter, StatusBadge } from '../components/ui/Badge.jsx';
import { healthBand, healthIssues } from '../domain/rules.js';

export default function DeviceHealth() {
  const { cameras, siteById } = useFleet();

  const bands = { Good: 0, Fair: 0, Poor: 0 };
  cameras.forEach((c) => { bands[healthBand(c.health).label] += 1; });
  const avg = Math.round(cameras.reduce((s, c) => s + c.health, 0) / cameras.length);

  const issueCounts = {
    temp: cameras.filter((c) => c.metrics.temperatureC > 50).length,
    storage: cameras.filter((c) => c.metrics.storageUsedPct > 85).length,
    loss: cameras.filter((c) => c.metrics.packetLossPct > 1).length,
    firmware: cameras.filter((c) => !c.firmwareCurrent).length,
  };

  const attention = useMemo(
    () => cameras.filter((c) => c.health < 80).sort((a, b) => a.health - b.health).slice(0, 20),
    [cameras]
  );

  const byMaker = useMemo(() => {
    const map = {};
    cameras.forEach((c) => {
      map[c.manufacturer] ??= { name: c.manufacturer, n: 0, health: 0, outdated: 0, offline: 0 };
      const m = map[c.manufacturer];
      m.n += 1; m.health += c.health; m.outdated += c.firmwareCurrent ? 0 : 1; m.offline += c.status === 'offline' ? 1 : 0;
    });
    return Object.values(map).sort((a, b) => b.n - a.n);
  }, [cameras]);

  return (
    <>
      <PageHeader title="Device Health" description="Telemetry-derived health scores. Scores are computed from temperature, storage, network, firmware and availability." />

      <div className="stats-grid">
        <StatCard label="Average health" value={avg} icon={HeartPulse} tone={healthBand(avg).tone} sublabel="Fleet mean, out of 100" />
        <StatCard label="Good (80–100)" value={bands.Good} tone="good" sublabel={`${Math.round((bands.Good / cameras.length) * 100)}% of fleet`} />
        <StatCard label="Fair (50–79)" value={bands.Fair} tone="warning" sublabel="Needs monitoring" />
        <StatCard label="Poor (<50)" value={bands.Poor} tone="critical" sublabel="Needs intervention" />
      </div>

      <div className="issue-grid">
        <IssueTile icon={Thermometer} label="High temperature" sub="> 50°C" n={issueCounts.temp} />
        <IssueTile icon={HardDrive} label="Edge storage near full" sub="> 85% used" n={issueCounts.storage} />
        <IssueTile icon={Network} label="Packet loss" sub="> 1%" n={issueCounts.loss} />
        <IssueTile icon={Cpu} label="Firmware out of date" sub="Below vendor latest" n={issueCounts.firmware} />
      </div>

      <div className="grid-2 grid-2--wide-left">
        <Panel title="Devices needing attention" subtitle="Lowest health first (top 20)" padded={false}>
          {attention.length === 0 ? <EmptyState icon={ShieldAlert} title="Every device is healthy" /> : (
            <div className="table-wrap">
              <table className="table table--hover">
                <thead><tr><th>Camera</th><th>Status</th><th>Health</th><th>Issues</th></tr></thead>
                <tbody>
                  {attention.map((c) => (
                    <tr key={c.id}>
                      <td><Link className="link mono" to={`/fleet?camera=${c.id}`}>{c.id}</Link>
                        <div className="muted small">{siteById[c.siteId].name}</div></td>
                      <td><StatusBadge status={c.status} /></td>
                      <td className="col-health"><HealthMeter score={c.health} /></td>
                      <td className="small">{healthIssues(c).join(' · ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Health by manufacturer" subtitle="Mixed-vendor estate overview" padded={false}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Manufacturer</th><th className="right">Devices</th><th>Avg health</th><th className="right">Outdated FW</th></tr></thead>
              <tbody>
                {byMaker.map((m) => (
                  <tr key={m.name}>
                    <td><Link className="link" to={`/fleet?manufacturer=${encodeURIComponent(m.name)}`}>{m.name}</Link></td>
                    <td className="right">{m.n}</td>
                    <td className="col-health"><HealthMeter score={Math.round(m.health / m.n)} /></td>
                    <td className="right">{m.outdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}

function IssueTile({ icon: Icon, label, sub, n }) {
  return (
    <div className="issue-tile">
      <Icon size={20} className={n ? 'tone-text--warning' : 'muted'} aria-hidden="true" />
      <div>
        <div className="issue-tile__n">{n}</div>
        <div className="small">{label}</div>
        <div className="muted small">{sub}</div>
      </div>
    </div>
  );
}
