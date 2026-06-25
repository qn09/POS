import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, Wallet, AlertCircle, FileText, Mail, ShieldAlert, CheckCircle } from 'lucide-react';
import api from '../utils/api';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    email: '',
    merchantName: '',
    businessRegistrationNumber: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('token')) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/register', formData);
      const { token, role, merchantId, merchantName, secretKey } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('username', formData.username);
      localStorage.setItem('role', role);
      localStorage.setItem('merchantId', merchantId.toString());
      localStorage.setItem('merchantName', merchantName);
      localStorage.setItem('secretKey', secretKey);
      
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin cung cấp.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-card auth-card" style={{ maxWidth: '540px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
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
          <h1 id="register-title" style={{ fontSize: '28px', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
            Đăng ký Merchant
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
            Bắt đầu tích hợp thanh toán và bán hàng hiệu quả
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="username-reg">Tên đăng nhập</label>
              <div className="input-container">
                <User size={16} className="input-icon" />
                <input
                  id="username-reg"
                  name="username"
                  type="text"
                  className="form-control"
                  placeholder="Username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password-reg">Mật khẩu</label>
              <div className="input-container">
                <Lock size={16} className="input-icon" />
                <input
                  id="password-reg"
                  name="password"
                  type="password"
                  className="form-control"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fullName-reg">Họ và tên chủ cửa hàng</label>
            <div className="input-container">
              <User size={16} className="input-icon" />
              <input
                id="fullName-reg"
                name="fullName"
                type="text"
                className="form-control"
                placeholder="Nhập đầy đủ họ tên"
                value={formData.fullName}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email-reg">Địa chỉ Email</label>
            <div className="input-container">
              <Mail size={16} className="input-icon" />
              <input
                id="email-reg"
                name="email"
                type="email"
                className="form-control"
                placeholder="example@store.com"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="merchantName-reg">Tên Cửa hàng / Doanh nghiệp</label>
            <div className="input-container">
              <Wallet size={16} className="input-icon" />
              <input
                id="merchantName-reg"
                name="merchantName"
                type="text"
                className="form-control"
                placeholder="Tên hiển thị khi thanh toán"
                value={formData.merchantName}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label" htmlFor="brn-reg">Mã số đăng ký kinh doanh / Mã số thuế</label>
            <div className="input-container">
              <FileText size={16} className="input-icon" />
              <input
                id="brn-reg"
                name="businessRegistrationNumber"
                type="text"
                className="form-control"
                placeholder="Ví dụ: 0313456789"
                value={formData.businessRegistrationNumber}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </div>
          </div>

          <button 
            id="btn-register-submit" 
            type="submit" 
            className="btn btn-secondary" 
            disabled={loading}
          >
            {loading ? 'Đang đăng ký...' : 'Tạo tài khoản & Đăng nhập'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Đã có tài khoản?{' '}
          <Link id="link-login" to="/login" style={{ fontWeight: '600' }}>
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
