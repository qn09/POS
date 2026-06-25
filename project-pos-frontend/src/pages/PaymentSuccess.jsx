import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Calendar, Wallet, ShoppingBag } from 'lucide-react';
import api from '../utils/api';

const PaymentSuccess = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await api.get(`/checkout-orders/${orderCode}`);
        setOrder(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchOrder();
  }, [orderCode]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-card auth-card" style={{ textAlign: 'center', borderTop: '4px solid var(--secondary)' }}>
        <div style={{ 
          display: 'inline-flex', 
          padding: '16px', 
          borderRadius: '50%', 
          background: 'rgba(16, 185, 129, 0.1)', 
          color: 'var(--secondary)',
          marginBottom: '20px',
          boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)'
        }}>
          <CheckCircle size={56} />
        </div>

        <h2 style={{ fontSize: '24px', color: 'var(--text-primary)', marginBottom: '8px' }}>Giao dịch thành công!</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '32px' }}>
          Đơn hàng của bạn đã được thanh toán hoàn tất trên cổng Project-POS.
        </p>

        <div style={{ 
          background: 'rgba(255, 255, 255, 0.01)', 
          border: '1px solid var(--panel-border)', 
          borderRadius: '16px', 
          padding: '20px', 
          textAlign: 'left', 
          marginBottom: '32px',
          fontSize: '14px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Mã đơn hàng</span>
            <strong style={{ fontFamily: 'monospace' }}>{orderCode}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Nhà bán hàng</span>
            <strong>{order?.merchantName || 'Cửa hàng liên kết'}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--panel-border)', paddingTop: '12px', marginTop: '12px' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>Số tiền đã thanh toán</span>
            <strong style={{ color: 'var(--secondary)', fontSize: '16px', fontWeight: '700' }}>
              {order ? formatCurrency(order.amount) : '0 ₫'}
            </strong>
          </div>
        </div>

        <button 
          onClick={() => navigate('/login')} 
          className="btn btn-outline"
          style={{ width: '100%' }}
        >
          Quay lại Portal
        </button>
      </div>
    </div>
  );
};

export default PaymentSuccess;
