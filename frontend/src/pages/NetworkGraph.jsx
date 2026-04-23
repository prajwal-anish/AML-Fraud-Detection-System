import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as d3 from 'd3';
import { netAPI } from '../api';
import { X, AlertTriangle, Activity, Search, ZoomIn, ZoomOut, Maximize2, RefreshCw } from 'lucide-react';

export default function NetworkGraph() {
  const svgRef  = useRef(null);
  const wrapRef = useRef(null);
  const simRef  = useRef(null);
  const zoomRef = useRef(null);

  const [data, setData]       = useState(null);
  const [sel, setSel]         = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [search, setSearch]   = useState('');
  const [filter, setFilter]   = useState('ALL');
  const [stats, setStats]     = useState({ nodes: 0, edges: 0, suspicious: 0 });
  const [dims, setDims]       = useState({ w: 0, h: 0 });

  /* ── Fetch data ── */
  const fetchData = useCallback(() => {
    setLoading(true);
    setSel(null);
    setError('');
    netAPI.graph()
      .then(r => {
        const d = r.data;
        setData(d);
        setStats({
          nodes:      d.nodes?.length || 0,
          edges:      d.edges?.length || 0,
          suspicious: d.nodes?.filter(n => n.suspicious).length || 0,
        });
      })
      .catch(e => {
        console.error('Network graph fetch failed:', e);
        setError('Failed to load graph data. Is the backend running?');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Measure container after mount ── */
  useEffect(() => {
    if (!wrapRef.current) return;

    const measure = () => {
      const el = wrapRef.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setDims({ w, h });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  /* ── D3 render — only when we have both data AND real dimensions ── */
  useEffect(() => {
    if (!data || !svgRef.current || dims.w === 0 || dims.h === 0) return;

    const W = dims.w;
    const H = dims.h;

    d3.select(svgRef.current).selectAll('*').remove();
    if (simRef.current) { simRef.current.stop(); simRef.current = null; }

    /* Filter nodes */
    const visibleNodes = (data.nodes || []).filter(n => {
      if (filter === 'SUSPICIOUS') return n.suspicious;
      if (filter === 'NORMAL')     return !n.suspicious;
      return true;
    });

    if (visibleNodes.length === 0) return;

    const visibleIds  = new Set(visibleNodes.map(n => n.id));
    const visibleEdges = (data.edges || []).filter(
      e => visibleIds.has(String(e.source)) && visibleIds.has(String(e.target))
        && String(e.source) !== String(e.target)
    );

    const nodes = visibleNodes.map(n => ({ ...n }));
    const nMap  = Object.fromEntries(nodes.map(n => [n.id, n]));
    const links = visibleEdges
      .filter(e => nMap[String(e.source)] && nMap[String(e.target)])
      .map(e => ({ ...e }));

    /* SVG */
    const svg = d3.select(svgRef.current)
      .attr('width', W).attr('height', H);

    /* Defs */
    const defs = svg.append('defs');

    const mkGlow = (id, col, blur) => {
      const f = defs.append('filter').attr('id', id)
        .attr('x', '-60%').attr('y', '-60%')
        .attr('width', '220%').attr('height', '220%');
      f.append('feGaussianBlur').attr('in', 'SourceGraphic')
        .attr('stdDeviation', blur).attr('result', 'blur');
      f.append('feFlood').attr('flood-color', col).attr('result', 'color');
      f.append('feComposite').attr('in', 'color').attr('in2', 'blur')
        .attr('operator', 'in').attr('result', 'glow');
      const m = f.append('feMerge');
      m.append('feMergeNode').attr('in', 'glow');
      m.append('feMergeNode').attr('in', 'SourceGraphic');
    };
    mkGlow('gc', '#00d4ff', 3);
    mkGlow('gr', '#ef4444', 5);

    const mkArrow = (id, col) =>
      defs.append('marker').attr('id', id)
        .attr('viewBox', '-0 -5 10 10').attr('refX', 22).attr('refY', 0)
        .attr('markerWidth', 5).attr('markerHeight', 5).attr('orient', 'auto')
        .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', col);
    mkArrow('ac', 'rgba(0,212,255,.6)');
    mkArrow('ar', 'rgba(239,68,68,.75)');

    /* Root group + zoom */
    const gRoot = svg.append('g');
    const zoom  = d3.zoom().scaleExtent([0.06, 8])
      .on('zoom', e => gRoot.attr('transform', e.transform));
    svg.call(zoom);
    zoomRef.current = zoom;

    /* Initial transform: centred, slightly zoomed out */
    svg.call(zoom.transform,
      d3.zoomIdentity.translate(W / 2, H / 2).scale(nodes.length > 80 ? 0.4 : 0.6));

    /* Amount scale */
    const amounts = links.map(l => l.amount || 1000).filter(Boolean);
    const amtScale = amounts.length
      ? d3.scaleLog()
          .domain([Math.max(1, d3.min(amounts)), Math.max(2, d3.max(amounts))])
          .range([0.6, 3.5]).clamp(true)
      : () => 1;

    /* Links */
    const linkG = gRoot.append('g');
    const linkSel = linkG.selectAll('line').data(links).enter().append('line')
      .attr('stroke',       d => d.suspicious ? 'rgba(239,68,68,.55)' : 'rgba(0,212,255,.2)')
      .attr('stroke-width', d => amtScale(d.amount || 1000))
      .attr('stroke-dasharray', d => d.suspicious ? '5,3' : 'none')
      .attr('marker-end',   d => d.suspicious ? 'url(#ar)' : 'url(#ac)');

    /* Edge amount labels */
    const edgeLblSel = linkG.selectAll('text')
      .data(links.filter(l => (l.amount || 0) > 15000)).enter()
      .append('text')
      .attr('font-size', 8).attr('fill', 'rgba(255,255,255,.25)')
      .attr('text-anchor', 'middle').attr('pointer-events', 'none')
      .attr('font-family', '"JetBrains Mono", monospace')
      .text(d => `$${((d.amount || 0) / 1000).toFixed(0)}K`);

    /* Nodes */
    const nodeG   = gRoot.append('g');
    const nodeSel = nodeG.selectAll('g').data(nodes).enter().append('g')
      .style('cursor', 'pointer')
      .call(
        d3.drag()
          .on('start', (ev, d) => {
            if (!ev.active) simRef.current?.alphaTarget(0.3).restart();
            d.fx = d.x; d.fy = d.y;
          })
          .on('drag',  (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
          .on('end',   (ev, d) => {
            if (!ev.active) simRef.current?.alphaTarget(0);
            d.fx = null; d.fy = null;
          })
      )
      .on('click', (ev, d) => { ev.stopPropagation(); setSel(d); });

    /* Pulse ring for suspicious */
    nodeSel.filter(d => d.suspicious).append('circle')
      .attr('r', 24).attr('fill', 'rgba(239,68,68,.05)')
      .attr('stroke', 'rgba(239,68,68,.2)').attr('stroke-width', 1);

    /* Main node circle */
    nodeSel.append('circle')
      .attr('r',          d => d.suspicious ? 13 : 9)
      .attr('fill',       d => d.suspicious ? 'rgba(239,68,68,.88)' : 'rgba(0,212,255,.75)')
      .attr('stroke',     d => d.suspicious ? '#ef4444' : '#00d4ff')
      .attr('stroke-width', 1.5)
      .style('filter',    d => d.suspicious ? 'url(#gr)' : 'url(#gc)');

    /* Label */
    nodeSel.append('text')
      .attr('dy', d => (d.suspicious ? 13 : 9) + 13)
      .attr('text-anchor', 'middle')
      .attr('font-size', 8.5)
      .attr('fill', 'rgba(255,255,255,.5)')
      .attr('font-family', '"JetBrains Mono", monospace')
      .attr('pointer-events', 'none')
      .text(d => d.id.length > 10 ? d.id.slice(0, 10) + '…' : d.id);

    svg.on('click', () => setSel(null));

    /* Simulation */
    const sim = d3.forceSimulation(nodes)
      .force('link',    d3.forceLink(links).id(d => d.id).distance(95).strength(0.3))
      .force('charge',  d3.forceManyBody().strength(-280))
      .force('center',  d3.forceCenter(0, 0))
      .force('collide', d3.forceCollide(26))
      .force('x',       d3.forceX(0).strength(0.03))
      .force('y',       d3.forceY(0).strength(0.03))
      .on('tick', () => {
        linkSel
          .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
          .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
        edgeLblSel
          .attr('x', d => (d.source.x + d.target.x) / 2)
          .attr('y', d => (d.source.y + d.target.y) / 2 - 4);
        nodeSel.attr('transform', d => `translate(${d.x},${d.y})`);
      });

    simRef.current = sim;
    return () => { sim.stop(); };
  }, [data, filter, dims]);

  /* ── Zoom helpers ── */
  const zoomBy = (factor) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(300)
      .call(zoomRef.current.scaleBy, factor);
  };
  const resetView = () => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(450)
      .call(zoomRef.current.transform,
        d3.zoomIdentity.translate(dims.w / 2, dims.h / 2).scale(0.55));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center',
                     justifyContent: 'space-between', flexShrink: 0, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: '#fff',
                        fontFamily: 'Space Grotesk, sans-serif' }}>Transaction Network</h1>
          <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
            Live money-flow graph · Drag nodes · Scroll to zoom · Click for details
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {[
            { color: 'var(--red)',  glow: 'rgba(239,68,68,.5)',  label: `Suspicious (${stats.suspicious})` },
            { color: 'var(--cyan)', glow: 'rgba(0,212,255,.5)',  label: `Normal (${stats.nodes - stats.suspicious})` },
          ].map(b => (
            <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: b.color,
                             boxShadow: `0 0 8px ${b.glow}` }} />
              <span style={{ fontSize: 12, color: 'var(--text-2)' }}>{b.label}</span>
            </div>
          ))}
          <div className="badge badge-cyan" style={{ fontSize: 11 }}>{stats.edges} edges</div>
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: .95 }}
            onClick={fetchData}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 13px',
                     borderRadius: 9, border: '1px solid var(--border)',
                     background: 'rgba(255,255,255,.04)', color: 'var(--text-2)',
                     cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
            <RefreshCw size={13} /> Refresh
          </motion.button>
        </div>
      </div>

      {/* ── Filter + search bar ── */}
      <div style={{ display: 'flex', gap: 8, flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
        {[
          { key: 'ALL',        label: 'All Nodes',  col: 'var(--cyan)'  },
          { key: 'SUSPICIOUS', label: 'Suspicious', col: 'var(--red)'   },
          { key: 'NORMAL',     label: 'Normal',     col: 'var(--green)' },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding: '8px 16px', borderRadius: 9, fontSize: 12,
                      fontWeight: 700, cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif',
                      background: filter === f.key ? `${f.col}18` : 'rgba(255,255,255,.03)',
                      color: filter === f.key ? f.col : 'var(--text-3)',
                      border: `1px solid ${filter === f.key ? `${f.col}40` : 'var(--border)'}` }}>
            {f.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', position: 'relative' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%',
                                      transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
                 placeholder="Highlight account…" className="input"
                 style={{ paddingLeft: 32, paddingTop: 9, paddingBottom: 9,
                           fontSize: 12, width: 200 }} />
        </div>
      </div>

      {/* ── Canvas ── */}
      <div
        ref={wrapRef}
        className="glass"
        style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 480 }}
      >
        {/* Loading */}
        {loading && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex',
                         alignItems: 'center', justifyContent: 'center',
                         flexDirection: 'column', gap: 14, zIndex: 10 }}>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              style={{ width: 44, height: 44, border: '2px solid rgba(0,212,255,.2)',
                       borderTopColor: 'var(--cyan)', borderRadius: '50%' }} />
            <p style={{ fontSize: 13, color: 'var(--text-3)' }}>
              Building transaction network…
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex',
                         alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
            <AlertTriangle size={36} style={{ color: 'var(--red)' }} />
            <p style={{ fontSize: 14, color: 'var(--red)', fontWeight: 600 }}>{error}</p>
            <motion.button whileHover={{ scale: 1.03 }} onClick={fetchData}
              className="btn-cyan" style={{ padding: '10px 22px', fontSize: 13 }}>
              Retry
            </motion.button>
          </div>
        )}

        {/* SVG — always in DOM so ref is valid */}
        <svg
          ref={svgRef}
          style={{ width: '100%', height: '100%',
                   display: loading || error ? 'none' : 'block' }}
        />

        {/* Zoom controls */}
        {!loading && !error && (
          <div style={{ position: 'absolute', bottom: 16, left: 16,
                         display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { Icon: ZoomIn,    fn: () => zoomBy(1.4),  tip: 'Zoom in'  },
              { Icon: ZoomOut,   fn: () => zoomBy(0.72), tip: 'Zoom out' },
              { Icon: Maximize2, fn: resetView,           tip: 'Fit'      },
            ].map(({ Icon, fn, tip }) => (
              <motion.button key={tip} whileHover={{ scale: 1.1 }} whileTap={{ scale: .9 }}
                onClick={fn} title={tip}
                style={{ width: 34, height: 34, borderRadius: 9,
                          border: '1px solid var(--border)',
                          background: 'rgba(7,12,24,.9)', backdropFilter: 'blur(12px)',
                          color: 'var(--text-2)', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={15} />
              </motion.button>
            ))}
          </div>
        )}

        {/* Hint */}
        {!loading && !error && (
          <div style={{ position: 'absolute', bottom: 16, right: 16, fontSize: 11,
                         color: 'var(--text-4)', fontFamily: 'JetBrains Mono, monospace' }}>
            {stats.nodes} nodes · {stats.edges} edges
          </div>
        )}

        {/* ── Node detail panel ── */}
        <AnimatePresence>
          {sel && (
            <motion.div
              key="detail-panel"
              initial={{ opacity: 0, x: 22, scale: .93 }}
              animate={{ opacity: 1, x: 0,  scale: 1 }}
              exit={{    opacity: 0, x: 22, scale: .93 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
              className="glass"
              style={{
                position: 'absolute', top: 16, right: 16, width: 288, padding: 22,
                borderColor: sel.suspicious ? 'rgba(239,68,68,.45)' : 'rgba(0,212,255,.3)',
                boxShadow: sel.suspicious
                  ? '0 8px 40px rgba(239,68,68,.15)'
                  : '0 8px 40px rgba(0,212,255,.1)',
                zIndex: 20,
              }}
            >
              {/* Panel header */}
              <div style={{ display: 'flex', alignItems: 'flex-start',
                             justifyContent: 'space-between', marginBottom: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: 11, flexShrink: 0,
                    background: sel.suspicious ? 'rgba(239,68,68,.15)' : 'rgba(0,212,255,.12)',
                    border: `1px solid ${sel.suspicious ? 'rgba(239,68,68,.4)' : 'rgba(0,212,255,.35)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {sel.suspicious
                      ? <AlertTriangle size={18} style={{ color: 'var(--red)' }} />
                      : <Activity      size={18} style={{ color: 'var(--cyan)' }} />}
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#fff',
                                   fontFamily: 'JetBrains Mono, monospace',
                                   wordBreak: 'break-all', maxWidth: 160 }}>
                      {sel.id}
                    </div>
                    <div style={{ fontSize: 11, marginTop: 3, fontWeight: 700,
                                   color: sel.suspicious ? 'var(--red)' : 'var(--green)' }}>
                      {sel.suspicious ? '⚠ SUSPICIOUS' : '✓ Normal'}
                    </div>
                  </div>
                </div>
                <button onClick={() => setSel(null)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer',
                            color: 'var(--text-3)', padding: 2 }}>
                  <X size={15} />
                </button>
              </div>

              {/* Stats */}
              {[
                { label: 'Risk Score',
                  val: `${((sel.risk_score || 0) * 100).toFixed(1)}%`,
                  col: (sel.risk_score || 0) > 0.7 ? 'var(--red)'
                     : (sel.risk_score || 0) > 0.4 ? 'var(--amber)' : 'var(--green)' },
                { label: 'Transactions',  val: sel.transaction_count ?? '—', col: '#fff' },
                { label: 'Fraud Events',  val: sel.fraud_count ?? 0,
                  col: (sel.fraud_count || 0) > 0 ? 'var(--red)' : 'var(--green)' },
                { label: 'Total Volume',
                  val: `$${((sel.total_amount || 0))
                    .toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
                  col: '#fff' },
              ].map(r => (
                <div key={r.label}
                  style={{ display: 'flex', justifyContent: 'space-between',
                             fontSize: 13, marginBottom: 11, alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-3)' }}>{r.label}</span>
                  <span style={{ fontWeight: 800, color: r.col,
                                 fontFamily: 'Space Grotesk, sans-serif' }}>{r.val}</span>
                </div>
              ))}

              {/* Risk bar */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ width: '100%', height: 5, borderRadius: 999,
                               background: 'rgba(255,255,255,.06)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(sel.risk_score || 0) * 100}%` }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    style={{ height: 5, borderRadius: 999,
                             background: (sel.risk_score || 0) > 0.7
                               ? 'linear-gradient(90deg,var(--red),#dc2626)'
                               : (sel.risk_score || 0) > 0.4
                               ? 'linear-gradient(90deg,var(--amber),#d97706)'
                               : 'linear-gradient(90deg,var(--green),#059669)' }} />
                </div>
              </div>

              {sel.suspicious && (
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                  style={{ padding: '10px 13px', borderRadius: 9, fontSize: 11,
                            background: 'rgba(239,68,68,.08)',
                            border: '1px solid rgba(239,68,68,.22)',
                            color: 'var(--red)', lineHeight: 1.5 }}>
                  ⚠ Flagged for suspicious patterns. Immediate review recommended.
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}