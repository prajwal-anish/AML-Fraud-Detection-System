import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LayoutDashboard, Network, ArrowRightLeft, Bell, Brain, Shield, LogOut, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const NAV = [
  { to:'/',             icon:LayoutDashboard, label:'Dashboard' },
  { to:'/network',      icon:Network,         label:'Network Graph' },
  { to:'/transactions', icon:ArrowRightLeft,  label:'Transactions' },
  { to:'/alerts',       icon:Bell,            label:'Live Alerts' },
  { to:'/shap',         icon:Brain,           label:'AI Explainer' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 224 }}
      transition={{ duration: .28, ease: 'easeInOut' }}
      style={{
        background:'linear-gradient(180deg,var(--bg-1) 0%,var(--bg-0) 100%)',
        borderRight:'1px solid var(--border)',
        display:'flex', flexDirection:'column', overflow:'hidden',
        position:'relative', flexShrink:0,
      }}
    >
      {/* Logo */}
      <div style={{ padding:'20px 16px 16px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:12 }}>
        <motion.div
          animate={{ boxShadow:['0 0 12px rgba(0,212,255,.4)','0 0 28px rgba(0,212,255,.7)','0 0 12px rgba(0,212,255,.4)'] }}
          transition={{ duration:2.5, repeat:Infinity }}
          style={{ width:36, height:36, borderRadius:10, background:'linear-gradient(135deg,var(--cyan),var(--purple))',
                   display:'flex',alignItems:'center',justifyContent:'center', flexShrink:0 }}
        >
          <Shield size={18} color="#04060f" />
        </motion.div>
        {!collapsed && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.1}}>
            <div style={{ fontSize:13, fontWeight:800, color:'#fff', fontFamily:'Space Grotesk,sans-serif', lineHeight:1 }}>AML Risk</div>
            <div style={{ fontSize:10, color:'var(--cyan)', marginTop:2, fontWeight:500 }}>Analytics Platform</div>
          </motion.div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex:1, padding:'12px 8px', display:'flex', flexDirection:'column', gap:2 }}>
        {NAV.map(({ to, icon:Icon, label }) => (
          <NavLink key={to} to={to} end={to==='/'}>
            {({ isActive }) => (
              <motion.div
                whileHover={{ x:2 }}
                className={isActive ? 'nav-active' : ''}
                style={{
                  display:'flex', alignItems:'center', gap:10,
                  padding:'10px 12px', borderRadius:10, cursor:'pointer',
                  transition:'all .2s',
                  background: isActive ? undefined : 'transparent',
                  borderLeft: isActive ? undefined : '2px solid transparent',
                  color: isActive ? 'var(--cyan)' : 'var(--text-3)',
                }}
                onMouseEnter={e => { if(!isActive) e.currentTarget.style.background='rgba(255,255,255,.04)'; }}
                onMouseLeave={e => { if(!isActive) e.currentTarget.style.background='transparent'; }}
              >
                <Icon size={17} style={{ color: isActive ? 'var(--cyan)' : 'var(--text-3)', flexShrink:0 }} />
                {!collapsed && (
                  <motion.span initial={{opacity:0}} animate={{opacity:1}}
                    style={{ fontSize:13, fontWeight: isActive ? 600 : 500, whiteSpace:'nowrap' }}>
                    {label}
                  </motion.span>
                )}
                {isActive && !collapsed && <ChevronRight size={12} style={{ marginLeft:'auto', color:'var(--cyan)' }} />}
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div style={{ padding:8, borderTop:'1px solid var(--border)' }}>
        {!collapsed && (
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px', marginBottom:4 }}>
            <div style={{ width:30, height:30, borderRadius:'50%', background:'linear-gradient(135deg,rgba(0,212,255,.15),rgba(168,85,247,.15))',
                          border:'1px solid rgba(0,212,255,.3)', display:'flex', alignItems:'center', justifyContent:'center',
                          fontSize:12, fontWeight:800, color:'var(--cyan)', flexShrink:0 }}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize:12, fontWeight:600, color:'#fff' }}>{user?.name || user?.username}</div>
              <div style={{ fontSize:10, color:'var(--cyan)', textTransform:'capitalize' }}>{user?.role}</div>
            </div>
          </div>
        )}
        <motion.button
          whileHover={{ scale:1.02 }} whileTap={{ scale:.98 }}
          onClick={() => { logout(); navigate('/login'); }}
          style={{
            width:'100%', display:'flex', alignItems:'center', justifyContent: collapsed ? 'center' : 'flex-start',
            gap:8, padding:'9px 12px', borderRadius:10, border:'none', cursor:'pointer',
            background:'rgba(239,68,68,.1)', color:'var(--red)', fontSize:13, fontWeight:600,
          }}
        >
          <LogOut size={15} />
          {!collapsed && <span>Sign Out</span>}
        </motion.button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(c => !c)}
        style={{ position:'absolute', top:22, right:-10, width:20, height:20, borderRadius:'50%',
                 background:'var(--bg-2)', border:'1px solid var(--border)', color:'var(--text-3)',
                 display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}
      >
        <ChevronRight size={11} style={{ transform: collapsed ? 'none' : 'rotate(180deg)', transition:'.3s' }} />
      </button>
    </motion.aside>
  );
}