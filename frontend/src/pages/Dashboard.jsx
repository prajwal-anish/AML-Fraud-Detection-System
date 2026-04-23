import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { dashAPI } from '../api';
import { Activity, AlertTriangle, TrendingUp, Users, Zap, Brain, Globe, Clock } from 'lucide-react';

// Animated counter
function Counter({ to, prefix='', suffix='', dec=0, dur=1100 }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let s = 0, step = parseFloat(to) / (dur / 16);
    const t = setInterval(() => {
      s += step;
      if (s >= parseFloat(to)) { setVal(parseFloat(to)); clearInterval(t); }
      else setVal(s);
    }, 16);
    return () => clearInterval(t);
  }, [to]);
  return <>{prefix}{dec ? val.toFixed(dec) : Math.floor(val).toLocaleString()}{suffix}</>;
}

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass" style={{ padding:'10px 14px', border:'1px solid rgba(0,212,255,.3)', fontSize:12 }}>
      <p style={{ color:'#fff', fontWeight:600, marginBottom:4 }}>{label}</p>
      {payload.map((p,i) => <p key={i} style={{ color:p.color }}>{p.name}: {typeof p.value==='number' ? p.value.toLocaleString() : p.value}</p>)}
    </div>
  );
};

const KPIS = [
  { key:'total_transactions',  label:'Total Transactions',    icon:Activity,      color:'var(--cyan)',   suf:'' },
  { key:'flagged_transactions', label:'Flagged Transactions', icon:AlertTriangle, color:'var(--red)',    suf:'' },
  { key:'fraud_percentage',    label:'Fraud Rate',            icon:TrendingUp,    color:'var(--amber)',  suf:'%', dec:2 },
  { key:'high_risk_accounts',  label:'High-Risk Accounts',   icon:Users,         color:'var(--purple)', suf:'' },
  { key:'alerts_today',        label:'Alerts Today',          icon:Zap,           color:'var(--pink)',   suf:'' },
  { key:'model_accuracy',      label:'Model Accuracy',        icon:Brain,         color:'var(--green)',  suf:'%', dec:1 },
  { key:'countries_monitored', label:'Countries Monitored',  icon:Globe,         color:'var(--cyan)',   suf:'' },
  { key:'transactions_per_hour', label:'Txn / Hour (avg)',   icon:Clock,         color:'var(--amber)',  suf:'', dec:1 },
];

const PIE_COLORS = ['var(--cyan)','var(--purple)','var(--pink)','var(--green)','var(--amber)'];

