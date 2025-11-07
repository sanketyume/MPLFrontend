import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { LayoutDashboard, Package, BarChart3, FileText, TrendingUp, Users, Clock, AlertTriangle, Shield, User } from 'lucide-react';

function ManagerDashboard() {
  const { user, logout } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    fetchStats();
    
    // WebSocket disabled - backend doesn't support real-time updates yet
    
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
    <div className="page-container" data-testid="manager-dashboard-page">
      <div className="main-content">
        <div className="content-header">
          <h1>Manager Dashboard</h1>
        </div>
        <div className="content-body">
          <div className="stats-grid">
            <div className="stat-card" data-testid="kpi-utilization">
              <div className="stat-card-header">
                <span className="stat-card-title">Station Utilization</span>
                <div className="stat-card-icon" style={{ background: '#DBEAFE' }}>
                  <TrendingUp size={20} color="#1E40AF" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.utilization_percentage?.toFixed(1) || 0}%</div>
              <div className="stat-card-footer">Across all 60 stations</div>
            </div>
            <div className="stat-card" data-testid="kpi-throughput">
              <div className="stat-card-header">
                <span className="stat-card-title">Today's Throughput</span>
                <div className="stat-card-icon" style={{ background: '#D1FAE5' }}>
                  <Package size={20} color="#065F46" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.completed_today || 0}</div>
              <div className="stat-card-footer">Coils completed today</div>
            </div>
            <div className="stat-card" data-testid="kpi-avg-time">
              <div className="stat-card-header">
                <span className="stat-card-title">Avg Pack Time</span>
                <div className="stat-card-icon" style={{ background: '#FEF3C7' }}>
                  <Clock size={20} color="#92400E" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.avg_pack_time_minutes?.toFixed(0) || 0}<span style={{ fontSize: '1rem' }}>min</span></div>
              <div className="stat-card-footer">Per coil average</div>
            </div>
            <div className="stat-card" data-testid="kpi-in-progress">
              <div className="stat-card-header">
                <span className="stat-card-title">Active Operations</span>
                <div className="stat-card-icon" style={{ background: '#E0E7FF' }}>
                  <Users size={20} color="#3730A3" />
                </div>
              </div>
              <div className="stat-card-value">{stats?.in_progress || 0}</div>
              <div className="stat-card-footer">Coils in progress</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 600 }}>Line Performance</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
              {['MPL1', 'MPL2', 'MPL3'].map((mpl) => (
                <div key={mpl} className="line-performance-card" data-testid={`line-performance-${mpl}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#4A90E2' }}>{mpl}</h3>
                  </div>
                  <div className="performance-metrics">
                    <div className="metric">
                      <div className="metric-label">In Progress</div>
                      <div className="metric-value" style={{ color: '#F59E0B' }}>{stats?.mpl_stats?.[mpl]?.in_progress || 0}</div>
                    </div>
                    <div className="metric">
                      <div className="metric-label">Completed</div>
                      <div className="metric-value" style={{ color: '#10B981' }}>{stats?.mpl_stats?.[mpl]?.completed || 0}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#F8FAFC', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '0.25rem' }}>Efficiency</div>
                    <div style={{ width: '100%', height: '8px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(((stats?.mpl_stats?.[mpl]?.completed || 0) / Math.max(stats?.total_coils, 1)) * 100, 100)}%`, height: '100%', background: '#10B981' }}></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 600 }}>Key Insights</h2>
            <div className="insights-grid">
              <div className="insight-card" data-testid="insight-utilization">
                <div className="insight-icon" style={{ background: '#DBEAFE' }}>
                  <TrendingUp size={24} color="#1E40AF" />
                </div>
                <div className="insight-content">
                  <h4>High Utilization</h4>
                  <p>Station utilization is at {stats?.utilization_percentage?.toFixed(1)}%, indicating optimal resource usage</p>
                </div>
              </div>
              <div className="insight-card" data-testid="insight-throughput">
                <div className="insight-icon" style={{ background: '#D1FAE5' }}>
                  <Package size={24} color="#065F46" />
                </div>
                <div className="insight-content">
                  <h4>Throughput Performance</h4>
                  <p>{stats?.completed_today || 0} coils completed today with avg time of {stats?.avg_pack_time_minutes?.toFixed(0)}min</p>
                </div>
              </div>
              <div className="insight-card" data-testid="insight-bottleneck">
                <div className="insight-icon" style={{ background: '#FEE2E2' }}>
                  <AlertTriangle size={24} color="#991B1B" />
                </div>
                <div className="insight-content">
                  <h4>Bottleneck Detection</h4>
                  <p>Monitor steps 16-20 for potential delays in metal jacket scanning and gross weighing</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .line-performance-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 1.5rem;
        }
        .performance-metrics {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
        }
        .metric {
          text-align: center;
        }
        .metric-label {
          font-size: 0.75rem;
          color: #64748B;
          margin-bottom: 0.5rem;
        }
        .metric-value {
          font-size: 1.5rem;
          font-weight: 700;
          font-family: 'Work Sans', sans-serif;
        }
        .insights-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1.5rem;
        }
        .insight-card {
          display: flex;
          gap: 1rem;
          padding: 1.5rem;
          background: #F8FAFC;
          border-radius: 12px;
        }
        .insight-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .insight-content h4 {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: #1E293B;
        }
        .insight-content p {
          font-size: 0.875rem;
          color: #64748B;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
}

export default ManagerDashboard;