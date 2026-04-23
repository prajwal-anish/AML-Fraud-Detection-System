import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Sidebar';
import TopBar  from './components/TopBar';
import Login        from './pages/Login';
import Dashboard    from './pages/Dashboard';
import NetworkGraph from './pages/NetworkGraph';
import Transactions from './pages/Transactions';
import Alerts       from './pages/Alerts';
import ShapExplainer from './pages/ShapExplainer';

function Shell({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'var(--bg-0)' }}>
      <div className="scan-line" />
      <Sidebar />
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        <TopBar />
        <main style={{ flex:1, overflowY:'auto', padding:'24px' }} className="grid-bg">
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/"            element={<Shell><Dashboard /></Shell>} />
          <Route path="/network"     element={<Shell><NetworkGraph /></Shell>} />
          <Route path="/transactions" element={<Shell><Transactions /></Shell>} />
          <Route path="/alerts"      element={<Shell><Alerts /></Shell>} />
          <Route path="/shap"        element={<Shell><ShapExplainer /></Shell>} />
          <Route path="*"            element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;