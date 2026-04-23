import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { shapAPI, txnAPI } from '../api';
import {
  Brain, Search, Info, Shuffle,
  ChevronDown, ChevronUp, AlertCircle, CheckCircle
} from 'lucide-react';

/* ── Custom Recharts Tooltip ── */
const ShapTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="glass"
      style={{ padding: '11px 15px', border: '1px solid rgba(0,212,255,.3)', fontSize: 12, minWidth: 200 }}>
      <p style={{ color: '#fff', fontWeight: 700, marginBottom: 6,
                  fontFamily: 'Space Grotesk, sans-serif' }}>{d.feature}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20 }}>
          <span style={{ color: 'var(--text-3)' }}>SHAP value</span>
          <span style={{ fontWeight: 700, fontFamily: 'JetBrains Mono, monospace',
                          color: d.value > 0 ? 'var(--red)' : 'var(--green)' }}>
            {d.value > 0 ? '+' : ''}{d.value.toFixed(4)}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20 }}>
          <span style={{ color: 'var(--text-3)' }}>Feature value</span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-2)' }}>
            {typeof d.featureVal === 'number' ? d.featureVal.toFixed(3) : d.featureVal}
          </span>
        </div>
        <div style={{ marginTop: 4, padding: '5px 8px', borderRadius: 6,
                      fontSize: 11, fontWeight: 700,
                      background: d.value > 0 ? 'rgba(239,68,68,.12)' : 'rgba(16,185,129,.12)',
                      color: d.value > 0 ? 'var(--red)' : 'var(--green)' }}>
          {d.value > 0 ? '↑ Increases fraud risk' : '↓ Decreases fraud risk'}
        </div>
      </div>
    </div>
  );
};

/* ── Waterfall bar label ── */
const BarLabel = ({ x, y, width, value }) => {
  if (!value) return null;
  const pos = value > 0;
  return (
    <text
      x={x + width + (pos ? 5 : -5)}
      y={y + 11}
      fill={pos ? 'var(--red)' : 'var(--green)'}
      fontSize={9}
      fontFamily="JetBrains Mono, monospace"
      textAnchor={pos ? 'start' : 'end'}
    >
      {pos ? '+' : ''}{value.toFixed(3)}
    </text>
  );
};

/* ── Feature row in the detail table ── */
function FeatureRow({ d, rank, maxAbs }) {
  return (
    <motion.tr
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.03 }}
    >
      <td style={{ color: 'var(--text-3)', fontWeight: 700, fontSize: 12 }}>#{rank + 1}</td>
      <td style={{ fontWeight: 600, color: '#fff' }}>{d.feature}</td>
      <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-2)' }}>
        {typeof d.featureVal === 'number' ? d.featureVal.toFixed(3) : '—'}
      </td>
      <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12,
                    fontWeight: 800, color: d.value > 0 ? 'var(--red)' : 'var(--green)' }}>
        {d.value > 0 ? '+' : ''}{d.value.toFixed(4)}
      </td>
      <td>
        <span className={`badge ${d.value > 0 ? 'badge-red' : 'badge-green'}`}
          style={{ fontSize: 10 }}>
          {d.value > 0 ? '↑ Risk +' : '↓ Risk −'}
        </span>
      </td>
      <td>
        <div style={{ width: 100, height: 5, borderRadius: 999,
                       background: 'rgba(255,255,255,.06)' }}>
          <div style={{
            height: 5, borderRadius: 999,
            width: `${Math.min(100, (d.abs / maxAbs) * 100)}%`,
            background: d.value > 0 ? 'var(--red)' : 'var(--green)',
          }} />
        </div>
      </td>
    </motion.tr>
  );
}

