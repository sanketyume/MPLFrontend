import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WorkOrders from './pages/WorkOrders';
import MPLLine from './pages/MPLLine';
import StartPackingWizard from './pages/StartPackingWizard';
import DirectStartPacking from './pages/DirectStartPacking';
import StationWorkflow from './pages/StationWorkflow';
import ManagerDashboard from './pages/ManagerDashboard';
import Reports from './pages/Reports';
import CoilPackingReport from './pages/CoilPackingReport';
import CustomerPackingReport from './pages/CustomerPackingReport';
import PackingStyles from './pages/PackingStyles';
import UserAdministration from './pages/UserAdministration';
import UserProfile from './pages/UserProfile';
import ShiftSettings from './pages/ShiftSettings';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import UnifiedNav from './components/UnifiedNav';
import BrandingFooter from './components/BrandingFooter';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Setup axios interceptor
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('mpl_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const AuthContext = React.createContext();

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('mpl_token');
    if (token) {
      axios.get(`${API}/auth/me`)
        .then(res => {
          setUser(res.data);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem('mpl_token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('mpl_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('mpl_token');
    setUser(null);
  };

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <div className="App">
        <BrowserRouter>
          {/* Unified Navigation - Works for both Mobile and Desktop */}
          {user && <UnifiedNav user={user} logout={logout} />}
          
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
            <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" />} />
            <Route path="/work-orders" element={user ? <WorkOrders /> : <Navigate to="/login" />} />
            <Route path="/mpl/:mplId" element={user ? <MPLLine /> : <Navigate to="/login" />} />
            <Route path="/start-packing" element={user ? <StartPackingWizard /> : <Navigate to="/login" />} />
            <Route path="/direct-start-packing" element={user ? <DirectStartPacking /> : <Navigate to="/login" />} />
            <Route path="/station/:workOrderId" element={user ? <StationWorkflow /> : <Navigate to="/login" />} />
            <Route path="/manager-dashboard" element={user ? <ManagerDashboard /> : <Navigate to="/login" />} />
            <Route path="/reports" element={user ? <Reports /> : <Navigate to="/login" />} />
            <Route path="/reports/coil-packing" element={user ? <CoilPackingReport /> : <Navigate to="/login" />} />
            <Route path="/reports/customer-packing" element={user ? <CustomerPackingReport /> : <Navigate to="/login" />} />
            <Route path="/packing-styles" element={user ? <PackingStyles /> : <Navigate to="/login" />} />
            <Route path="/user-administration" element={user?.role === 'ADMIN' ? <UserAdministration /> : <Navigate to="/" />} />
            <Route path="/shift-settings" element={user?.role === 'ADMIN' ? <ShiftSettings /> : <Navigate to="/" />} />
            <Route path="/profile" element={user ? <UserProfile /> : <Navigate to="/login" />} />
          </Routes>
          
          {/* Branding Footer - Show only when logged in */}
          {user && <BrandingFooter />}
        </BrowserRouter>
        
        {/* PWA Install Prompt */}
        <PWAInstallPrompt />
      </div>
    </AuthContext.Provider>
  );
}

export default App;