export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [k, c] = await Promise.all([dashAPI.kpis(), dashAPI.charts()]);
        setKpis(k.data); setCharts(c.data);
      } catch(e) { console.error(e); } finally { setLoading(false); }
    };
    load();
    const iv = setInterval(load, 30000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:900, color:'#fff', fontFamily:'Space Grotesk,sans-serif' }}>Risk Dashboard</h1>
          <p style={{ fontSize:13, color:'var(--text-3)', marginTop:4 }}>Real-time AML monitoring & analytics</p>
        </div>
        <div className="badge badge-cyan" style={{ fontSize:11, padding:'6px 12px' }}>
          <div className="pulse-dot" style={{ width:6,height:6,borderRadius:'50%',background:'var(--cyan)',display:'inline-block',marginRight:6 }} />
          LIVE DATA
        </div>
      </div>

      {/* KPI Grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
        {KPIS.map(({ key, label, icon:Icon, color, suf, dec }, i) => (
          <motion.div key={key}
            initial={{ opacity:0, y:16 }}
            animate={{ opacity:1, y:0 }}
            transition={{ delay: i * 0.07 }}
            whileHover={{ y:-3, boxShadow:`0 12px 32px ${color}18` }}
            className="glass"
            style={{ padding:20, position:'relative', overflow:'hidden',
                     borderColor: loading ? 'var(--border)' : `${color}40` }}
          >
            <div style={{ position:'absolute', top:0, right:0, width:80, height:80, borderRadius:'50%',
                          background:color, opacity:.04, filter:'blur(20px)', transform:'translate(20px,-20px)' }} />
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
              <div style={{ width:36,height:36,borderRadius:10,background:`${color}18`,
                            border:`1px solid ${color}30`,display:'flex',alignItems:'center',justifyContent:'center' }}>
                <Icon size={16} style={{ color }} />
              </div>
              <TrendingUp size={12} style={{ color:'var(--green)' }} />
            </div>
            <div style={{ fontSize:24, fontWeight:900, color:'#fff', fontFamily:'Space Grotesk,sans-serif', letterSpacing:'-.02em' }}>
              {loading ? <div className="shimmer" style={{ height:28, width:80 }} />
                       : <Counter to={kpis?.[key] ?? 0} suffix={suf} dec={dec||0} />}
            </div>
            <div style={{ fontSize:11, color:'var(--text-3)', marginTop:4, fontWeight:500 }}>{label}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:14 }}>
        {/* Area chart */}
        <motion.div initial={{opacity:0,x:-16}} animate={{opacity:1,x:0}} transition={{delay:.3}} className="glass" style={{padding:22}}>
          <div style={{ marginBottom:16 }}>
            <h3 style={{ fontSize:14, fontWeight:700, color:'#fff', fontFamily:'Space Grotesk,sans-serif' }}>Transaction Volume</h3>
            <p style={{ fontSize:12, color:'var(--text-3)', marginTop:3 }}>Normal vs Suspicious — 30 days</p>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={charts?.daily_volumes || []}>
              <defs>
                <linearGradient id="gNorm" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--cyan)"  stopOpacity={.28}/>
                  <stop offset="95%" stopColor="var(--cyan)"  stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gSusp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--red)"   stopOpacity={.38}/>
                  <stop offset="95%" stopColor="var(--red)"   stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
              <XAxis dataKey="date" tick={{fill:'var(--text-3)',fontSize:10}} tickLine={false} axisLine={false}
                     tickFormatter={v=>v.slice(5)} interval={6} />
              <YAxis tick={{fill:'var(--text-3)',fontSize:10}} tickLine={false} axisLine={false} />
              <Tooltip content={<TT />} />
              <Area type="monotone" dataKey="normal"     name="Normal"     stroke="var(--cyan)" strokeWidth={2} fill="url(#gNorm)" />
              <Area type="monotone" dataKey="suspicious" name="Suspicious" stroke="var(--red)"  strokeWidth={2} fill="url(#gSusp)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Pie chart */}
        <motion.div initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} transition={{delay:.35}} className="glass" style={{padding:22}}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'#fff', fontFamily:'Space Grotesk,sans-serif', marginBottom:4 }}>Payment Methods</h3>
          <p style={{ fontSize:12, color:'var(--text-3)', marginBottom:16 }}>Channel distribution</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={charts?.payment_distribution||[]} cx="50%" cy="50%"
                   innerRadius={48} outerRadius={70} dataKey="value" paddingAngle={3}>
                {(charts?.payment_distribution||[]).map((_,i)=>(
                  <Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<TT />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display:'flex', flexDirection:'column', gap:5, marginTop:8 }}>
            {(charts?.payment_distribution||[]).map((d,i)=>(
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, fontSize:11 }}>
                <div style={{ width:8,height:8,borderRadius:2,background:PIE_COLORS[i%PIE_COLORS.length],flexShrink:0 }}/>
                <span style={{ color:'var(--text-2)' }}>{d.name}</span>
                <span style={{ color:'var(--text-3)', marginLeft:'auto' }}>{d.value}%</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
        {/* Risk Distribution Bar */}
        <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.4}} className="glass" style={{padding:22}}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'#fff', fontFamily:'Space Grotesk,sans-serif', marginBottom:4 }}>Risk Score Distribution</h3>
          <p style={{ fontSize:12, color:'var(--text-3)', marginBottom:16 }}>Transaction count by risk bracket</p>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={charts?.risk_distribution||[]} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" vertical={false}/>
              <XAxis dataKey="label" tick={{fill:'var(--text-3)',fontSize:10}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fill:'var(--text-3)',fontSize:10}} tickLine={false} axisLine={false}/>
              <Tooltip content={<TT/>}/>
              <Bar dataKey="count" name="Transactions" radius={[5,5,0,0]}>
                {(charts?.risk_distribution||[]).map((_,i)=>{
                  const c=['var(--green)','var(--cyan)','var(--amber)','var(--red)','#7c3aed'];
                  return <Cell key={i} fill={c[i]}/>;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Hourly Pattern */}
        <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.45}} className="glass" style={{padding:22}}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'#fff', fontFamily:'Space Grotesk,sans-serif', marginBottom:4 }}>Hourly Activity Pattern</h3>
          <p style={{ fontSize:12, color:'var(--text-3)', marginBottom:16 }}>Transaction frequency by hour of day</p>
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={charts?.hourly_pattern||[]}>
              <defs>
                <linearGradient id="gHour" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="var(--purple)" stopOpacity={.38}/>
                  <stop offset="95%" stopColor="var(--purple)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)"/>
              <XAxis dataKey="hour" tick={{fill:'var(--text-3)',fontSize:9}} tickLine={false} axisLine={false} interval={3}/>
              <YAxis tick={{fill:'var(--text-3)',fontSize:10}} tickLine={false} axisLine={false}/>
              <Tooltip content={<TT/>}/>
              <Area type="monotone" dataKey="count" name="Transactions" stroke="var(--purple)" strokeWidth={2} fill="url(#gHour)"/>
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
}