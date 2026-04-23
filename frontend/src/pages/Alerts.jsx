import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { alertsAPI } from '../api';
import {
  Bell, AlertTriangle, Zap, Radio,
  Clock, DollarSign, User, ChevronDown, ChevronUp,
  Filter, Download, Trash2
} from 'lucide-react';

const SEVERITY_CFG = {
  CRITICAL: {
    color:  'var(--red)',
    bg:     'rgba(239,68,68,.08)',
    border: 'rgba(239,68,68,.28)',
    badge:  'badge-red',
    Icon:   AlertTriangle,
    glow:   '0 4px 24px rgba(239,68,68,.2)',
  },
  HIGH: {
    color:  'var(--amber)',
    bg:     'rgba(245,158,11,.08)',
    border: 'rgba(245,158,11,.28)',
    badge:  'badge-amber',
    Icon:   Zap,
    glow:   '0 4px 24px rgba(245,158,11,.15)',
  },
  MEDIUM: {
    color:  'var(--cyan)',
    bg:     'rgba(0,212,255,.06)',
    border: 'rgba(0,212,255,.2)',
    badge:  'badge-cyan',
    Icon:   Bell,
    glow:   '0 4px 24px rgba(0,212,255,.1)',
  },
};

const STATUS_CFG = {
  NEW:          { cls: 'badge-red',    label: 'NEW' },
  INVESTIGATING:{ cls: 'badge-amber',  label: 'INVEST.' },
  ESCALATED:   { cls: 'badge-purple', label: 'ESCALATED' },
  CLOSED:      { cls: 'badge-green',  label: 'CLOSED' },
};

