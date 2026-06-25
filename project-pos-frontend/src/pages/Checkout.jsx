import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CreditCard, AlertCircle, Calendar, ShieldCheck, ShoppingBag, Landmark, User, Lock } from 'lucide-react';
import api from '../utils/api';

const Checkout = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardHolderName: '',
    expirationMonth: '',
    expirationYear: '',
    cvv: ''
  });
  const [atmData, setAtmData] = useState({
    accountNumber: '',
    accountName: '',
    month: '',
    year: ''
  });
  const [payLoading, setPayLoading] = useState(false);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const response = await api.get(`/checkout-orders/${orderCode}`);
        setOrder(response.data);
      } catch (err) {
        setError('Không tìm thấy thông tin đơn hàng này hoặc link thanh toán đã hết hạn.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrderDetails();
  }, [orderCode]);

  const handleCardChange = (e) => {
    setCardData({
      ...cardData,
      [e.target.name]: e.target.value.toUpperCase()
    });
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setPayLoading(true);
    setError('');

    try {
      const response = await api.post('/payments/credit/enrollment', {
        orderCode,
        ...cardData
      });

      const { decision, acsURL } = response.data;

      if (decision === 'ACCEPT') {
        // Frictionless Flow: Thành công ngay lập tức
        navigate(`/request/checkout/success/${orderCode}`);
      } else if (decision === 'CHALLENGE' && acsURL) {
        // Challenge Flow: Redirect sang trang OTP của Mock Bank
        const urlObj = new URL(acsURL);
        navigate(urlObj.pathname + urlObj.search);
      } else {
        setError('Giao dịch bị từ chối bởi Ngân hàng phát hành thẻ.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra trong quá trình xử lý thanh toán.');
    } finally {
      setPayLoading(false);
    }
  };

  const handleMockQRorATMPayment = async (e) => {
    if (e) e.preventDefault();
    setPayLoading(true);
    setError('');
    
    try {
      // Re-use credit enrollment with mock frictionless card inputs (for QR)
      const payload = {
        orderCode,
        cardNumber: 'MOCK_QR_PAY',
        cardHolderName: 'MOCK_QR_HOLDER',
        expirationMonth: '12',
        expirationYear: '2030',
        cvv: '123'
      };

      const response = await api.post('/payments/credit/enrollment', payload);
      const { decision } = response.data;

      if (decision === 'ACCEPT') {
        navigate(`/request/checkout/success/${orderCode}`);
      } else {
        setError('Giao dịch bị từ chối.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra trong quá trình xử lý thanh toán.');
    } finally {
      setPayLoading(false);
    }
  };

  const handleATMPayment = async (e) => {
    e.preventDefault();
    setPayLoading(true);
    setError('');
    
    try {
      if (!atmData.accountNumber || !atmData.accountName || !atmData.month || !atmData.year) {
        alert('Vui lòng nhập đầy đủ thông tin thẻ ATM!');
        setPayLoading(false);
        return;
      }

      const payload = {
        orderCode,
        accountNumber: atmData.accountNumber,
        accountName: atmData.accountName,
        month: atmData.month,
        year: atmData.year
      };

      const response = await api.post('/payments/checkout/request-atm', payload);
      const { decision, acsURL } = response.data;

      if (decision === 'CHALLENGE' && acsURL) {
        const urlObj = new URL(acsURL);
        navigate(urlObj.pathname + urlObj.search);
      } else {
        navigate(`/request/checkout/success/${orderCode}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Có lỗi xảy ra trong quá trình xử lý thanh toán ATM.');
    } finally {
      setPayLoading(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const getMethodName = (group, method) => {
    if (group === 'ATM') {
      if (method === 'VCB') return 'Ngân hàng Vietcombank';
      if (method === 'TCB') return 'Ngân hàng Techcombank';
      if (method === 'BIDV') return 'Ngân hàng BIDV';
      return 'ATM Nội địa';
    }
    if (group === 'CREDIT_CARD') {
      if (method === 'VISA') return 'Thẻ Visa';
      if (method === 'MASTERCARD') return 'Thẻ Mastercard';
      if (method === 'JCB') return 'Thẻ JCB';
      return 'Thẻ quốc tế';
    }
    if (group === 'QR_CODE') {
      if (method === 'VNPAY_QR') return 'Cổng VNPAY-QR';
      if (method === 'MOMO_QR') return 'Ví điện tử MoMo';
      if (method === 'ZALOPAY_QR') return 'Ví điện tử ZaloPay';
      return 'Mã QR';
    }
    return 'Không xác định';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Đang tải thông tin hóa đơn thanh toán...</p>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="auth-wrapper">
        <div className="glass-card auth-card" style={{ textAlign: 'center' }}>
          <AlertCircle size={48} style={{ color: 'var(--danger)', marginBottom: '16px' }} />
          <h2>Lỗi thanh toán</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{error}</p>
          <button onClick={() => navigate('/login')} className="btn btn-outline">Quay về trang chủ</button>
        </div>
      </div>
    );
  }

  const renderPaymentForm = () => {
    const group = order?.methodGroup || 'CREDIT_CARD';

    if (group === 'QR_CODE') {
      return (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
          <div style={{ background: '#ffffff', padding: '16px', borderRadius: '16px', display: 'inline-block' }}>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=POS_GATEWAY_${orderCode}_${order?.amount}`}
              alt="QR Code thanh toán"
              style={{ display: 'block', width: '200px', height: '200px' }}
            />
          </div>
          <div>
            <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>
              Thanh toán qua {getMethodName(order?.methodGroup, order?.paymentMethod)}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '300px', margin: '0 auto 16px auto', lineHeight: '1.5' }}>
              Mở ứng dụng ví hoặc ngân hàng để quét mã QR và chuyển tiền.
            </p>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '10px', fontSize: '13px', color: 'var(--text-secondary)', display: 'inline-block', marginBottom: '24px', border: '1px solid var(--panel-border)' }}>
              Nội dung chuyển khoản: <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{orderCode}</strong>
            </div>
          </div>
          
          <button
            id="btn-pay-submit"
            onClick={handleMockQRorATMPayment}
            className="btn btn-secondary"
            disabled={payLoading}
            style={{ width: '100%' }}
          >
            {payLoading ? 'Đang xác minh giao dịch...' : 'Xác nhận đã quét mã & thanh toán'}
          </button>
        </div>
      );
    }

    if (group === 'ATM') {
      return (
        <form onSubmit={handleATMPayment}>
          <div style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid var(--panel-border)', padding: '16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <Landmark size={24} style={{ color: 'var(--primary)' }} />
            <div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Ngân hàng thụ hưởng</span>
              <strong style={{ display: 'block', fontSize: '15px', color: 'var(--text-primary)' }}>
                {getMethodName(order?.methodGroup, order?.paymentMethod)}
              </strong>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="atm-card-number">Số thẻ / Số tài khoản ATM</label>
            <div className="input-container">
              <CreditCard size={18} className="input-icon" />
              <input
                id="atm-card-number"
                type="text"
                className="form-control"
                placeholder="Nhập số thẻ / số tài khoản"
                value={atmData.accountNumber}
                onChange={(e) => setAtmData({ ...atmData, accountNumber: e.target.value })}
                required
                maxLength="19"
                disabled={payLoading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="atm-card-holder">Tên in trên thẻ / tài khoản (Viết hoa không dấu)</label>
            <div className="input-container">
              <User size={18} className="input-icon" />
              <input
                id="atm-card-holder"
                type="text"
                className="form-control"
                placeholder="NGUYEN VAN A"
                value={atmData.accountName}
                onChange={(e) => setAtmData({ ...atmData, accountName: e.target.value.toUpperCase() })}
                required
                disabled={payLoading}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '28px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="atm-month">Tháng phát hành</label>
              <div className="input-container">
                <Calendar size={18} className="input-icon" />
                <input
                  id="atm-month"
                  type="text"
                  className="form-control"
                  placeholder="MM"
                  maxLength="2"
                  value={atmData.month}
                  onChange={(e) => setAtmData({ ...atmData, month: e.target.value })}
                  required
                  disabled={payLoading}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="atm-year">Năm phát hành</label>
              <div className="input-container">
                <Calendar size={18} className="input-icon" />
                <input
                  id="atm-year"
                  type="text"
                  className="form-control"
                  placeholder="YY"
                  maxLength="2"
                  value={atmData.year}
                  onChange={(e) => setAtmData({ ...atmData, year: e.target.value })}
                  required
                  disabled={payLoading}
                />
              </div>
            </div>
          </div>

          <button
            id="btn-pay-submit"
            type="submit"
            className="btn btn-secondary"
            disabled={payLoading}
          >
            {payLoading ? 'Đang xử lý kết nối thẻ...' : 'Tiếp tục thanh toán ATM'}
          </button>
        </form>
      );
    }

    // Default: Thẻ tín dụng quốc tế (CREDIT_CARD)
    return (
      <form onSubmit={handlePayment}>
        <div className="form-group">
          <label className="form-label" htmlFor="card-number">Số thẻ tín dụng / ATM</label>
          <div className="input-container">
            <CreditCard size={18} className="input-icon" />
            <input
              id="card-number"
              name="cardNumber"
              type="text"
              className="form-control"
              placeholder="Nhập 16 số thẻ (Ví dụ: 4111... cần OTP)"
              value={cardData.cardNumber}
              onChange={handleCardChange}
              required
              maxLength="19"
              disabled={payLoading}
            />
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
            * Nhập thẻ bắt đầu bằng <strong>4111</strong> để test luồng xác thực OTP (Challenge Flow).
          </span>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="card-holder">Tên chủ thẻ (Viết hoa không dấu)</label>
          <div className="input-container">
            <User size={18} className="input-icon" />
            <input
              id="card-holder"
              name="cardHolderName"
              type="text"
              className="form-control"
              placeholder="NGUYEN VAN A"
              value={cardData.cardHolderName}
              onChange={handleCardChange}
              required
              disabled={payLoading}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="exp-month">Tháng hết hạn</label>
            <div className="input-container">
              <Calendar size={18} className="input-icon" />
              <input
                id="exp-month"
                name="expirationMonth"
                type="text"
                className="form-control"
                placeholder="MM"
                maxLength="2"
                value={cardData.expirationMonth}
                onChange={handleCardChange}
                required
                disabled={payLoading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-year">Năm hết hạn</label>
            <div className="input-container">
              <Calendar size={18} className="input-icon" />
              <input
                id="exp-year"
                name="expirationYear"
                type="text"
                className="form-control"
                placeholder="YYYY"
                maxLength="4"
                value={cardData.expirationYear}
                onChange={handleCardChange}
                required
                disabled={payLoading}
              />
            </div>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: '28px' }}>
          <label className="form-label" htmlFor="cvv">Mã CVV</label>
          <div className="input-container">
            <Lock size={18} className="input-icon" />
            <input
              id="cvv"
              name="cvv"
              type="password"
              className="form-control"
              placeholder="3 chữ số bảo mật"
              maxLength="3"
              value={cardData.cvv}
              onChange={handleCardChange}
              required
              disabled={payLoading}
            />
          </div>
        </div>

        <button 
          id="btn-pay-submit"
          type="submit" 
          className="btn btn-secondary" 
          disabled={payLoading}
        >
          {payLoading ? 'Đang kết nối Ngân hàng...' : 'Xác nhận thanh toán'}
        </button>
      </form>
    );
  };

  return (
    <div className="auth-wrapper" style={{ flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', width: '100%', maxWidth: '900px' }}>
        
        {/* Cột trái: Thông tin đơn hàng */}
        <div className="glass-card" style={{ padding: '30px', textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)', marginBottom: '20px' }}>
              <ShoppingBag size={24} />
              <h2 style={{ margin: 0, fontSize: '20px' }}>Thông tin đơn hàng</h2>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Nhà bán hàng (Merchant)</span>
              <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>{order?.merchantName}</div>
            </div>

            <div style={{ marginBottom: '20px', borderBottom: '1px solid var(--panel-border)', paddingBottom: '16px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Mô tả hóa đơn</span>
              <p style={{ fontSize: '15px', color: 'var(--text-primary)', marginTop: '4px' }}>{order?.description}</p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Mã đơn hàng</span>
                <div style={{ fontSize: '14px', fontFamily: 'monospace', color: 'var(--text-primary)', marginTop: '2px' }}>{order?.orderCode}</div>
              </div>
              <span className="badge badge-payment" style={{ padding: '6px 12px', fontSize: '13px' }}>Chờ thanh toán</span>
            </div>
            
            <div style={{ marginTop: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <span>Hình thức: </span>
              <strong style={{ color: 'var(--text-primary)' }}>
                {getMethodName(order?.methodGroup, order?.paymentMethod)}
              </strong>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '16px', border: '1px solid var(--panel-border)', marginTop: '30px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Tổng tiền thanh toán</span>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--secondary)', marginTop: '4px' }}>
              {order ? formatCurrency(order.amount) : '0 ₫'}
            </div>
          </div>
        </div>

        {/* Cột phải: Form nhập thông tin thanh toán */}
        <div className="glass-card" style={{ padding: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--primary)', marginBottom: '24px', textAlign: 'left' }}>
            <CreditCard size={24} />
            <h2 style={{ margin: 0, fontSize: '20px' }}>Thông tin thanh toán</h2>
          </div>

          {error && (
            <div className="alert alert-danger">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {renderPaymentForm()}
          
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '12px', marginTop: '16px' }}>
            <Landmark size={14} />
            Môi trường kết nối NAPAS / CYBERSOURCE giả lập an toàn
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
