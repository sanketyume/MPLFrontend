import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';

function MPLLine() {
  const { mplId } = useParams();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stations, setStations] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    fetchStations();
    fetchWorkOrders();

    // WebSocket disabled - backend doesn't support real-time updates yet
    
    return () => {
      // Cleanup
    };
  }, [mplId]);

  const fetchStations = async () => {
    try {
      const response = await axios.get(`${API}/stations/${mplId}`);
      setStations(response.data);
    } catch (error) {
      console.error('Failed to fetch stations', error);
    }
  };

  const fetchWorkOrders = async () => {
    try {
      const response = await axios.get(`${API}/work-orders`);
      const mplWorkOrders = response.data.filter(wo => wo.assigned_mpl === mplId);
      setWorkOrders(mplWorkOrders);
    } catch (error) {
      console.error('Failed to fetch work orders', error);
    }
  };

  const startPacking = async (workOrderId, station) => {
    try {
      await axios.post(`${API}/packing/start`, {
        work_order_id: workOrderId,
        station: station,
        operator_id: user.id
      });
      toast.success('Packing started');
      fetchStations();
      fetchWorkOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start packing');
    }
  };

  const queuedWorkOrders = workOrders.filter(wo => wo.packing_status === 'NOT_STARTED' && !wo.assigned_station);
  const activeWorkOrders = workOrders.filter(wo => wo.packing_status === 'IN_PROGRESS' || wo.packing_status === 'PAUSED');

  const getStationClass = (state) => {
    const classes = {
      IDLE: 'station-card idle',
      OCCUPIED: 'station-card occupied',
      COMPLETED: 'station-card completed',
      LOCKED: 'station-card locked'
    };
    return classes[state] || 'station-card';
  };

  const getStatusBadge = (state) => {
    const badges = {
      IDLE: { class: 'station-status', style: { background: '#E2E8F0', color: '#475569' } },
      OCCUPIED: { class: 'station-status', style: { background: '#DBEAFE', color: '#1E40AF' } },
      COMPLETED: { class: 'station-status', style: { background: '#D1FAE5', color: '#065F46' } },
      LOCKED: { class: 'station-status', style: { background: '#FEE2E2', color: '#991B1B' } }
    };
    return badges[state] || badges.IDLE;
  };

  return (
    <div className="page-container" data-testid="mpl-line-page">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item" data-testid="nav-dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          {(user?.role === 'PLANNER' || user?.role === 'ADMIN' || user?.role === 'SUPERVISOR') && (
            <Link to="/work-orders" className="nav-item" data-testid="nav-work-orders">
              <Package size={20} />
              Work Orders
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
              <FileText size={20} />
              User Administration
            </Link>
          )}
          <Link to="/profile" className="nav-item" data-testid="nav-profile">
            <FileText size={20} />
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
          <h1>{mplId} - Stations</h1>
          <Button onClick={() => navigate('/')} data-testid="back-to-dashboard-btn">Back to Dashboard</Button>
        </div>
        <div className="content-body">
          {queuedWorkOrders.length > 0 && (
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Queued Work Orders</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {queuedWorkOrders.map((wo) => (
                  <div key={wo.id} style={{ background: '#F8FAFC', padding: '0.75rem 1rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.75rem' }} data-testid={`queued-wo-${wo.coil_id}`}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{wo.coil_id}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{wo.coil?.packing_style}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 600 }}>Stations (20)</h2>
          <div className="station-grid">
            {stations.map((station) => {
              const workOrder = activeWorkOrders.find(wo => wo.assigned_station === station.station_code);
              const badge = getStatusBadge(station.state);
              return (
                <div key={station.id} className={getStationClass(station.state)} data-testid={`station-card-${station.station_code}`}>
                  <div className="station-header">
                    <div className="station-number">{station.station_code}</div>
                    <div className="station-status" style={badge.style}>{station.state}</div>
                  </div>
                  <div className="station-body">
                    {station.state === 'IDLE' && queuedWorkOrders.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '0.75rem' }}>Available - Select coil to start</div>
                        <select 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0', marginBottom: '0.5rem' }}
                          onChange={(e) => {
                            if (e.target.value) {
                              // Navigate to wizard with pre-filled MPL
                              const wo = queuedWorkOrders.find(w => w.id === e.target.value);
                              navigate('/start-packing', { state: { workOrder: wo, prefilledStation: station.station_code } });
                            }
                          }}
                          defaultValue=""
                          data-testid={`station-coil-select-${station.station_code}`}
                        >
                          <option value="">Select Coil...</option>
                          {queuedWorkOrders.map(wo => (
                            <option key={wo.id} value={wo.id}>{wo.coil_id}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {station.state === 'OCCUPIED' && workOrder && (
                      <div>
                        <div className="station-info">
                          <strong>Coil:</strong> {workOrder.coil_id}
                        </div>
                        <div className="station-info">
                          <strong>Step:</strong> {workOrder.current_step}/27
                        </div>
                        <div className="station-info">
                          <strong>Status:</strong> {workOrder.packing_status}
                        </div>
                        <Button 
                          size="sm" 
                          onClick={() => navigate(`/station/${workOrder.id}`)}
                          style={{ width: '100%', marginTop: '0.75rem' }}
                          data-testid={`view-workflow-${station.station_code}`}
                        >
                          View Workflow
                        </Button>
                      </div>
                    )}
                    {station.state === 'IDLE' && queuedWorkOrders.length === 0 && (
                      <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>No work orders in queue</div>
                    )}
                    {station.state === 'LOCKED' && (
                      <div style={{ fontSize: '0.875rem', color: '#EF4444' }}>{station.locked_reason || 'Station locked'}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MPLLine;