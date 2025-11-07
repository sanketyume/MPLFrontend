import { useState, useContext } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import CustomerLogo from '../components/CustomerLogo';
import BrandingFooter from '../components/BrandingFooter';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, { username, password });
      login(response.data.user, response.data.access_token);
      toast.success('Login successful!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container" data-testid="login-page">
      <div className="login-box">
        {/* Customer Logo at top */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
          <CustomerLogo size="large" />
        </div>
        
        <div className="login-header">
          <h1>MPL System</h1>
          <p>Manual Packing Line Management</p>
        </div>
        <form onSubmit={handleLogin} data-testid="login-form">
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
              data-testid="username-input"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              data-testid="password-input"
            />
          </div>
          <button type="submit" className="btn btn-primary login-btn" disabled={loading} data-testid="login-submit-btn">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        {/* Developer Branding */}
        <BrandingFooter variant="login" />
      </div>
      <style>{`
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 1rem;
        }
        .login-box {
          background: white;
          border-radius: 16px;
          padding: 3rem;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          max-width: 420px;
          width: 100%;
        }
        .login-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .login-header h1 {
          font-size: 2rem;
          font-weight: 700;
          color: #1E293B;
          margin-bottom: 0.5rem;
        }
        .login-header p {
          color: #64748B;
          font-size: 0.875rem;
        }
        .form-group {
          margin-bottom: 1.5rem;
        }
        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 500;
          color: #475569;
          font-size: 0.875rem;
        }
        .form-group input {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #E2E8F0;
          border-radius: 8px;
          font-size: 1rem;
          transition: border-color 0.2s;
        }
        .form-group input:focus {
          outline: none;
          border-color: #4A90E2;
        }
        .login-btn {
          width: 100%;
          padding: 0.875rem;
          font-size: 1rem;
        }
      `}</style>
    </div>
  );
}

export default Login;