import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Eye, EyeOff, Lock, User, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const [un, setUn] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = async e => {
    e.preventDefault(); setLoading(true); setErr('');
    try { await login(un, pw); nav('/'); }
    catch (e) { setErr(e.response?.data?.detail || 'Authentication failed'); }
    finally { setLoading(false); }
  };

  const quick = role => {
    if (role === 'admin')    { setUn('admin');   setPw('admin123'); }
    else                     { setUn('analyst'); setPw('analyst123'); }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
                  background:'var(--bg-0)', position:'relative', overflow:'hidden' }} className="grid-bg">

      {/* Ambient orbs */}
      {[
        { x:'18%', y:'22%', color:'var(--cyan)',   size:420, delay:0 },
        { x:'75%', y:'68%', color:'var(--purple)', size:380, delay:2 },
        { x:'60%', y:'15%', color:'var(--pink)',   size:280, delay:4 },
      ].map((o, i) => (
        <motion.div key={i}
          animate={{ scale:[1,1.15,1], opacity:[0.06,0.12,0.06] }}
          transition={{ duration:6+i*2, repeat:Infinity, delay:o.delay }}
          style={{ position:'absolute', left:o.x, top:o.y, width:o.size, height:o.size,
                   borderRadius:'50%', background:`radial-gradient(circle,${o.color},transparent)`,
                   filter:'blur(70px)', pointerEvents:'none', transform:'translate(-50%,-50%)' }} />
      ))}

      <motion.div
        initial={{ opacity:0, y:32, scale:.96 }}
        animate={{ opacity:1, y:0, scale:1 }}
        transition={{ duration:.55, ease:'easeOut' }}
        style={{ width:'100%', maxWidth:420, margin:'0 20px', position:'relative', zIndex:10 }}
      >
        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:36 }}>
          <motion.div
            animate={{ boxShadow:['0 0 20px rgba(0,212,255,.4)','0 0 50px rgba(0,212,255,.8)','0 0 20px rgba(0,212,255,.4)'] }}
            transition={{ duration:2.4, repeat:Infinity }}
            style={{ width:80, height:80, borderRadius:22, background:'linear-gradient(135deg,var(--cyan),var(--purple))',
                     display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px' }}
          >
            <Shield size={36} color="#04060f" />
          </motion.div>
          <h1 style={{ fontSize:28, fontWeight:900, color:'#fff', fontFamily:'Space Grotesk,sans-serif', letterSpacing:'-.02em' }}>
            AML <span className="grad-text">Risk Analytics</span>
          </h1>
          <p style={{ fontSize:13, color:'var(--text-3)', marginTop:6 }}>Advanced Anti-Money Laundering Platform</p>
        </div>

        {/* Card */}
        <div className="glass" style={{ padding:36 }}>
          <form onSubmit={submit}>
            {/* Username */}
            <div style={{ marginBottom:18 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'var(--text-3)',
                              textTransform:'uppercase', letterSpacing:'.09em', marginBottom:8,
                              fontFamily:'Space Grotesk,sans-serif' }}>Username</label>
              <div style={{ position:'relative' }}>
                <User size={15} style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'var(--text-3)' }} />
                <input value={un} onChange={e=>setUn(e.target.value)} placeholder="Enter username"
                       className="input" style={{ padding:'12px 14px 12px 40px', fontSize:14 }} required />
              </div>
            </div>
            {/* Password */}
            <div style={{ marginBottom:22 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'var(--text-3)',
                              textTransform:'uppercase', letterSpacing:'.09em', marginBottom:8,
                              fontFamily:'Space Grotesk,sans-serif' }}>Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={15} style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'var(--text-3)' }} />
                <input type={show?'text':'password'} value={pw} onChange={e=>setPw(e.target.value)}
                       placeholder="Enter password" className="input"
                       style={{ padding:'12px 42px 12px 40px', fontSize:14 }} required />
                <button type="button" onClick={()=>setShow(s=>!s)}
                        style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)',
                                 background:'none', border:'none', cursor:'pointer', color:'var(--text-3)' }}>
                  {show ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </div>

            {err && (
              <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}}
                style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', borderRadius:10,
                         background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)',
                         color:'var(--red)', fontSize:13, marginBottom:18 }}>
                <AlertTriangle size={14}/>{err}
              </motion.div>
            )}

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale:1.015, boxShadow:'0 10px 32px rgba(0,212,255,.45)' }}
              whileTap={{ scale:.98 }}
              className="btn-cyan"
              style={{ width:'100%', padding:'13px', fontSize:14, letterSpacing:'.06em',
                       opacity: loading ? .65 : 1, display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}
            >
              {loading
                ? <><div style={{ width:16,height:16,border:'2px solid currentColor',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 1s linear infinite' }}/>Authenticating…</>
                : 'ACCESS PLATFORM →'
              }
            </motion.button>
          </form>

          {/* Quick access */}
          <div style={{ marginTop:24, paddingTop:20, borderTop:'1px solid var(--border)' }}>
            <p style={{ fontSize:11, color:'var(--text-4)', textAlign:'center', marginBottom:10, fontWeight:600, textTransform:'uppercase', letterSpacing:'.06em' }}>
              Demo Credentials
            </p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {[
                { role:'admin',   label:'👤 Admin',   color:'var(--cyan)',   bg:'rgba(0,212,255,.08)', border:'rgba(0,212,255,.2)' },
                { role:'analyst', label:'🔍 Analyst', color:'var(--purple)', bg:'rgba(168,85,247,.08)', border:'rgba(168,85,247,.2)' },
              ].map(b => (
                <motion.button key={b.role} whileHover={{scale:1.03}} whileTap={{scale:.97}}
                  onClick={()=>quick(b.role)}
                  style={{ padding:'9px', borderRadius:8, border:`1px solid ${b.border}`,
                           background:b.bg, color:b.color, fontSize:12, fontWeight:700,
                           cursor:'pointer', fontFamily:'Space Grotesk,sans-serif' }}>
                  {b.label}
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}