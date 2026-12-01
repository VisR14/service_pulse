import { useEffect, useState } from 'react';

const number = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const pct = (value) => `${(value * 100).toFixed(2)}%`;
const shortDate = (value, year = false) => new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) });
const health = (rate) => rate >= .01 ? ['Critical', 'health-critical'] : rate >= .007 ? ['Watch', 'health-watch'] : ['Healthy', 'health-healthy'];

function Brand() {
  return <a className="brand" href="#" aria-label="Service Pulse home"><span className="brand-mark"><i /><i /><i /></span><span>northstar<span className="brand-dot">.</span></span></a>;
}

function Sidebar() {
  return <aside className="sidebar">
    <Brand />
    <div className="workspace-label">WORKSPACE</div>
    <button className="workspace"><span className="workspace-icon">N</span><span className="workspace-name">Northstar Cloud<small>Production</small></span><span className="chevron">⌄</span></button>
    <nav aria-label="Primary navigation">
      <div className="nav-label">MONITOR</div>
      <a className="nav-item" href="#"><span className="nav-icon">▦</span>Overview</a>
      <a className="nav-item active" href="#"><span className="nav-icon pulse-icon">⌁</span>Service health<span className="nav-pip" /></a>
      <a className="nav-item" href="#"><span className="nav-icon">◷</span>Incidents<span className="nav-count">2</span></a>
      <div className="nav-label nav-label-spaced">MANAGE</div>
      <a className="nav-item" href="#"><span className="nav-icon">◫</span>Services</a>
      <a className="nav-item" href="#"><span className="nav-icon">⚙</span>Settings</a>
    </nav>
    <div className="sidebar-bottom"><div className="help-card"><span className="help-orb">✦</span><strong>Need a hand?</strong><p>Visit our docs for tips on keeping things running smoothly.</p><a href="https://example.com" aria-label="Read documentation">Read the docs <span>↗</span></a></div><div className="profile"><div className="avatar">AM</div><div><strong>Alex Morgan</strong><small>Operations lead</small></div><span className="profile-dots">···</span></div></div>
  </aside>;
}

function TrendChart({ days }) {
  const width = 700; const top = 12; const bottom = 192;
  const coords = days.map((day, index) => [days.length === 1 ? width / 2 : index * width / (days.length - 1), bottom - (day.error_rate / .02) * (bottom - top)]);
  const path = coords.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const indices = [...new Set([0, Math.round((days.length - 1) / 3), Math.round(2 * (days.length - 1) / 3), days.length - 1])];
  return <><div className="chart-wrap"><div className="chart-ylabels"><span>2.0%</span><span>1.5%</span><span>1.0%</span><span>0.5%</span><span>0%</span></div><svg role="img" aria-label="Daily error rate trend" viewBox="0 0 700 210" preserveAspectRatio="none"><g className="grid-lines"><line x1="0" y1="12" x2="700" y2="12"/><line x1="0" y1="57" x2="700" y2="57"/><line x1="0" y1="102" x2="700" y2="102"/><line x1="0" y1="147" x2="700" y2="147"/><line x1="0" y1="192" x2="700" y2="192"/></g><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6887e7" stopOpacity=".18"/><stop offset="100%" stopColor="#6887e7" stopOpacity="0"/></linearGradient></defs><path className="chart-area" d={coords.length ? `${path} L${coords.at(-1)[0]},${bottom} L${coords[0][0]},${bottom} Z` : ''}/><path className="chart-line" d={path}/>{coords.map(([x, y], index) => <circle className="chart-point" key={days[index].date} cx={x} cy={y} r="3"><title>{shortDate(days[index].date)} · {pct(days[index].error_rate)}</title></circle>)}</svg><div className="chart-xlabels">{indices.map((index) => <span key={days[index].date}>{shortDate(days[index].date)}</span>)}</div></div><div className="chart-foot"><span><i className="foot-dot blue-dot"/>Daily weighted error rate</span><span>Hover a point for detail</span></div></>;
}

function Insight({ services, days }) {
  if (!services.length || !days.length) return <><div className="insight-title">No signal in this view</div><p className="insight-copy">Try widening the date range or clearing your search.</p></>;
  const worst = [...services].sort((a, b) => b.error_rate - a.error_rate)[0];
  const half = Math.max(1, Math.floor(days.length / 2));
  const rate = (subset) => subset.reduce((sum, day) => sum + day.errors, 0) / Math.max(1, subset.reduce((sum, day) => sum + day.requests, 0));
  const first = rate(days.slice(0, half)); const latter = rate(days.slice(half));
  const worsening = latter > first * 1.1 && latter - first > .0005;
  const trend = worsening ? <>Overall error rate rose from <strong>{pct(first)}</strong> to <strong>{pct(latter)}</strong> in the later part of this window.</> : <>Overall error rate is broadly steady at <strong>{pct(latter)}</strong> in the later part of this window.</>;
  return <><div className="insight-kicker">{worsening ? 'RELIABILITY TREND' : 'HIGHEST ERROR RATE'}</div><div className="insight-title">{worsening ? 'Errors are trending up' : `${worst.service} needs a closer look`}</div><p className="insight-copy">{worsening ? trend : <><strong>{worst.service}</strong> has the highest error rate at <strong>{pct(worst.error_rate)}</strong> across this period. {trend}</>}</p></>;
}

