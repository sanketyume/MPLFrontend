import { useState, useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Shield, User, Plus, Edit, Trash2, Clock, Settings } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function ShiftSettings() {
  const { user, logout } = useContext(AuthContext);
  const [shifts, setShifts] = useState([]);
  const [settings, setSettings] = useState({ allow_overlap: false });
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    start_time: '',
    end_time: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [shiftsRes, settingsRes] = await Promise.all([
        axios.get(`${API}/shifts`),
        axios.get(`${API}/shifts/settings`)
      ]);
      setShifts(shiftsRes.data);
      setSettings(settingsRes.data);
    } catch (error) {
      toast.error('Failed to fetch shift data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShift = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post(`${API}/shifts`, formData);
      toast.success('Shift created successfully');
      setShowCreateModal(false);
      setFormData({ name: '', start_time: '', end_time: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create shift');
    }
  };

  const handleUpdateShift = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`${API}/shifts/${selectedShift.id}`, formData);
      toast.success('Shift updated successfully');
      setShowEditModal(false);
      setSelectedShift(null);
      setFormData({ name: '', start_time: '', end_time: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update shift');
    }
  };

  const handleDeleteShift = async (shiftId, shiftName) => {
    if (!window.confirm(`Are you sure you want to delete "${shiftName}"?`)) {
      return;
    }
    
    try {
      await axios.delete(`${API}/shifts/${shiftId}`);
      toast.success('Shift deleted successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete shift');
    }
  };

  const handleToggleOverlap = async (allow) => {
    try {
      await axios.put(`${API}/shifts/settings?allow_overlap=${allow}`);
      setSettings({ ...settings, allow_overlap: allow });
      toast.success(`Shift overlap ${allow ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const openEditModal = (shift) => {
    setSelectedShift(shift);
    setFormData({
      name: shift.name,
      start_time: shift.start_time,
      end_time: shift.end_time
    });
    setShowEditModal(true);
  };

  const formatTime = (time) => {
    // Convert 24-hour time to 12-hour format with AM/PM
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="page-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link to="/work-orders" className="nav-item">
            <Package size={20} />
            Work Orders
          </Link>
          <Link to="/direct-start-packing" className="nav-item">
            <Package size={20} />
            Start Packing
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to="/packing-styles" className="nav-item">
              <FileText size={20} />
              Packing Styles
            </Link>
          )}
          {(user?.role === 'MANAGER' || user?.role === 'ADMIN') && (
            <Link to="/manager-dashboard" className="nav-item">
              <BarChart3 size={20} />
              Manager Dashboard
            </Link>
          )}
          <Link to="/reports" className="nav-item">
            <FileText size={20} />
            Reports
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to="/user-administration" className="nav-item">
              <Shield size={20} />
              User Admin
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/shift-settings" className="nav-item active">
              <Clock size={20} />
              Shift Settings
            </Link>
          )}
          <Link to="/profile" className="nav-item">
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
          <button onClick={logout} className="logout-btn">Logout</button>
        </div>
      </div>

      <div className="main-content">
        <div className="content-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1>Shift Settings</h1>
              <p style={{ color: '#64748B', marginTop: '0.5rem' }}>Configure shifts for production tracking</p>
            </div>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus size={18} style={{ marginRight: '0.5rem' }} />
              Create Shift
            </Button>
          </div>
        </div>
        
        <div className="content-body" style={{ padding: '2rem' }}>
          {/* Settings Card */}
          <div style={{ 
            background: 'white', 
            borderRadius: '8px', 
            padding: '1.5rem', 
            marginBottom: '2rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <Settings size={24} color="#3B82F6" />
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>Allow Overlapping Shifts</h3>
                <p style={{ fontSize: '0.875rem', color: '#64748B' }}>Enable this if your site requires shifts with overlapping times</p>
              </div>
            </div>
            <label style={{ 
              position: 'relative', 
              display: 'inline-block', 
              width: '60px', 
              height: '34px' 
            }}>
              <input 
                type="checkbox" 
                checked={settings.allow_overlap}
                onChange={(e) => handleToggleOverlap(e.target.checked)}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span style={{
                position: 'absolute',
                cursor: 'pointer',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: settings.allow_overlap ? '#10B981' : '#E2E8F0',
                transition: '0.4s',
                borderRadius: '34px'
              }}>
                <span style={{
                  position: 'absolute',
                  content: '',
                  height: '26px',
                  width: '26px',
                  left: settings.allow_overlap ? '30px' : '4px',
                  bottom: '4px',
                  backgroundColor: 'white',
                  transition: '0.4s',
                  borderRadius: '50%'
                }}></span>
              </span>
            </label>
          </div>

          {/* Shifts Table */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>Loading shifts...</div>
          ) : (
            <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#F7FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <tr>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Shift Name</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Start Time</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>End Time</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Duration</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: '1rem', textAlign: 'right', fontWeight: 600 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shifts.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>
                        No shifts configured. Create your first shift to get started.
                      </td>
                    </tr>
                  ) : (
                    shifts.map((shift) => {
                      const [startHour, startMin] = shift.start_time.split(':').map(Number);
                      const [endHour, endMin] = shift.end_time.split(':').map(Number);
                      let durationHours = endHour - startHour;
                      if (durationHours < 0) durationHours += 24; // Handle overnight shifts
                      
                      return (
                        <tr key={shift.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                          <td style={{ padding: '1rem', fontWeight: 600 }}>{shift.name}</td>
                          <td style={{ padding: '1rem' }}>{formatTime(shift.start_time)}</td>
                          <td style={{ padding: '1rem' }}>{formatTime(shift.end_time)}</td>
                          <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748B' }}>
                            {durationHours} hours
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '12px',
                              fontSize: '0.875rem',
                              fontWeight: 600,
                              background: shift.is_active ? '#DCFCE7' : '#FEE2E2',
                              color: shift.is_active ? '#16A34A' : '#DC2626'
                            }}>
                              {shift.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                              <Button variant="outline" size="sm" onClick={() => openEditModal(shift)}>
                                <Edit size={16} />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleDeleteShift(shift.id, shift.name)}
                                style={{ color: '#EF4444' }}
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Shift Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '8px',
            padding: '2rem',
            width: '500px'
          }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Create New Shift</h2>
            <form onSubmit={handleCreateShift}>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Shift Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Shift-A, Morning Shift"
                  required
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Start Time (24-hour format) *</Label>
                <Input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  required
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>End Time (24-hour format) *</Label>
                <Input
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  required
                />
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.5rem' }}>
                  Note: End time before start time indicates an overnight shift
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Shift</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Shift Modal */}
      {showEditModal && selectedShift && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '8px',
            padding: '2rem',
            width: '500px'
          }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Edit Shift</h2>
            <form onSubmit={handleUpdateShift}>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Shift Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Shift-A, Morning Shift"
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Start Time (24-hour format)</Label>
                <Input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>End Time (24-hour format)</Label>
                <Input
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                />
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.5rem' }}>
                  Note: End time before start time indicates an overnight shift
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Update Shift</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShiftSettings;
