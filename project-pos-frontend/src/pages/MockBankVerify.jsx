import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertCircle, Key, Landmark } from 'lucide-react';
import api from '../utils/api';

const MockBankVerify = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderCode = searchParams.get('orderCode') || '';
  const transactionId = searchParams.get('transactionId') || '';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const response = await api.get(`/checkout-orders/${orderCode}`);
        setOrder(response.data);
      } catch (err) {
        console.error('Error fetching order details:', err);
      }
    };
    if (orderCode) {
      fetchOrderDetails();
    }
  }, [orderCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (order?.methodGroup === 'ATM') {
        await api.post('/payments/checkout/confirm-payment-atm', {
          orderCode,
          transactionId,
          paymentResult: { result: 'SUCCESS' }
        });
      } else {
        await api.post('/payments/credit/validate', {
          orderCode,
          transactionId
        });
      }
      // Validate thành công chuyển hướng sang trang success
      navigate(`/request/checkout/success/${orderCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Xác thực OTP thất bại. Vui lòng nhập lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate(`/request/checkout/cancel/${orderCode}`);
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-card auth-card" style={{ borderTop: '4px solid var(--secondary)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ 
            display: 'inline-flex', 
            padding: '12px', 
            borderRadius: '16px', 
            background: 'rgba(16, 185, 129, 0.1)', 
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: 'var(--secondary)',
            marginBottom: '16px'
          }}>
            <Landmark size={32} />
          </div>
          <h2 style={{ fontSize: '22px', margin: '0 0 6px 0' }}>Xác thực OTP (3D Secure)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Hệ thống ngân hàng Napas phát hành thẻ
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--panel-border)', padding: '16px', borderRadius: '12px', marginBottom: '24px', fontSize: '14px', textAlign: 'left' }}>
          <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Mã đơn hàng:</span>
            <strong style={{ fontFamily: 'monospace' }}>{orderCode}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Mã giao dịch Bank:</span>
            <strong style={{ fontFamily: 'monospace' }}>{transactionId}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label" htmlFor="otp-input" style={{ textAlign: 'center', display: 'block' }}>
              Nhập mã OTP được gửi về điện thoại của bạn
            </label>
            <div className="input-container" style={{ justifyContent: 'center' }}>
              <Key size={18} className="input-icon" />
              <input
                id="otp-input"
                type="text"
                className="form-control"
                placeholder="Nhập mã OTP bất kỳ (ví dụ: 123456)"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength="6"
                required
                style={{ textAlign: 'center', letterSpacing: '4px', fontSize: '18px', fontWeight: '700' }}
                disabled={loading}
              />
            </div>
            <span style={{ display: 'block', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
              * Đây là trang giả lập xác thực bảo mật 3DS của cổng Napas/Cyber.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              id="btn-otp-cancel"
              type="button" 
              className="btn btn-outline" 
              onClick={handleCancel}
              disabled={loading}
              style={{ flex: 1 }}
            >
              Hủy bỏ
            </button>
            <button 
              id="btn-otp-submit"
              type="submit" 
              className="btn btn-secondary" 
              disabled={loading}
              style={{ flex: 2 }}
            >
              {loading ? 'Đang kiểm tra...' : 'Xác thực OTP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MockBankVerify;
