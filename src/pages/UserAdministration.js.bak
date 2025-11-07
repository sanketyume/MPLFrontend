import { useState, useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, UserPlus, Edit, Trash2, Key, Shield } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function UserAdministration() {
  const { user, logout } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'OPERATOR'
  });
  
  const [editData, setEditData] = useState({
    username: '',
    full_name: '',
    role: '',
    status: ''
  });
  
  const [passwordData, setPasswordData] = useState({
    new_password: '',
    confirm_password: ''
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/users`);
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    
    // Validate password complexity
    if (!validatePassword(formData.password)) {
      return;
    }
    
    try {
      await axios.post(`${API}/users`, formData);
      toast.success('User created successfully');
      setShowCreateModal(false);
      setFormData({ username: '', password: '', full_name: '', role: 'OPERATOR' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create user');
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`${API}/users/${selectedUser.id}`, editData);
      toast.success('User updated successfully');
      setShowEditModal(false);
      setSelectedUser(null);
      setEditData({ username: '', full_name: '', role: '', status: '' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update user');
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      await axios.delete(`${API}/users/${userId}`);
      toast.success('User deleted successfully');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete user');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }
    
    if (!validatePassword(passwordData.new_password)) {
      return;
    }
    
    try {
      await axios.post(`${API}/users/${selectedUser.id}/change-password`, {
        user_id: selectedUser.id,
        new_password: passwordData.new_password
      });
      toast.success('Password changed successfully');
      setShowChangePasswordModal(false);
      setSelectedUser(null);
      setPasswordData({ new_password: '', confirm_password: '' });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    }
  };

  const validatePassword = (password) => {
    const errors = [];
    
    if (password.length < 8) {
      errors.push('at least 8 characters');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('one number');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
      errors.push('one special character');
    }
    
    if (errors.length > 0) {
      toast.error(`Password must contain: ${errors.join(', ')}`);
      return false;
    }
    
    return true;
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setEditData({
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      status: user.status
    });
    setShowEditModal(true);
  };

  const openPasswordModal = (user) => {
    setSelectedUser(user);
    setPasswordData({ new_password: '', confirm_password: '' });
    setShowChangePasswordModal(true);
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      ADMIN: '#EF4444',
      MANAGER: '#F59E0B',
      PLANNER: '#3B82F6',
      OPERATOR: '#10B981'
    };
    return colors[role] || '#6B7280';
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
            <Link to="/user-administration" className="nav-item active">
              <Shield size={20} />
              User Admin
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
          <button onClick={logout} className="logout-btn">Logout</button>
        </div>
      </div>

      <div className="main-content">
        <div className="content-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1>User Administration</h1>
              <p style={{ color: '#64748B', marginTop: '0.5rem' }}>Manage system users and permissions (ISO 27001:2022 & ISO 9001:2015 Compliant)</p>
            </div>
            <Button onClick={() => setShowCreateModal(true)}>
              <UserPlus size={18} style={{ marginRight: '0.5rem' }} />
              Create User
            </Button>
          </div>
        </div>
        
        <div className="content-body" style={{ padding: '2rem' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>Loading users...</div>
          ) : (
            <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#F7FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <tr>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Username</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Full Name</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Role</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Status</th>
                    <th style={{ padding: '1rem', textAlign: 'left', fontWeight: 600 }}>Last Login</th>
                    <th style={{ padding: '1rem', textAlign: 'right', fontWeight: 600 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '1rem' }}>{u.username}</td>
                      <td style={{ padding: '1rem' }}>{u.full_name}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '12px',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          background: `${getRoleBadgeColor(u.role)}20`,
                          color: getRoleBadgeColor(u.role)
                        }}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          borderRadius: '12px',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          background: u.status === 'ACTIVE' ? '#DCFCE7' : '#FEE2E2',
                          color: u.status === 'ACTIVE' ? '#16A34A' : '#DC2626'
                        }}>
                          {u.status}
                        </span>
                      </td>
                      <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748B' }}>
                        {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <Button variant="outline" size="sm" onClick={() => openEditModal(u)}>
                            <Edit size={16} />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openPasswordModal(u)}>
                            <Key size={16} />
                          </Button>
                          {u.id !== user.id && (
                            <Button variant="outline" size="sm" onClick={() => handleDeleteUser(u.id, u.username)} style={{ color: '#EF4444' }}>
                              <Trash2 size={16} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create User Modal */}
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
            width: '500px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Create New User</h2>
            <form onSubmit={handleCreateUser}>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Username *</Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Full Name *</Label>
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Role *</Label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #E2E8F0',
                    borderRadius: '4px'
                  }}
                  required
                >
                  <option value="OPERATOR">Operator</option>
                  <option value="PLANNER">Planner</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>Password *</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                  Min 8 chars, uppercase, lowercase, number, special character
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create User</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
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
            width: '500px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>Edit User</h2>
            <form onSubmit={handleUpdateUser}>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Username</Label>
                <Input
                  value={editData.username}
                  onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Full Name</Label>
                <Input
                  value={editData.full_name}
                  onChange={(e) => setEditData({ ...editData, full_name: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <Label>Role</Label>
                <select
                  value={editData.role}
                  onChange={(e) => setEditData({ ...editData, role: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #E2E8F0',
                    borderRadius: '4px'
                  }}
                >
                  <option value="OPERATOR">Operator</option>
                  <option value="PLANNER">Planner</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>Status</Label>
                <select
                  value={editData.status}
                  onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #E2E8F0',
                    borderRadius: '4px'
                  }}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Update User</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showChangePasswordModal && selectedUser && (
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
            <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 700 }}>
              Change Password for {selectedUser.username}
            </h2>
            <form onSubmit={handleChangePassword}>
              <div style={{ marginBottom: '1rem' }}>
                <Label>New Password *</Label>
                <Input
                  type="password"
                  value={passwordData.new_password}
                  onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                  required
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>Confirm Password *</Label>
                <Input
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                  required
                />
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
                  Min 8 chars, uppercase, lowercase, number, special character
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="outline" onClick={() => setShowChangePasswordModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Change Password</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserAdministration;
