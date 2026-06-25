import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, Wallet, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../utils/api';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Nếu đã đăng nhập thì nhảy thẳng vào Dashboard
    if (localStorage.getItem('token')) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', { username, password });
      const { token, role, merchantId, merchantName, secretKey } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('username', username);
      localStorage.setItem('role', role);
      localStorage.setItem('merchantId', merchantId.toString());
      localStorage.setItem('merchantName', merchantName);
      localStorage.setItem('secretKey', secretKey);
      
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Đăng nhập thất bại. Vui lòng kiểm tra lại tài khoản và mật khẩu.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-card auth-card">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ 
            display: 'inline-flex', 
            padding: '12px', 
            borderRadius: '16px', 
            background: 'var(--accent-bg)', 
            border: '1px solid var(--accent-border)',
            color: 'var(--accent)',
            marginBottom: '16px'
          }}>
            <Wallet size={32} />
          </div>
          <h1 id="login-title" style={{ fontSize: '28px', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
            Merchant Portal
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
            Đăng nhập để quản lý dòng tiền và tích hợp cổng thanh toán
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="username-input">Tên đăng nhập</label>
            <div className="input-container">
              <User size={18} className="input-icon" />
              <input
                id="username-input"
                type="text"
                className="form-control"
                placeholder="Nhập tài khoản của bạn"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label" htmlFor="password-input">Mật khẩu</label>
            <div className="input-container">
              <Lock size={18} className="input-icon" />
              <input
                id="password-input"
                type="password"
                className="form-control"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <button 
            id="btn-login-submit" 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
          >
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Chưa có tài khoản Merchant?{' '}
          <Link id="link-register" to="/register" style={{ fontWeight: '600' }}>
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
