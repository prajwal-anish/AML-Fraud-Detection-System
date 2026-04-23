import { useState, useEffect } from 'react';
import { Wifi, WifiOff, Clock } from 'lucide-react';

export default function TopBar() {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);

  return (
    <header style={{
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'10px 24px', background:'rgba(7,12,24,.85)',
      backdropFilter:'blur(20px)', borderBottom:'1px solid var(--border)', flexShrink:0,
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <div className="pulse-dot" style={{ width:7, height:7, borderRadius:'50%', background:'var(--green)' }} />
        <span style={{ fontSize:12, color:'var(--text-3)' }}>System: <span style={{ color:'var(--green)' }}>Operational</span></span>
        <span className="badge badge-cyan" style={{ fontSize:10 }}>⚡ Live Monitoring</span>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:16, fontSize:12 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6, color:'var(--green)' }}>
          <Wifi size={13} /><span>Stream Active</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:5, color:'var(--text-3)', fontFamily:'JetBrains Mono,monospace' }}>
          <Clock size={12} />{time.toLocaleTimeString()}
        </div>
      </div>
    </header>
  );
}