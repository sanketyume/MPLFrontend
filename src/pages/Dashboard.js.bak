import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { LayoutDashboard, Package, BarChart3, FileText, Shield, User, Clock } from 'lucide-react';

function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    fetchStats();
    
    // WebSocket is disabled - backend doesn't support real-time updates yet
    // Dashboard will work with periodic polling instead
    
    return () => {
      // Cleanup
    };
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats', error);
    }
  };

  return (
    <div className="page-container" data-testid="dashboard-page">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item active" data-testid="nav-dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link to="/work-orders" className="nav-item" data-testid="nav-work-orders">
            <Package size={20} />
            Work Orders
          </Link>
          <Link to="/direct-start-packing" className="nav-item" data-testid="nav-start-packing-direct">
            <Package size={20} />
            Start Packing
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to="/packing-styles" className="nav-item" data-testid="nav-packing-styles">
              <FileText size={20} />
              Packing Styles
            </Link>
          )}
          {(user?.role === 'MANAGER' || user?.role === 'ADMIN') && (
            <Link to="/manager-dashboard" className="nav-item" data-testid="nav-manager-dashboard">
              <BarChart3 size={20} />
              Manager Dashboard
            </Link>
          )}
          <Link to="/reports" className="nav-item" data-testid="nav-reports">
            <FileText size={20} />
            Reports
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to="/user-administration" className="nav-item" data-testid="nav-user-admin">
              <Shield size={20} />
              User Administration
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/shift-settings" className="nav-item" data-testid="nav-shift-settings">
              <Clock size={20} />
              Shift Settings
            </Link>
          )}
          <Link to="/profile" className="nav-item" data-testid="nav-profile">
            <User size={20} />
            Profile
          </Link>
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div className="user-details">
              <h4>{user?.full_name}</h4>
              <p>{user?.role}</p>
            </div>
          </div>
          <button onClick={logout} className="logout-btn" data-testid="logout-btn">Logout</button>
        </div>
      </div>
      <div className="main-content">
        <div className="content-header">
          <h1>Dashboard</h1>
        </div>
        <div className="content-body">
          <div className="stats-grid">
            <div className="stat-card" data-testid="stat-total-coils">
              <div className="stat-card-header">
                <span className="stat-card-title">Total Coils</span>
                <div className="stat-card-icon" style={{ background: '#DBEAFE' }}>
                  <Package size={20} color="#1E40AF" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.total_coils || 0}</div>
            </div>
            <div className="stat-card" data-testid="stat-completed-today">
              <div className="stat-card-header">
                <span className="stat-card-title">Completed Today</span>
                <div className="stat-card-icon" style={{ background: '#D1FAE5' }}>
                  <Package size={20} color="#065F46" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.completed_today || 0}</div>
            </div>
            <div className="stat-card" data-testid="stat-in-progress">
              <div className="stat-card-header">
                <span className="stat-card-title">In Progress</span>
                <div className="stat-card-icon" style={{ background: '#FEF3C7' }}>
                  <Package size={20} color="#92400E" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.in_progress || 0}</div>
            </div>
            <div className="stat-card" data-testid="stat-avg-pack-time">
              <div className="stat-card-header">
                <span className="stat-card-title">Avg Pack Time</span>
                <div className="stat-card-icon" style={{ background: '#E0E7FF' }}>
                  <BarChart3 size={20} color="#3730A3" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.avg_pack_time_minutes?.toFixed(1) || 0}<span style={{ fontSize: '1rem', color: '#64748B' }}>min</span></div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 600 }}>Packing Lines</h2>
            <div className="stats-grid">
              {['MPL1', 'MPL2', 'MPL3'].map((mpl) => (
                <div key={mpl} className="mpl-card" onClick={() => navigate(`/mpl/${mpl}`)} style={{ cursor: 'pointer' }} data-testid={`mpl-card-${mpl}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#4A90E2' }}>{mpl}</h3>
                    <div className="badge badge-primary">
                      {stats?.mpl_stats?.[mpl]?.in_progress || 0} Active
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', fontSize: '0.875rem', color: '#64748B' }}>
                    <div>
                      <strong style={{ color: '#10B981' }}>{stats?.mpl_stats?.[mpl]?.completed || 0}</strong> Completed
                    </div>
                  </div>
                  <button className="btn btn-primary" style={{ marginTop: '1rem', width: '100%' }}>View Stations</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .mpl-card {
          background: white;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          transition: box-shadow 0.2s, transform 0.2s;
        }
        .mpl-card:hover {
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          transform: translateY(-2px);
        }
      `}</style>
    </div>
  );
}

export default Dashboard;