function AlertCard({ alert, isLive, index }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = SEVERITY_CFG[alert.severity] || SEVERITY_CFG.MEDIUM;
  const stCfg = STATUS_CFG[alert.status] || STATUS_CFG.NEW;
  const Icon = cfg.Icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -22, scale: .97 }}
      animate={{ opacity: 1, x: 0,   scale: 1 }}
      exit={{    opacity: 0, x: 22,  scale: .97 }}
      transition={{ delay: isLive ? 0 : index * 0.022, type: 'spring', stiffness: 300, damping: 26 }}
      className="glass"
      style={{ padding: 0, borderColor: cfg.border, overflow: 'hidden',
               boxShadow: isLive ? cfg.glow : 'none' }}
    >
      {/* Main row */}
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>
        {/* Severity stripe */}
        <div style={{ width: 4, flexShrink: 0, background: cfg.color, opacity: .75 }} />

        {/* Content */}
        <div style={{ flex: 1, padding: '15px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            {/* Icon */}
            <div style={{
              width: 40, height: 40, borderRadius: 10, flexShrink: 0,
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon size={17} style={{ color: cfg.color }} />
            </div>

            {/* Main info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8,
                             flexWrap: 'wrap', marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#fff',
                               fontFamily: 'Space Grotesk, sans-serif' }}>
                  {alert.alert_type}
                </span>
                <span className={`badge ${cfg.badge}`}>{alert.severity}</span>
                {isLive && (
                  <motion.span
                    animate={{ opacity: [1, .4, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="badge badge-cyan" style={{ fontSize: 10 }}>
                    ⚡ LIVE
                  </motion.span>
                )}
                <span className={`badge ${stCfg.cls}`} style={{ marginLeft: 'auto' }}>
                  {stCfg.label}
                </span>
              </div>

              {/* Meta row */}
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-3)' }}>
                  <User size={11} />
                  <span style={{ fontFamily: 'JetBrains Mono, monospace',
                                 color: 'var(--text-2)' }}>{alert.account}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-3)' }}>
                  <DollarSign size={11} />
                  <span style={{ fontWeight: 700, color: '#fff' }}>
                    ${parseFloat(alert.amount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-3)' }}>
                  <span>Risk:</span>
                  <span style={{ fontWeight: 700, color: cfg.color }}>
                    {alert.risk_score ? `${(alert.risk_score * 100).toFixed(0)}%` : '—'}
                  </span>
                </div>
                {alert.from_bank && (
                  <div style={{ color: 'var(--text-3)' }}>
                    {alert.from_bank} → {alert.to_bank}
                  </div>
                )}
              </div>
            </div>

            {/* Right: time + expand */}
            <div style={{ display: 'flex', flexDirection: 'column',
                           alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5,
                             fontSize: 11, color: 'var(--text-3)',
                             fontFamily: 'JetBrains Mono, monospace' }}>
                <Clock size = {10} />
                {alert.timestamp
                  ? new Date(alert.timestamp).toLocaleTimeString()
                  : '—'}
              </div>
              <button onClick={() => setExpanded(e => !e)}
                style={{ background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text-3)', padding: 4, borderRadius: 6,
                          display: 'flex', alignItems: 'center', gap: 4,
                          fontSize: 11, fontWeight: 600 }}>
                {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                {expanded ? 'Less' : 'More'}
              </button>
            </div>
          </div>

          {/* Expanded detail */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{    height: 0, opacity: 0 }}
                transition={{ duration: .25 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ marginTop: 14, paddingTop: 14,
                               borderTop: '1px solid var(--border)',
                               display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    { label: 'Alert ID',    val: alert.id,            mono: true },
                    { label: 'Date',        val: alert.timestamp
                                              ? new Date(alert.timestamp).toLocaleDateString()
                                              : '—',                              mono: false },
                    { label: 'From Bank',   val: alert.from_bank || '—',          mono: false },
                    { label: 'To Bank',     val: alert.to_bank   || '—',          mono: false },
                    { label: 'Amount',
                      val: `$${parseFloat(alert.amount || 0)
                        .toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
                      mono: false },
                    { label: 'Risk Score',
                      val: alert.risk_score
                        ? `${(alert.risk_score * 100).toFixed(2)}%`
                        : '—',
                      mono: false },
                  ].map(f => (
                    <div key={f.label} style={{ padding: '8px 12px', borderRadius: 8,
                                                background: 'rgba(255,255,255,.025)',
                                                border: '1px solid rgba(255,255,255,.05)' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 700,
                                    textTransform: 'uppercase', letterSpacing: '.06em',
                                    marginBottom: 3 }}>{f.label}</div>
                      <div style={{ fontSize: 12, color: '#fff', fontWeight: 600,
                                    fontFamily: f.mono ? 'JetBrains Mono, monospace' : 'inherit',
                                    wordBreak: 'break-all' }}>{f.val}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, fontSize: 12,
                               background: cfg.bg, border: `1px solid ${cfg.border}`,
                               color: cfg.color, lineHeight: 1.55 }}>
                  ℹ {alert.description || 'Automated rule engine detected suspicious transaction pattern. Manual review initiated.'}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

export default function Alerts() {
  const [hist, setHist]       = useState([]);
  const [live, setLive]       = useState([]);
  const [conn, setConn]       = useState(false);
  const [filter, setFilter]   = useState('ALL');
  const [sortNewest, setSortNewest] = useState(true);
  const [loading, setLoading] = useState(true);
  const wsRef = useRef(null);

  /* Load historical */
  useEffect(() => {
    alertsAPI.list()
      .then(r => setHist(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  /* WebSocket stream */
  useEffect(() => {
    let dead = false;

    const connect = () => {
      if (dead) return;
      try {
        const ws = new WebSocket('ws://localhost:8000/ws/stream');
        wsRef.current = ws;

        ws.onopen = () => setConn(true);
        ws.onclose = () => {
          setConn(false);
          if (!dead) setTimeout(connect, 3000);
        };
        ws.onerror = () => setConn(false);
        ws.onmessage = e => {
          try {
            const d = JSON.parse(e.data);
            if (d.type === 'alert') {
              setLive(prev => [d, ...prev].slice(0, 80));
            }
          } catch {}
        };
      } catch {
        setConn(false);
      }
    };

    connect();
    return () => { dead = true; wsRef.current?.close(); };
  }, []);

  /* Merged + filtered list */
  const allAlerts = [...live, ...hist];
  const filtered  = filter === 'ALL'
    ? allAlerts
    : allAlerts.filter(a => a.severity === filter);
  const sorted = sortNewest ? filtered : [...filtered].reverse();

  const counts = {
    CRITICAL: allAlerts.filter(a => a.severity === 'CRITICAL').length,
    HIGH:     allAlerts.filter(a => a.severity === 'HIGH').length,
    MEDIUM:   allAlerts.filter(a => a.severity === 'MEDIUM').length,
  };

  const clearLive = () => setLive([]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center',
                     justifyContent: 'space-between', flexShrink: 0, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: '#fff',
                       fontFamily: 'Space Grotesk, sans-serif' }}>
            Live Alert Center
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
            Real-time AML detection via WebSocket stream
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Connection badge */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '7px 14px', borderRadius: 9, fontSize: 12, fontWeight: 700,
            background: conn ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)',
            color:      conn ? 'var(--green)'        : 'var(--red)',
            border:     `1px solid ${conn ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`,
          }}>
            {conn && (
              <motion.div
                animate={{ opacity: [1, .3, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--green)' }} />
            )}
            <Radio size={13} />
            {conn ? 'LIVE STREAM' : 'Reconnecting…'}
          </div>

          <div className="badge badge-red" style={{ fontSize: 11, padding: '6px 12px' }}>
            {live.length} New
          </div>

          {live.length > 0 && (
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: .95 }}
              onClick={clearLive}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px',
                       borderRadius: 9, border: '1px solid rgba(239,68,68,.3)',
                       background: 'rgba(239,68,68,.08)', color: 'var(--red)',
                       cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>
              <Trash2 size={13} /> Clear Live
            </motion.button>
          )}
        </div>
      </div>

      {/* ── Stats strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, flexShrink: 0 }}>
        {[
          { label: 'Total Alerts',    val: allAlerts.length,  color: 'var(--cyan)',   bg: 'rgba(0,212,255,.08)' },
          { label: 'Critical',        val: counts.CRITICAL,   color: 'var(--red)',    bg: 'rgba(239,68,68,.08)' },
          { label: 'High',            val: counts.HIGH,        color: 'var(--amber)',  bg: 'rgba(245,158,11,.08)' },
          { label: 'Live (New)',       val: live.length,        color: 'var(--green)',  bg: 'rgba(16,185,129,.08)' },
        ].map(s => (
          <div key={s.label} className="glass"
            style={{ padding: '14px 18px', background: s.bg,
                     borderColor: s.color + '30' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: s.color,
                           fontFamily: 'Space Grotesk, sans-serif' }}>{s.val}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Filters + Sort ── */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center',
                     flexShrink: 0, flexWrap: 'wrap' }}>
        <Filter size={14} style={{ color: 'var(--text-3)' }} />
        {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'].map(f => {
          const cfg = SEVERITY_CFG[f];
          const active = filter === f;
          const col = cfg?.color || 'var(--cyan)';
          return (
            <button key={f} onClick={() => setFilter(f)}
              style={{
                padding: '8px 15px', borderRadius: 9, fontSize: 12,
                fontWeight: 700, cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif',
                background: active ? `${col}18` : 'rgba(255,255,255,.03)',
                color: active ? col : 'var(--text-3)',
                border: `1px solid ${active ? `${col}40` : 'var(--border)'}`,
              }}>
              {f}
              {f !== 'ALL' && (
                <span style={{ marginLeft: 6, opacity: .65 }}>({counts[f] || 0})</span>
              )}
            </button>
          );
        })}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button onClick={() => setSortNewest(s => !s)}
            style={{ display: 'flex', alignItems: 'center', gap: 6,
                     padding: '8px 14px', borderRadius: 9, fontSize: 12, fontWeight: 700,
                     border: '1px solid var(--border)', background: 'rgba(255,255,255,.03)',
                     color: 'var(--text-2)', cursor: 'pointer' }}>
            {sortNewest ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            {sortNewest ? 'Newest first' : 'Oldest first'}
          </button>
        </div>
      </div>

      {/* ── Alert list ── */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex',
                     flexDirection: 'column', gap: 8, paddingRight: 2 }}>

        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="glass shimmer" style={{ height: 80 }} />
          ))
        ) : sorted.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity }}>
              <Bell size={44} style={{ color: 'var(--text-4)', margin: '0 auto 14px' }} />
            </motion.div>
            <p style={{ color: 'var(--text-4)', fontSize: 15, fontWeight: 600 }}>
              No alerts match the current filter
            </p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {sorted.map((a, i) => (
              <AlertCard
                key={a.id + i}
                alert={a}
                isLive={live.includes(a)}
                index={i}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}