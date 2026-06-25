import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { XCircle, AlertCircle } from 'lucide-react';

const PaymentCancel = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();

  return (
    <div className="auth-wrapper">
      <div className="glass-card auth-card" style={{ textAlign: 'center', borderTop: '4px solid var(--danger)' }}>
        <div style={{ 
          display: 'inline-flex', 
          padding: '16px', 
          borderRadius: '50%', 
          background: 'rgba(239, 68, 68, 0.1)', 
          color: 'var(--danger)',
          marginBottom: '20px',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.2)'
        }}>
          <XCircle size={56} />
        </div>

        <h2 style={{ fontSize: '24px', color: 'var(--text-primary)', marginBottom: '8px' }}>Giao dịch đã bị hủy</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '32px' }}>
          Giao dịch thanh toán cho hóa đơn <code style={{ fontFamily: 'monospace' }}>{orderCode}</code> đã bị dừng hoặc từ chối bởi người dùng.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button 
            onClick={() => navigate(`/request/checkout/${orderCode}`)} 
            className="btn btn-primary"
          >
            Thử thanh toán lại
          </button>
          <button 
            onClick={() => navigate('/login')} 
            className="btn btn-outline"
          >
            Quay lại Portal
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentCancel;
