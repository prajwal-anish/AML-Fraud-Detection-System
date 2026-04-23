import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { txnAPI } from '../api';
import {
  Search, ChevronLeft, ChevronRight,
  ArrowUpDown, Download, ExternalLink,
  TrendingUp, TrendingDown, Minus
} from 'lucide-react';

const RISK_CFG = {
  HIGH:   { cls: 'badge-red',   label: 'HIGH',   color: 'var(--red)' },
  MEDIUM: { cls: 'badge-amber', label: 'MED',    color: 'var(--amber)' },
  LOW:    { cls: 'badge-green', label: 'LOW',    color: 'var(--green)' },
};

/* Mini sparkline-style risk bar */
function RiskBar({ score }) {
  const col = score > 0.7 ? 'var(--red)' : score > 0.4 ? 'var(--amber)' : 'var(--green)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <div style={{ width: 60, height: 5, borderRadius: 999,
                     background: 'rgba(255,255,255,.06)', flexShrink: 0 }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score * 100}%` }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{ height: 5, borderRadius: 999, background: col }} />
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-3)',
                      fontFamily: 'JetBrains Mono, monospace', minWidth: 28 }}>
        {(score * 100).toFixed(0)}%
      </span>
    </div>
  );
}

/* Column header with sort indicator */
function SortHeader({ label, sortKey, current, dir, onSort }) {
  const active = current === sortKey;
  return (
    <th onClick={() => onSort(sortKey)} style={{ cursor: 'pointer', userSelect: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        {label}
        <ArrowUpDown size={10} style={{ color: active ? 'var(--cyan)' : 'var(--text-4)',
                                         opacity: active ? 1 : .45 }} />
      </div>
    </th>
  );
}

export default function Transactions() {
  const [rows, setRows]         = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [riskFilter, setRisk]   = useState(null);
  const [query, setQuery]       = useState('');
  const [loading, setLoading]   = useState(true);
  const [sortKey, setSortKey]   = useState('timestamp');
  const [sortDir, setSortDir]   = useState('desc');
  const [selected, setSelected] = useState(null);

  const LIMIT = 50;

  /* Fetch */
  const load = useCallback(() => {
    setLoading(true);
    txnAPI.list(page, LIMIT, riskFilter)
      .then(r => { setRows(r.data.data); setTotal(r.data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, riskFilter]);

  useEffect(() => { load(); }, [load]);

  /* Sort */
  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  /* Local filter + sort */
  const q = query.trim().toLowerCase();
  const visible = rows
    .filter(r => !q || r.id.toLowerCase().includes(q)
                    || r.from_account.toLowerCase().includes(q)
                    || r.to_account.toLowerCase().includes(q)
                    || (r.payment_format || '').toLowerCase().includes(q))
    .sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey];
      if (sortKey === 'amount' || sortKey === 'risk_score') {
        av = parseFloat(av); bv = parseFloat(bv);
      }
      if (av < bv) return sortDir === 'asc' ? -1 :  1;
      if (av > bv) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });

  const pages = Math.max(1, Math.ceil(total / LIMIT));

  /* CSV export */
  const exportCSV = () => {
    const header = ['ID','From','To','Amount','Risk Score','Risk Level','Method','From Bank','To Bank','Time'];
    const body   = visible.map(r =>
      [r.id, r.from_account, r.to_account, r.amount,
       r.risk_score, r.risk_level, r.payment_format,
       r.from_bank, r.to_bank, r.timestamp].join(',')
    );
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'aml_transactions.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  /* Summary stats */
  const stats = {
    high:   rows.filter(r => r.risk_level === 'HIGH').length,
    medium: rows.filter(r => r.risk_level === 'MEDIUM').length,
    low:    rows.filter(r => r.risk_level === 'LOW').length,
    flagged:rows.filter(r => r.is_laundering === 1).length,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'center',
                     justifyContent: 'space-between', flexShrink: 0, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: '#fff',
                        fontFamily: 'Space Grotesk, sans-serif' }}>
            Transaction Monitor
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
            {total.toLocaleString()} total transactions under surveillance
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }} whileTap={{ scale: .97 }}
          onClick={exportCSV}
          style={{ display: 'flex', alignItems: 'center', gap: 7,
                   padding: '9px 16px', borderRadius: 9,
                   border: '1px solid rgba(0,212,255,.35)',
                   background: 'rgba(0,212,255,.08)', color: 'var(--cyan)',
                   cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>
          <Download size={14} /> Export CSV
        </motion.button>
      </div>

      {/* ── Stats strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, flexShrink: 0 }}>
        {[
          { label: 'High Risk',  val: stats.high,   color: 'var(--red)',    bg: 'rgba(239,68,68,.08)',   Icon: TrendingUp },
          { label: 'Medium Risk',val: stats.medium, color: 'var(--amber)',  bg: 'rgba(245,158,11,.08)',  Icon: Minus },
          { label: 'Low Risk',   val: stats.low,    color: 'var(--green)',  bg: 'rgba(16,185,129,.08)',  Icon: TrendingDown },
          { label: 'ML Flagged', val: stats.flagged,color: 'var(--purple)', bg: 'rgba(168,85,247,.08)', Icon: TrendingUp },
        ].map(s => (
          <div key={s.label} className="glass"
            style={{ padding: '14px 18px', background: s.bg, borderColor: s.color + '30',
                      display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, flexShrink: 0,
                           background: s.color + '18', border: `1px solid ${s.color}30`,
                           display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <s.Icon size={15} style={{ color: s.color }} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: s.color,
                             fontFamily: 'Space Grotesk, sans-serif' }}>{s.val}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 1 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters bar ── */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center',
                     flexShrink: 0, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={14} style={{ position: 'absolute', left: 13, top: '50%',
                                      transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by ID, account, or method…"
            className="input"
            style={{ paddingLeft: 38, paddingTop: 10, paddingBottom: 10, fontSize: 13 }}
          />
        </div>

        {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map(r => {
          const cfg = RISK_CFG[r];
          const active = r === 'ALL' ? !riskFilter : riskFilter === r;
          const col = cfg?.color || 'var(--cyan)';
          return (
            <button key={r}
              onClick={() => { setRisk(r === 'ALL' ? null : r); setPage(1); }}
              style={{ padding: '9px 16px', borderRadius: 9, fontSize: 12,
                        fontWeight: 700, cursor: 'pointer',
                        fontFamily: 'Space Grotesk, sans-serif',
                        background: active ? `${col}18` : 'rgba(255,255,255,.03)',
                        color: active ? col : 'var(--text-3)',
                        border: `1px solid ${active ? `${col}40` : 'var(--border)'}` }}>
              {r}
            </button>
          );
        })}

        <div style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-3)' }}>
          Showing <strong style={{ color: '#fff' }}>{visible.length}</strong> of {total.toLocaleString()}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="glass" style={{ flex: 1, display: 'flex',
                                       flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto', flex: 1, overflowY: 'auto' }}>
          <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ position: 'sticky', top: 0, background: 'rgba(7,12,24,.95)',
                             backdropFilter: 'blur(10px)', zIndex: 2 }}>
              <tr>
                <SortHeader label="Transaction ID" sortKey="id"             current={sortKey} dir={sortDir} onSort={handleSort} />
                <SortHeader label="From Account"   sortKey="from_account"  current={sortKey} dir={sortDir} onSort={handleSort} />
                <SortHeader label="To Account"     sortKey="to_account"    current={sortKey} dir={sortDir} onSort={handleSort} />
                <SortHeader label="Amount"         sortKey="amount"        current={sortKey} dir={sortDir} onSort={handleSort} />
                <SortHeader label="Risk Score"     sortKey="risk_score"    current={sortKey} dir={sortDir} onSort={handleSort} />
                <th>Risk</th>
                <th>Method</th>
                <th>Banks</th>
                <SortHeader label="Timestamp"      sortKey="timestamp"     current={sortKey} dir={sortDir} onSort={handleSort} />
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? [...Array(14)].map((_, i) => (
                    <tr key={i}>
                      {[...Array(10)].map((_, j) => (
                        <td key={j}>
                          <div className="shimmer" style={{ height: 14, borderRadius: 4 }} />
                        </td>
                      ))}
                    </tr>
                  ))
                : visible.map((t, i) => {
                    const rc = RISK_CFG[t.risk_level] || RISK_CFG.LOW;
                    const isSel = selected?.id === t.id;
                    return (
                      <motion.tr
                        key={t.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.015 }}
                        onClick={() => setSelected(isSel ? null : t)}
                        style={{ cursor: 'pointer',
                                  background: isSel ? 'rgba(0,212,255,.04)' : 'transparent' }}
                      >
                        {/* ID */}
                        <td style={{ fontFamily: 'JetBrains Mono, monospace',
                                      fontSize: 11, color: 'var(--cyan)' }}>
                          {t.id}
                        </td>

                        {/* From */}
                        <td style={{ fontFamily: 'JetBrains Mono, monospace',
                                      fontSize: 11, color: 'var(--text-2)', maxWidth: 120,
                                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.from_account}
                        </td>

                        {/* To */}
                        <td style={{ fontFamily: 'JetBrains Mono, monospace',
                                      fontSize: 11, color: 'var(--text-2)', maxWidth: 120,
                                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.to_account}
                        </td>

                        {/* Amount */}
                        <td style={{ fontWeight: 800, color: '#fff', fontSize: 13,
                                      whiteSpace: 'nowrap' }}>
                          ${parseFloat(t.amount).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </td>

                        {/* Risk bar */}
                        <td><RiskBar score={t.risk_score || 0} /></td>

                        {/* Badge */}
                        <td><span className={`badge ${rc.cls}`}>{rc.label}</span></td>

                        {/* Method */}
                        <td style={{ fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                          {t.payment_format || '—'}
                        </td>

                        {/* Banks */}
                        <td style={{ fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                          {t.from_bank && t.to_bank
                            ? `${t.from_bank} → ${t.to_bank}`
                            : '—'}
                        </td>

                        {/* Timestamp */}
                        <td style={{ fontFamily: 'JetBrains Mono, monospace',
                                      fontSize: 10, color: 'var(--text-4)', whiteSpace: 'nowrap' }}>
                          {t.timestamp
                            ? new Date(t.timestamp).toLocaleString(undefined, {
                                month: 'short', day: 'numeric',
                                hour: '2-digit', minute: '2-digit'
                              })
                            : '—'}
                        </td>

                        {/* Expand */}
                        <td>
                          <button
                            onClick={e => { e.stopPropagation(); setSelected(isSel ? null : t); }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer',
                                      color: isSel ? 'var(--cyan)' : 'var(--text-4)', padding: 4 }}>
                            <ExternalLink size={13} />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })
              }
            </tbody>
          </table>
        </div>

        {/* ── Expanded row detail ── */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key="detail"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{    height: 0, opacity: 0 }}
              style={{ overflow: 'hidden', borderTop: '1px solid var(--border)' }}
            >
              <div style={{ padding: '18px 20px',
                             background: 'rgba(0,212,255,.025)' }}>
                <div style={{ display: 'flex', alignItems: 'center',
                               justifyContent: 'space-between', marginBottom: 14 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 800, color: '#fff',
                                fontFamily: 'Space Grotesk, sans-serif' }}>
                    Transaction Detail — <span style={{ color: 'var(--cyan)',
                      fontFamily: 'JetBrains Mono, monospace' }}>{selected.id}</span>
                  </h3>
                  <button onClick={() => setSelected(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer',
                              color: 'var(--text-3)', fontSize: 12 }}>✕ Close</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
                  {[
                    { label: 'From Account',   val: selected.from_account, mono: true },
                    { label: 'To Account',     val: selected.to_account,   mono: true },
                    { label: 'Amount',
                      val: `$${parseFloat(selected.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
                      mono: false, bold: true },
                    { label: 'Risk Score',
                      val: `${((selected.risk_score || 0) * 100).toFixed(2)}%`,
                      mono: false, col: RISK_CFG[selected.risk_level]?.color },
                    { label: 'ML Flagged',
                      val: selected.is_laundering === 1 ? '⚠ YES' : '✓ No',
                      mono: false,
                      col: selected.is_laundering === 1 ? 'var(--red)' : 'var(--green)' },
                    { label: 'Payment Method',  val: selected.payment_format || '—', mono: false },
                    { label: 'From Bank',        val: selected.from_bank    || '—', mono: false },
                    { label: 'To Bank',          val: selected.to_bank      || '—', mono: false },
                    { label: 'Risk Level',
                      val: selected.risk_level,
                      mono: false,
                      col: RISK_CFG[selected.risk_level]?.color },
                    { label: 'Timestamp',
                      val: selected.timestamp
                        ? new Date(selected.timestamp).toLocaleString()
                        : '—',
                      mono: true },
                  ].map(f => (
                    <div key={f.label}
                      style={{ padding: '10px 14px', borderRadius: 9,
                                background: 'rgba(255,255,255,.025)',
                                border: '1px solid rgba(255,255,255,.055)' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 700,
                                    textTransform: 'uppercase', letterSpacing: '.07em',
                                    marginBottom: 4 }}>{f.label}</div>
                      <div style={{
                        fontSize: 12, fontWeight: f.bold ? 800 : 600,
                        color: f.col || '#fff',
                        fontFamily: f.mono ? 'JetBrains Mono, monospace' : 'inherit',
                        wordBreak: 'break-all',
                      }}>{f.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Pagination ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                       padding: '12px 18px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
            Page <strong style={{ color: '#fff' }}>{page}</strong> of {pages} ·{' '}
            {total.toLocaleString()} total records
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => setPage(1)} disabled={page === 1}
              style={{ padding: '6px 10px', borderRadius: 8, border: 'none',
                        background: 'rgba(255,255,255,.04)', color: 'var(--text-2)',
                        cursor: 'pointer', fontSize: 11, opacity: page === 1 ? .3 : 1 }}>
              «
            </button>
            {[
              { icon: ChevronLeft,  fn: () => setPage(p => Math.max(1, p - 1)),      dis: page === 1 },
              { icon: ChevronRight, fn: () => setPage(p => Math.min(pages, p + 1)),  dis: page === pages },
            ].map(({ icon: I, fn, dis }, idx) => (
              <button key={idx} onClick={fn} disabled={dis}
                style={{ padding: 7, borderRadius: 8, border: 'none',
                          background: 'rgba(255,255,255,.05)', color: 'var(--text-2)',
                          cursor: 'pointer', opacity: dis ? .3 : 1, lineHeight: 0 }}>
                <I size={14} />
              </button>
            ))}
            <button onClick={() => setPage(pages)} disabled={page === pages}
              style={{ padding: '6px 10px', borderRadius: 8, border: 'none',
                        background: 'rgba(255,255,255,.04)', color: 'var(--text-2)',
                        cursor: 'pointer', fontSize: 11, opacity: page === pages ? .3 : 1 }}>
              »
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}