export default function ShapExplainer() {
  const [txnId, setTxnId]   = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');
  const [showAll, setShowAll] = useState(false);

  /* Explain */
  const explain = useCallback(async (id) => {
    const target = id || txnId;
    if (!target) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const r = await shapAPI.explain(target);
      setResult(r.data);
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to fetch SHAP explanation.');
    } finally {
      setLoading(false);
    }
  }, [txnId]);

  /* Random */
  const random = useCallback(() => {
    const id = `TXN${String(Math.floor(Math.random() * 9_999_999)).padStart(8, '0')}`;
    setTxnId(id);
    explain(id);
  }, [explain]);

  /* Chart data */
  const chartData = (result?.explanation || [])
    .map(e => ({
      feature:    e.feature,
      value:      e.shap_value,
      abs:        e.abs_value,
      featureVal: e.feature_value,
    }))
    .sort((a, b) => b.abs - a.abs);

  const maxAbs    = Math.max(...chartData.map(d => d.abs), 0.01);
  const visibleData = showAll ? chartData : chartData.slice(0, 10);
  const riskLevel  = result ? (
    result.output_value > 0.7 ? 'HIGH'
    : result.output_value > 0.4 ? 'MEDIUM' : 'LOW'
  ) : null;

  const riskColor = riskLevel === 'HIGH' ? 'var(--red)'
    : riskLevel === 'MEDIUM' ? 'var(--amber)' : 'var(--green)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Page header ── */}
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: '#fff',
                      fontFamily: 'Space Grotesk, sans-serif' }}>
          AI Explainability
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
          SHAP (SHapley Additive exPlanations) — understand every model decision
        </p>
      </div>

      {/* ── Input card ── */}
      <div className="glass" style={{ padding: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div style={{ width: 40, height: 40, borderRadius: 11,
                         background: 'rgba(168,85,247,.15)',
                         border: '1px solid rgba(168,85,247,.32)',
                         display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Brain size={18} style={{ color: 'var(--purple)' }} />
          </div>
          <div>
            <h2 style={{ fontWeight: 800, color: '#fff', fontSize: 15,
                          fontFamily: 'Space Grotesk, sans-serif' }}>
              Transaction Explainer
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
              Enter a transaction ID to get a full SHAP breakdown
            </p>
          </div>
        </div>

        {/* Input row */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 13, top: '50%',
                                        transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
            <input
              value={txnId}
              onChange={e => setTxnId(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && explain()}
              placeholder="Transaction ID — e.g. TXN00001234"
              className="input"
              style={{ paddingLeft: 38, paddingTop: 13, paddingBottom: 13, fontSize: 14 }}
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02, boxShadow: '0 8px 28px rgba(0,212,255,.4)' }}
            whileTap={{ scale: .97 }}
            onClick={() => explain()}
            disabled={loading || !txnId}
            className="btn-cyan"
            style={{ padding: '13px 26px', fontSize: 14, opacity: (!txnId || loading) ? .5 : 1,
                     whiteSpace: 'nowrap' }}>
            {loading
              ? <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <motion.div animate={{ rotate: 360 }}
                    transition={{ duration: .9, repeat: Infinity, ease: 'linear' }}
                    style={{ width: 15, height: 15, border: '2px solid currentColor',
                             borderTopColor: 'transparent', borderRadius: '50%' }} />
                  Analysing…
                </span>
              : 'Explain →'
            }
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: .97 }}
            onClick={random} disabled={loading}
            style={{ padding: '13px 18px', borderRadius: 10,
                     border: '1px solid rgba(168,85,247,.35)',
                     background: 'rgba(168,85,247,.1)', color: 'var(--purple)',
                     cursor: 'pointer', display: 'flex', alignItems: 'center',
                     gap: 7, fontSize: 13, fontWeight: 700 }}>
            <Shuffle size={14} /> Random
          </motion.button>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 14,
                       flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6,
                         fontSize: 12, color: 'var(--text-4)' }}>
            <Info size={12} style={{ color: 'var(--text-3)' }} />
            SHAP values show feature contribution to fraud probability:
          </div>
          {[
            { color: 'var(--red)',   label: 'Red bars increase risk' },
            { color: 'var(--green)', label: 'Green bars decrease risk' },
          ].map(b => (
            <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: b.color }} />
              <span style={{ color: 'var(--text-3)' }}>{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
                    borderRadius: 12, background: 'rgba(239,68,68,.1)',
                    border: '1px solid rgba(239,68,68,.3)', color: 'var(--red)', fontSize: 13 }}>
          <AlertCircle size={16} />{error}
        </motion.div>
      )}

      {/* ── Results ── */}
      <AnimatePresence>
        {result && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{    opacity: 0 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              {/* TXN ID */}
              <div className="glass" style={{ padding: 20 }}>
                <p style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 700,
                              textTransform: 'uppercase', letterSpacing: '.08em',
                              fontFamily: 'Space Grotesk, sans-serif', marginBottom: 8 }}>
                  Transaction ID
                </p>
                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--cyan)',
                              fontFamily: 'JetBrains Mono, monospace', wordBreak: 'break-all' }}>
                  {result.transaction_id}
                </p>
              </div>

              {/* Base value */}
              <div className="glass" style={{ padding: 20 }}>
                <p style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 700,
                              textTransform: 'uppercase', letterSpacing: '.08em',
                              fontFamily: 'Space Grotesk, sans-serif', marginBottom: 8 }}>
                  Base Fraud Probability
                </p>
                <p style={{ fontSize: 28, fontWeight: 900, color: '#fff',
                              fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-.02em' }}>
                  {(result.base_value * 100).toFixed(1)}%
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>
                  Model prior (before features)
                </p>
              </div>

              {/* Output / final risk */}
              <div className="glass" style={{ padding: 20, borderColor: riskColor + '40' }}>
                <p style={{ fontSize: 10, color: 'var(--text-3)', fontWeight: 700,
                              textTransform: 'uppercase', letterSpacing: '.08em',
                              fontFamily: 'Space Grotesk, sans-serif', marginBottom: 8 }}>
                  Final Risk Score
                </p>
                <p style={{ fontSize: 28, fontWeight: 900, color: riskColor,
                              fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '-.02em' }}>
                  {(result.output_value * 100).toFixed(1)}%
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  {riskLevel === 'LOW'
                    ? <CheckCircle size={13} style={{ color: 'var(--green)' }} />
                    : <AlertCircle size={13} style={{ color: riskColor }} />}
                  <span style={{ fontSize: 12, fontWeight: 700, color: riskColor }}>
                    {riskLevel} RISK
                  </span>
                </div>
                {/* Mini progress bar */}
                <div style={{ width: '100%', height: 4, borderRadius: 999,
                               background: 'rgba(255,255,255,.06)', marginTop: 10 }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.output_value * 100}%` }}
                    transition={{ duration: .7, ease: 'easeOut' }}
                    style={{ height: 4, borderRadius: 999, background: riskColor }} />
                </div>
              </div>
            </div>

            {/* SHAP waterfall chart */}
            <div className="glass" style={{ padding: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center',
                             justifyContent: 'space-between', marginBottom: 6 }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: '#fff',
                                fontFamily: 'Space Grotesk, sans-serif' }}>
                    Feature Impact (SHAP Waterfall)
                  </h3>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>
                    Top features driving the fraud prediction · sorted by absolute impact
                  </p>
                </div>
                <button onClick={() => setShowAll(s => !s)}
                  style={{ display: 'flex', alignItems: 'center', gap: 5,
                            padding: '7px 13px', borderRadius: 9, fontSize: 12,
                            fontWeight: 700, border: '1px solid var(--border)',
                            background: 'rgba(255,255,255,.04)', color: 'var(--text-2)',
                            cursor: 'pointer' }}>
                  {showAll ? <><ChevronUp size={13}/> Show Top 10</> : <><ChevronDown size={13}/> Show All</>}
                </button>
              </div>

              <ResponsiveContainer width="100%" height={Math.max(300, visibleData.length * 34)}>
                <BarChart
                  data={visibleData}
                  layout="vertical"
                  margin={{ left: 170, right: 80, top: 10, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3"
                    stroke="rgba(255,255,255,.04)" horizontal={false} />
                  <XAxis type="number"
                    tick={{ fill: 'var(--text-3)', fontSize: 10 }}
                    tickLine={false} axisLine={false}
                    tickFormatter={v => v.toFixed(2)}
                    domain={['auto', 'auto']} />
                  <YAxis type="category" dataKey="feature"
                    tick={{ fill: 'var(--text-2)', fontSize: 11, fontFamily: 'DM Sans, sans-serif' }}
                    tickLine={false} axisLine={false} width={165} />
                  <Tooltip content={<ShapTooltip />} />
                  <ReferenceLine x={0} stroke="rgba(255,255,255,.18)" strokeWidth={1} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={20}
                    label={<BarLabel />}>
                    {visibleData.map((d, i) => {
                      const alpha = 0.35 + Math.min(0.55, (d.abs / maxAbs) * 0.65);
                      return (
                        <Cell key={i}
                          fill={d.value > 0
                            ? `rgba(239,68,68,${alpha})`
                            : `rgba(16,185,129,${alpha})`} />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Feature detail table */}
            <div className="glass" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)',
                             display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: '#fff',
                              fontFamily: 'Space Grotesk, sans-serif' }}>
                  Full Feature Breakdown
                </h3>
                <div className="badge badge-purple" style={{ fontSize: 10 }}>
                  {chartData.length} features
                </div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      {['Rank', 'Feature', 'Raw Value', 'SHAP Impact', 'Direction', 'Impact Bar'].map(h => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(showAll ? chartData : chartData.slice(0, 10)).map((d, i) => (
                      <FeatureRow key={d.feature} d={d} rank={i} maxAbs={maxAbs} />
                    ))}
                  </tbody>
                </table>
              </div>
              {!showAll && chartData.length > 10 && (
                <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)',
                               textAlign: 'center' }}>
                  <button onClick={() => setShowAll(true)}
                    style={{ fontSize: 12, fontWeight: 700, color: 'var(--cyan)',
                              background: 'none', border: 'none', cursor: 'pointer' }}>
                    Show {chartData.length - 10} more features ↓
                  </button>
                </div>
              )}
            </div>

            {/* Interpretation card */}
            <div className="glass" style={{ padding: 22,
                                             borderColor: riskColor + '35',
                                             background: `${riskColor}06` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                {riskLevel === 'LOW'
                  ? <CheckCircle size={18} style={{ color: 'var(--green)' }} />
                  : <AlertCircle size={18} style={{ color: riskColor }} />}
                <h3 style={{ fontWeight: 800, color: '#fff', fontSize: 14,
                              fontFamily: 'Space Grotesk, sans-serif' }}>
                  Model Interpretation
                </h3>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7 }}>
                The model assigned a fraud probability of{' '}
                <strong style={{ color: riskColor }}>
                  {(result.output_value * 100).toFixed(1)}%
                </strong>{' '}
                to this transaction (base rate:{' '}
                <strong style={{ color: '#fff' }}>
                  {(result.base_value * 100).toFixed(1)}%
                </strong>).{' '}
                The most influential risk-increasing feature was{' '}
                <strong style={{ color: 'var(--red)' }}>
                  {chartData.find(d => d.value > 0)?.feature || '—'}
                </strong>,{' '}
                while the most influential risk-decreasing feature was{' '}
                <strong style={{ color: 'var(--green)' }}>
                  {chartData.find(d => d.value < 0)?.feature || '—'}
                </strong>.{' '}
                {riskLevel === 'HIGH'
                  ? 'This transaction is recommended for immediate manual review.'
                  : riskLevel === 'MEDIUM'
                  ? 'This transaction warrants monitoring and secondary checks.'
                  : 'This transaction appears consistent with normal activity patterns.'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Empty state ── */}
      {!result && !loading && !error && (
        <div className="glass" style={{ padding: 70, textAlign: 'center' }}>
          <motion.div animate={{ y: [0, -12, 0] }} transition={{ duration: 3.2, repeat: Infinity }}>
            <Brain size={56} style={{ color: 'var(--text-4)', margin: '0 auto 18px' }} />
          </motion.div>
          <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-3)' }}>
            Enter a Transaction ID to generate a SHAP explanation
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-4)', marginTop: 8 }}>
            Or click <strong style={{ color: 'var(--purple)' }}>Random</strong> to instantly analyse a sample transaction
          </p>
        </div>
      )}
    </div>
  );
}