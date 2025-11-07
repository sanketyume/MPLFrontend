import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Shield, User, Key } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function UserProfile() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [loading, setLoading] = useState(false);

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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (!validatePassword(passwordData.new_password)) {
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/users/change-own-password`, {
        current_password: passwordData.current_password,
        new_password: passwordData.new_password
      });
      toast.success('Password changed successfully');
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: ''
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    } finally {
      setLoading(false);
    }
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
      <div className="main-content">
        <div className="content-header">
          <h1>User Profile</h1>
          <p style={{ color: '#64748B', marginTop: '0.5rem' }}>Manage your account settings</p>
        </div>
        
        <div className="content-body" style={{ padding: '2rem', maxWidth: '800px' }}>
          {/* User Information Card */}
          <div style={{ 
            background: 'white', 
            borderRadius: '8px', 
            padding: '2rem', 
            marginBottom: '2rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)' 
          }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} />
              Account Information
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div>
                <Label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Username</Label>
                <div style={{ padding: '0.75rem', background: '#F7FAFC', borderRadius: '4px', border: '1px solid #E2E8F0' }}>
                  {user?.username}
                </div>
              </div>
              <div>
                <Label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Full Name</Label>
                <div style={{ padding: '0.75rem', background: '#F7FAFC', borderRadius: '4px', border: '1px solid #E2E8F0' }}>
                  {user?.full_name}
                </div>
              </div>
              <div>
                <Label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Role</Label>
                <div>
                  <span style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    background: `${getRoleBadgeColor(user?.role)}20`,
                    color: getRoleBadgeColor(user?.role),
                    display: 'inline-block'
                  }}>
                    {user?.role}
                  </span>
                </div>
              </div>
              <div>
                <Label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Status</Label>
                <div>
                  <span style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    background: '#DCFCE7',
                    color: '#16A34A',
                    display: 'inline-block'
                  }}>
                    {user?.status || 'ACTIVE'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div style={{ 
            background: 'white', 
            borderRadius: '8px', 
            padding: '2rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)' 
          }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Key size={20} />
              Change Password
            </h2>
            <form onSubmit={handleChangePassword}>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>Current Password *</Label>
                <Input
                  type="password"
                  value={passwordData.current_password}
                  onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                  placeholder="Enter your current password"
                  required
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>New Password *</Label>
                <Input
                  type="password"
                  value={passwordData.new_password}
                  onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                  placeholder="Enter new password"
                  required
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <Label>Confirm New Password *</Label>
                <Input
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                  placeholder="Confirm new password"
                  required
                />
                <div style={{ 
                  marginTop: '1rem', 
                  padding: '1rem', 
                  background: '#EFF6FF', 
                  borderRadius: '6px',
                  border: '1px solid #BFDBFE'
                }}>
                  <p style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: '#1E40AF' }}>
                    Password Requirements (ISO 27001:2022 Compliant):
                  </p>
                  <ul style={{ fontSize: '0.75rem', color: '#64748B', marginLeft: '1.25rem', lineHeight: '1.6' }}>
                    <li>Minimum 8 characters</li>
                    <li>At least one uppercase letter (A-Z)</li>
                    <li>At least one lowercase letter (a-z)</li>
                    <li>At least one number (0-9)</li>
                    <li>At least one special character (!@#$%^&*)</li>
                    <li>Cannot reuse last 3 passwords</li>
                  </ul>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setPasswordData({ current_password: '', new_password: '', confirm_password: '' })}
                >
                  Clear
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Changing...' : 'Change Password'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