export default function App() {
  const [service, setService] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('error_rate');

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ service });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (search.trim()) params.set('q', search.trim());
    fetch(`/api/usage?${params}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error(`API returned ${response.status}`); return response.json(); })
      .then((data) => { setPayload(data); setError(''); if (!from && data.range.min) setFrom(data.range.min); if (!to && data.range.max) setTo(data.range.max); })
      .catch((reason) => { if (reason.name !== 'AbortError') setError(`Couldn’t load usage data. ${reason.message}`); });
    return () => controller.abort();
  }, [service, from, to, search]);

  const exportCsv = () => {
    if (!payload) return;
    const columns = ['service', 'region', 'days', 'requests', 'errors', 'error_rate', 'p95_ms', 'spend_usd'];
    const csv = [columns.join(','), ...payload.services.map((row) => columns.map((key) => JSON.stringify(row[key] ?? '')).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'service-breakdown.csv'; link.click(); URL.revokeObjectURL(url);
  };
  const reset = () => { setService('all'); setFrom(payload?.range.min || ''); setTo(payload?.range.max || ''); setSearch(''); };

  const summary = payload?.summary;
  const services = payload ? [...payload.services].sort((a, b) => sort === 'service' ? a.service.localeCompare(b.service) : b[sort] - a[sort]) : [];
  const errorHealth = summary ? health(summary.error_rate) : ['Calculating', ''];
  const selectedStart = from || payload?.range.min; const selectedEnd = to || payload?.range.max;

  return <div className="app-shell"><Sidebar/><main className="main-content">
    <header className="topbar"><div className="breadcrumbs"><span>Monitor</span><span className="crumb-slash">/</span><strong>Service health</strong></div><div className="top-actions"><span className="live-status"><i/>All systems operational</span><span className="top-divider"/><button className="icon-button" aria-label="Notifications">♧<b/></button><div className="top-avatar">AM</div></div></header>
    <div className="page-wrap">
      <section className="page-heading"><div><div className="eyebrow"><span/> OPERATIONS OVERVIEW</div><h1>Service health</h1><p className="subtitle">A clear view of what’s happening across your services.</p></div><div className="updated"><span className="refresh-icon">↻</span><span>Data through <strong>{payload?.range.max ? shortDate(payload.range.max, true) : '—'}</strong></span></div></section>
      <section className="filter-bar" aria-label="Dashboard filters"><div className="filter-title"><span className="filter-glyph">☷</span><strong>View</strong></div><label className="filter-field"><span>Service</span><select value={service} onChange={(event) => setService(event.target.value)}><option value="all">All services</option>{payload?.service_options.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><label className="filter-field"><span>From</span><input type="date" min={payload?.range.min} max={payload?.range.max} value={from} onChange={(event) => setFrom(event.target.value)}/></label><label className="filter-field"><span>To</span><input type="date" min={payload?.range.min} max={payload?.range.max} value={to} onChange={(event) => setTo(event.target.value)}/></label><label className="search-field"><span className="search-glyph">⌕</span><input type="search" placeholder="Search service or region…" value={search} onChange={(event) => setSearch(event.target.value)}/></label><button className="reset-button" onClick={reset}>Reset</button></section>
      <section className="section-head"><div><h2>At a glance</h2><p>Key signals for the selected period</p></div><span className="period-label"><span className="calendar-icon">▦</span>{selectedStart && selectedEnd ? `${shortDate(selectedStart)} — ${shortDate(selectedEnd)}` : 'Select dates'}<span className="period-caret">⌄</span></span></section>
      <section className="metric-grid" aria-label="Key metrics"><article className="metric-card"><div className="metric-top"><span className="metric-name">Total requests</span><span className="metric-icon blue">↗</span></div><div className="metric-value">{summary ? number.format(summary.requests) : '—'}</div><div className="metric-foot"><span className="foot-dot blue-dot"/>{summary ? `${number.format(summary.rows)} service-days in view` : 'Across all services'}</div><div className="metric-spark spark-blue"><svg viewBox="0 0 120 32" preserveAspectRatio="none"><path d="M0 25 C13 22 15 10 27 14 S42 29 55 20 67 9 77 15 91 22 101 10 112 8 120 5"/></svg></div></article>
        <article className="metric-card"><div className="metric-top"><span className="metric-name">Error rate</span><span className="metric-icon coral">!</span></div><div className="metric-value">{summary ? pct(summary.error_rate) : '—'}</div><div className="metric-foot"><span className={`status-pill ${errorHealth[0] === 'Critical' ? 'bad' : errorHealth[0] === 'Watch' ? 'warn' : ''}`}>{errorHealth[0]}</span>{summary ? `${number.format(summary.errors)} failed requests` : 'of total requests'}</div><div className="metric-spark spark-coral"><svg viewBox="0 0 120 32" preserveAspectRatio="none"><path d="M0 9 C12 16 20 12 29 19 S45 13 57 18 68 27 78 18 93 20 103 9 114 13 120 5"/></svg></div></article>
        <article className="metric-card"><div className="metric-top"><span className="metric-name">Infrastructure spend</span><span className="metric-icon green">$</span></div><div className="metric-value">{summary ? money.format(summary.spend_usd) : '—'}</div><div className="metric-foot"><span className="foot-dot green-dot"/>Reported service costs</div><div className="metric-spark spark-green"><svg viewBox="0 0 120 32" preserveAspectRatio="none"><path d="M0 25 C10 20 18 22 28 15 S43 24 53 16 66 8 77 13 92 19 102 11 112 14 120 5"/></svg></div></article></section>
      <section className="content-grid"><article className="panel trend-panel"><div className="panel-heading"><div><h2>Reliability trend</h2><p>Daily error rate across the selected services</p></div><div className="chart-legend"><span/>Error rate</div></div>{payload ? <TrendChart days={payload.daily}/> : <div className="empty-state">Loading trend…</div>}</article>
        <article className="panel insight-panel"><div className="panel-heading"><div><h2>Worth a look</h2><p>Signals surfaced from this period</p></div><span className="insight-spark">✦</span></div><div className="insight-content">{error ? <p className="error-banner">{error}</p> : payload ? <Insight services={payload.services} days={payload.daily}/> : <div className="loading-line"/>}</div><div className="insight-bottom"><span className="insight-badge">AUTO INSIGHT</span><span>{payload ? `${payload.daily.length} DAYS REVIEWED` : '—'}</span></div></article></section>
      <section className="panel services-panel"><div className="panel-heading services-heading"><div><h2>Service breakdown</h2><p>Health and usage by service <span className="result-count">({payload?.services.length || 0})</span></p></div><button className="export-button" onClick={exportCsv}><span>⇩</span> Export CSV</button></div><div className="table-scroll"><table><thead><tr><th><button className="sort-button" onClick={() => setSort('service')}>Service ↕</button></th><th>Region</th><th><button className="sort-button" onClick={() => setSort('requests')}>Requests ↕</button></th><th><button className="sort-button" onClick={() => setSort('error_rate')}>Error rate ↕</button></th><th>P95 latency</th><th><button className="sort-button" onClick={() => setSort('spend_usd')}>Spend ↕</button></th><th>Health</th><th/></tr></thead><tbody>{error ? <tr><td colSpan="8" className="error-banner">{error}</td></tr> : !payload ? <tr><td colSpan="8" className="empty-state">Loading usage data…</td></tr> : !services.length ? <tr><td colSpan="8" className="empty-state">No usage matches these filters.</td></tr> : services.map((item) => { const [label, cls] = health(item.error_rate); return <tr key={item.service}><td className="service-name"><div className="service-cell"><span className="service-bullet">{item.service.slice(0, 1).toUpperCase()}</span>{item.service}</div></td><td className="region">{item.region}</td><td>{number.format(item.requests)}</td><td className="error-cell">{pct(item.error_rate)}</td><td className="latency-cell">{item.p95_ms == null ? '—' : `${Math.round(item.p95_ms)} ms`}</td><td>{money.format(item.spend_usd)}</td><td><span className={`health-pill ${cls}`}><i/>{label}</span></td><td><button className="row-menu" aria-label={`More about ${item.service}`}>···</button></td></tr>; })}</tbody></table></div><div className="table-footer"><span>{payload ? `Showing ${payload.services.length} services · ${number.format(payload.summary.rows)} service-days` : '—'}</span><div className="pagination"><button disabled aria-label="Previous page">‹</button><span>1</span><button disabled aria-label="Next page">›</button></div></div></section>
      <footer className="data-note"><span className="note-icon">i</span><span><strong>Data quality notes</strong> &nbsp; Exact duplicate on Oct 12 removed · service name capitalization normalized · missing latency values excluded · negative cost excluded from spend.</span></footer>
      <div className="page-footer"><span>Northstar Cloud <span>·</span> Operations</span><span>Built for the first ten minutes of your day <i>✦</i></span></div>
    </div>
  </main></div>;
}
