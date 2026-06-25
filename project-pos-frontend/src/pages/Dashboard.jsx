import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Wallet, LogOut, ShieldAlert, Key, Clipboard, Check, RefreshCw, 
  ArrowUpRight, ArrowDownLeft, ShieldCheck, AlertTriangle, Eye, EyeOff,
  Plus, Link as LinkIcon, FileText, CreditCard, Landmark, Clock
} from 'lucide-react';
import api from '../utils/api';

const Dashboard = () => {
  const [balanceData, setBalanceData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const navigate = useNavigate();

  // Tabs state
  const [activeTab, setActiveTab] = useState('dashboard');

  // Create payment link states
  const [amount, setAmount] = useState('');
  const [orderCode, setOrderCode] = useState(() => `ORD_${Math.floor(100000 + Math.random() * 900000)}`);
  const [description, setDescription] = useState('');
  const [methodGroup, setMethodGroup] = useState('ATM');
  const [paymentMethod, setPaymentMethod] = useState('VCB');
  const [expirationHours, setExpirationHours] = useState(24);
  const [createdLink, setCreatedLink] = useState(null);
  const [creatingLink, setCreatingLink] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const username = localStorage.getItem('username');
  const merchantName = localStorage.getItem('merchantName');
  const secretKey = localStorage.getItem('secretKey') || '';

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const balanceRes = await api.get('/merchants/balance');
      setBalanceData(balanceRes.data);
      
      const txRes = await api.get('/merchants/transactions');
      setTransactions(txRes.data);

      const ordersRes = await api.get('/merchants/orders');
      setOrders(ordersRes.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      } else {
        setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
    } else {
      fetchData();
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(secretKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };



  const getMethodFriendlyName = (group, method) => {
    const groups = { ATM: 'ATM nội địa', CREDIT_CARD: 'Credit card', QR_CODE: 'QR code' };
    const methods = {
      VCB: 'Vietcombank', TCB: 'Techcombank', BIDV: 'BIDV',
      VISA: 'Visa', MASTERCARD: 'Mastercard', JCB: 'JCB',
      VNPAY_QR: 'VNPAY-QR', MOMO_QR: 'Momo', ZALOPAY_QR: 'ZaloPay'
    };
    if (!group) return 'N/A';
    return groups[group] ? `${groups[group]} (${methods[method] || method})` : `${group} (${method})`;
  };

  const handleMethodGroupChange = (group) => {
    setMethodGroup(group);
    if (group === 'ATM') {
      setPaymentMethod('VCB');
    } else if (group === 'CREDIT_CARD') {
      setPaymentMethod('VISA');
    } else if (group === 'QR_CODE') {
      setPaymentMethod('VNPAY_QR');
    }
  };

  const generateChecksum = async (amountVal, orderCodeVal, secretKeyVal) => {
    // Format amount representation to 2 decimals to match Java scale configuration
    const amountStr = parseFloat(amountVal).toFixed(2);
    const rawData = amountStr + orderCodeVal + secretKeyVal;
    
    const msgBuffer = new TextEncoder().encode(rawData);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  };

  const handleCreatePaymentLink = async (e) => {
    e.preventDefault();
    if (!amount || !orderCode || !description) {
      alert('Vui lòng điền đầy đủ thông tin!');
      return;
    }

    setCreatingLink(true);
    try {
      const checksum = await generateChecksum(amount, orderCode, secretKey);
      
      const payload = {
        amount: parseFloat(amount),
        orderCode: orderCode,
        description: description,
        returnUrl: `http://localhost:5173/request/checkout/success/${orderCode}`,
        cancelUrl: `http://localhost:5173/request/checkout/cancel/${orderCode}`,
        checksum: checksum,
        methodGroup: methodGroup,
        paymentMethod: paymentMethod,
        expirationHours: parseInt(expirationHours, 10)
      };

      const response = await api.post('/payment-links', payload);
      setCreatedLink(response.data.linkUrl);
      
      // Reset form fields
      setAmount('');
      setOrderCode(`ORD_${Math.floor(100000 + Math.random() * 900000)}`);
      setDescription('');
      setMethodGroup('ATM');
      setPaymentMethod('VCB');
      setExpirationHours(24);
      
      // Refresh orders list
      const ordersRes = await api.get('/merchants/orders');
      setOrders(ordersRes.data);
    } catch (err) {
      alert('Tạo Link thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyLink = () => {
    if (!createdLink) return;
    navigator.clipboard.writeText(createdLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const getStatusDetails = (status) => {
    switch (status) {
      case 1:
        return { label: 'Chờ duyệt', className: 'status-new', icon: <AlertTriangle size={14} /> };
      case 2:
        return { label: 'Hoạt động', className: 'status-active', icon: <ShieldCheck size={14} /> };
      case 3:
        return { label: 'Bị khóa', className: 'status-locked', icon: <ShieldAlert size={14} /> };
      default:
        return { label: 'Không rõ', className: '', icon: null };
    }
  };

  const getTxTypeLabel = (type) => {
    switch (type) {
      case 1: return { label: 'Thanh toán', class: 'badge-payment', icon: <ArrowDownLeft size={12} /> };
      case 2: return { label: 'Rút tiền', class: 'badge-withdraw', icon: <ArrowUpRight size={12} /> };
      case 3: return { label: 'Hoàn tiền', class: 'badge-refund', icon: <RefreshCw size={12} /> };
      case 4: return { label: 'Phí giao dịch', class: 'badge-fee', icon: null };
      default: return { label: 'Khác', class: 'badge-payment', icon: null };
    }
  };

  const getTxStatusLabel = (status) => {
    switch (status) {
      case 1: return { label: 'Chờ xử lý', class: 'badge-pending' };
      case 2: return { label: 'Đang xử lý', class: 'badge-processing' };
      case 4: return { label: 'Thành công', class: 'badge-success' };
      case 5: return { label: 'Thất bại', class: 'badge-failed' };
      default: return { label: 'Không rõ', class: 'badge-pending' };
    }
  };

  const getOrderStatusLabel = (status) => {
    switch (status) {
      case 1: return { label: 'Chưa thanh toán', class: 'badge-pending' };
      case 2: return { label: 'Đang thanh toán', class: 'badge-processing' };
      case 4: return { label: 'Đã thanh toán', class: 'badge-success' };
      case 5: return { label: 'Đã hủy đơn', class: 'badge-failed' };
      default: return { label: 'Không rõ', class: 'badge-pending' };
    }
  };

  if (loading && !balanceData) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', width: '100%' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={36} className="animate-spin" style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
          <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusDetails(balanceData?.status);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
      
      {/* LEFT CONTENT AREA */}
      <div style={{ flex: 1, padding: '32px 24px', marginRight: '320px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Banner tài khoản chờ duyệt */}
        {balanceData?.status === 1 && (
          <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', animation: 'fadeIn 0.3s ease' }}>
            <ShieldAlert size={24} style={{ color: '#fbbf24' }} />
            <div>
              <strong style={{ display: 'block', marginBottom: '2px', color: '#fef08a' }}>Tài khoản Merchant chưa kích hoạt (Chờ duyệt)</strong>
              <span style={{ color: '#e2e8f0', fontSize: '13px' }}>Tài khoản của bạn đang được kiểm tra. Vui lòng liên hệ quản trị viên hệ thống để kích hoạt.</span>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            {/* Dashboard statistics grid */}
            <div className="dashboard-grid">
              <div className="glass-card stat-card card-balance">
                <div className="stat-label">Số dư khả dụng</div>
                <div className="stat-value">{balanceData ? formatCurrency(balanceData.balance) : '0 ₫'}</div>
                <div className="stat-sub">Tiền có thể rút về ngân hàng ngay lập tức</div>
              </div>

              <div className="glass-card stat-card card-freezing">
                <div className="stat-label">Số dư đóng băng</div>
                <div className="stat-value" style={{ color: '#f87171' }}>{balanceData ? formatCurrency(balanceData.balanceFreezing) : '0 ₫'}</div>
                <div className="stat-sub">Tiền đang đối soát hoặc tranh chấp</div>
              </div>

              <div className="glass-card stat-card card-pending">
                <div className="stat-label">Số dư chờ duyệt</div>
                <div className="stat-value" style={{ color: '#fbbf24' }}>{balanceData ? formatCurrency(balanceData.balancePending) : '0 ₫'}</div>
                <div className="stat-sub">Số tiền giao dịch trong ngày đang được duyệt</div>
              </div>
            </div>

            {/* Cấu hình tích hợp API Keys */}
            <div className="glass-card" style={{ padding: '30px', textAlign: 'left' }}>
              <div className="card-header" style={{ marginBottom: '16px' }}>
                <h2 className="card-title">
                  <Key size={20} style={{ color: 'var(--accent)' }} />
                  Thông tin Tích hợp Cổng thanh toán
                </h2>
                <span className={`badge ${balanceData?.status === 2 ? 'badge-withdraw' : 'badge-failed'}`} style={{ gap: '6px' }}>
                  {statusInfo.icon}
                  {statusInfo.label}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <div>
                  <span style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>MERCHANT ID</span>
                  <strong style={{ fontSize: '16px', color: 'var(--text-primary)' }}>{balanceData?.merchantId}</strong>
                </div>

                <div>
                  <span style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>SECRET KEY (Dùng tạo Checksum chữ ký)</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <code style={{ fontSize: '14px', background: 'var(--input-bg)', border: '1px solid var(--panel-border)', padding: '6px 12px', borderRadius: '8px' }}>
                      {showKey ? secretKey : '••••••••••••••••••••••••••••••••'}
                    </code>
                    <button 
                      onClick={() => setShowKey(!showKey)} 
                      className="btn btn-outline" 
                      style={{ width: 'auto', padding: '6px', borderRadius: '8px' }}
                      title="Hiện/Ẩn Key"
                    >
                      {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button 
                      id="btn-copy-key" 
                      onClick={handleCopyKey} 
                      className="btn btn-outline" 
                      style={{ width: 'auto', padding: '6px', borderRadius: '8px' }}
                      title="Copy Key"
                    >
                      {copied ? <Check size={16} style={{ color: 'var(--secondary)' }} /> : <Clipboard size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Danh sách giao dịch */}
            <div className="glass-card" style={{ padding: '30px', display: 'flex', flexDirection: 'column' }}>
              <div className="card-header">
                <h2 className="card-title">Giao dịch gần đây</h2>
                <button onClick={fetchData} className="btn btn-outline" style={{ width: 'auto', padding: '8px 12px', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '6px' }}>
                  <RefreshCw size={14} /> Làm mới
                </button>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  <Wallet size={48} className="empty-icon" />
                  <h3>Chưa có giao dịch</h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Các giao dịch nạp, rút hoặc thanh toán qua đơn hàng sẽ được hiển thị ở đây.</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Mã giao dịch</th>
                        <th>Đơn hàng</th>
                        <th>Loại</th>
                        <th>Bên gửi</th>
                        <th>Bên nhận</th>
                        <th>Số tiền</th>
                        <th>Phí</th>
                        <th>Trạng thái</th>
                        <th>Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => {
                        const typeInfo = getTxTypeLabel(tx.transactionType);
                        const txStatusInfo = getTxStatusLabel(tx.status);
                        return (
                          <tr key={tx.id}>
                            <td style={{ fontWeight: '600', fontFamily: 'monospace' }}>{tx.transactionCode}</td>
                            <td style={{ fontFamily: 'monospace', color: tx.orderCode ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                              {tx.orderCode || 'N/A'}
                            </td>
                            <td>
                              <span className={`badge ${typeInfo.class}`}>
                                {typeInfo.icon}
                                {typeInfo.label}
                              </span>
                            </td>
                            <td>{tx.senderName}</td>
                            <td>{tx.receiverName}</td>
                            <td style={{ fontWeight: '600', color: tx.senderId === balanceData?.merchantId ? '#f87171' : '#34d399' }}>
                              {tx.senderId === balanceData?.merchantId ? '-' : '+'}{formatCurrency(tx.amount)}
                            </td>
                            <td style={{ color: 'var(--text-muted)' }}>{formatCurrency(tx.fee)}</td>
                            <td>
                              <span className={`badge ${txStatusInfo.class}`}>{txStatusInfo.label}</span>
                            </td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                              {new Date(tx.timeCreated).toLocaleString('vi-VN')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'payment-link' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px', alignItems: 'start' }}>
              
              {/* Form tạo link thanh toán */}
              <div className="glass-card" style={{ padding: '30px' }}>
                <h2 className="card-title" style={{ marginBottom: '24px', display: 'flex', gap: '8px' }}>
                  <Plus size={20} style={{ color: 'var(--primary)' }} />
                  Tạo Link Thanh Toán Mới
                </h2>

                <form onSubmit={handleCreatePaymentLink} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Số tiền thanh toán (VND)</label>
                    <div className="input-container">
                      <Wallet size={16} className="input-icon" />
                      <input
                        type="number"
                        className="form-control"
                        placeholder="Ví dụ: 50000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                        min="2000"
                        disabled={creatingLink}
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Nhóm phương thức</label>
                    <div className="input-container">
                      <CreditCard size={16} className="input-icon" />
                      <select
                        className="form-control"
                        value={methodGroup}
                        onChange={(e) => handleMethodGroupChange(e.target.value)}
                        disabled={creatingLink}
                        style={{ paddingLeft: '42px', backgroundColor: '#1e293b', color: 'var(--text-primary)' }}
                      >
                        <option value="ATM" style={{ backgroundColor: '#1e293b' }}>ATM nội địa</option>
                        <option value="CREDIT_CARD" style={{ backgroundColor: '#1e293b' }}>Credit card</option>
                        <option value="QR_CODE" style={{ backgroundColor: '#1e293b' }}>QR code</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Phương thức thanh toán</label>
                    <div className="input-container">
                      <Landmark size={16} className="input-icon" />
                      <select
                        className="form-control"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        disabled={creatingLink}
                        style={{ paddingLeft: '42px', backgroundColor: '#1e293b', color: 'var(--text-primary)' }}
                      >
                        {methodGroup === 'ATM' && (
                          <>
                            <option value="VCB" style={{ backgroundColor: '#1e293b' }}>Vietcombank (VCB)</option>
                            <option value="TCB" style={{ backgroundColor: '#1e293b' }}>Techcombank (TCB)</option>
                            <option value="BIDV" style={{ backgroundColor: '#1e293b' }}>Ngân hàng BIDV (BIDV)</option>
                          </>
                        )}
                        {methodGroup === 'CREDIT_CARD' && (
                          <>
                            <option value="VISA" style={{ backgroundColor: '#1e293b' }}>Visa</option>
                            <option value="MASTERCARD" style={{ backgroundColor: '#1e293b' }}>Mastercard</option>
                            <option value="JCB" style={{ backgroundColor: '#1e293b' }}>JCB</option>
                          </>
                        )}
                        {methodGroup === 'QR_CODE' && (
                          <>
                            <option value="VNPAY_QR" style={{ backgroundColor: '#1e293b' }}>VNPAY-QR</option>
                            <option value="MOMO_QR" style={{ backgroundColor: '#1e293b' }}>Ví MoMo</option>
                            <option value="ZALOPAY_QR" style={{ backgroundColor: '#1e293b' }}>Ví ZaloPay</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Thời hạn thanh toán</label>
                    <div className="input-container">
                      <Clock size={16} className="input-icon" />
                      <select
                        className="form-control"
                        value={expirationHours}
                        onChange={(e) => setExpirationHours(Number(e.target.value))}
                        disabled={creatingLink}
                        style={{ paddingLeft: '42px', backgroundColor: '#1e293b', color: 'var(--text-primary)' }}
                      >
                        <option value={1} style={{ backgroundColor: '#1e293b' }}>1 giờ</option>
                        <option value={2} style={{ backgroundColor: '#1e293b' }}>2 giờ</option>
                        <option value={7} style={{ backgroundColor: '#1e293b' }}>7 giờ</option>
                        <option value={12} style={{ backgroundColor: '#1e293b' }}>12 giờ</option>
                        <option value={24} style={{ backgroundColor: '#1e293b' }}>24 giờ (1 ngày)</option>
                        <option value={48} style={{ backgroundColor: '#1e293b' }}>48 giờ (2 ngày)</option>
                        <option value={168} style={{ backgroundColor: '#1e293b' }}>7 ngày</option>
                        <option value={720} style={{ backgroundColor: '#1e293b' }}>30 ngày</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Mô tả đơn hàng</label>
                    <div className="input-container">
                      <FileText size={16} className="input-icon" />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Thanh toán hóa đơn hàng hóa..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                        disabled={creatingLink}
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ marginTop: '8px' }}
                    disabled={creatingLink || balanceData?.status !== 2}
                  >
                    {creatingLink ? 'Đang tạo link...' : 'Sinh Link Thanh Toán'}
                  </button>
                </form>
              </div>

              {/* Hiển thị link đã tạo */}
              <div className="glass-card" style={{ padding: '30px', minHeight: '344px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {createdLink ? (
                  <div style={{ textAlign: 'center', animation: 'fadeIn 0.3s ease' }}>
                    <div style={{ 
                      display: 'inline-flex', 
                      padding: '12px', 
                      borderRadius: '50%', 
                      background: 'rgba(99, 102, 241, 0.1)', 
                      color: 'var(--primary)',
                      marginBottom: '16px'
                    }}>
                      <LinkIcon size={32} />
                    </div>
                    <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>Link thanh toán đã được tạo thành công!</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
                      Chia sẻ đường dẫn này cho khách hàng để họ tiến hành thanh toán đơn hàng.
                    </p>

                    <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                      <input 
                        type="text" 
                        readOnly 
                        value={createdLink} 
                        className="form-control" 
                        style={{ paddingLeft: '16px' }}
                      />
                      <button 
                        onClick={handleCopyLink} 
                        className="btn btn-outline" 
                        style={{ width: 'auto', padding: '12px', borderRadius: '12px' }}
                      >
                        {linkCopied ? <Check size={18} style={{ color: 'var(--secondary)' }} /> : <Clipboard size={18} />}
                      </button>
                    </div>

                    <a 
                      href={createdLink} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-secondary"
                      style={{ display: 'inline-flex', width: 'auto', padding: '10px 24px' }}
                    >
                      Mở trang Checkout (Khách hàng)
                    </a>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <LinkIcon size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                    <p style={{ fontSize: '14px' }}>Chưa có link thanh toán nào được khởi tạo trong phiên làm việc này.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Danh sách các hóa đơn/link thanh toán đã tạo */}
            <div className="glass-card" style={{ padding: '30px', display: 'flex', flexDirection: 'column' }}>
              <div className="card-header">
                <h2 className="card-title">Danh sách Hóa đơn & Link thanh toán</h2>
                <button onClick={fetchData} className="btn btn-outline" style={{ width: 'auto', padding: '8px 12px', borderRadius: '10px', fontSize: '13px', display: 'flex', gap: '6px' }}>
                  <RefreshCw size={14} /> Làm mới
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="empty-state">
                  <FileText size={48} className="empty-icon" />
                  <h3>Chưa có hóa đơn nào</h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Các hóa đơn và link thanh toán bạn tạo ra sẽ hiển thị ở đây.</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Mã hóa đơn</th>
                        <th>Số tiền</th>
                        <th>Nội dung</th>
                        <th>Phương thức</th>
                        <th>Trạng thái</th>
                        <th>Hạn thanh toán</th>
                        <th>Thời gian tạo</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => {
                        const ordStatusInfo = getOrderStatusLabel(ord.status);
                        const isPayable = ord.status === 1 || ord.status === 2;
                        const checkoutUrl = `http://localhost:5173/request/checkout/${ord.orderCode}`;
                        return (
                          <tr key={ord.orderCode}>
                            <td style={{ fontWeight: '600', fontFamily: 'monospace' }}>{ord.orderCode}</td>
                            <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{formatCurrency(ord.amount)}</td>
                            <td>{ord.description}</td>
                            <td>
                              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {getMethodFriendlyName(ord.methodGroup, ord.paymentMethod)}
                              </span>
                            </td>
                            <td>
                              <span className={`badge ${ordStatusInfo.class}`}>{ordStatusInfo.label}</span>
                            </td>
                            <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                              {new Date(ord.timeLimit).toLocaleString('vi-VN')}
                            </td>
                            <td style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                              {new Date(ord.timeCreated).toLocaleString('vi-VN')}
                            </td>
                            <td>
                              {isPayable ? (
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <a 
                                    href={checkoutUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline"
                                    style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', borderRadius: '8px' }}
                                  >
                                    Thanh toán
                                  </a>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(checkoutUrl);
                                      alert('Đã sao chép link thanh toán!');
                                    }}
                                    className="btn btn-outline"
                                    style={{ width: 'auto', padding: '6px', borderRadius: '8px' }}
                                    title="Copy Link"
                                  >
                                    <Clipboard size={14} />
                                  </button>
                                </div>
                              ) : (
                                <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Đã hoàn tất</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* RIGHT SIDEBAR MENU */}
      <div style={{
        position: 'fixed',
        right: 0,
        top: 0,
        bottom: 0,
        width: '320px',
        background: 'var(--panel-bg)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderLeft: '1px solid var(--panel-border)',
        padding: '32px 24px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        zIndex: 1000
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Logo / Brand */}
          <div className="brand" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wallet size={26} style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: '20px', fontWeight: '700', letterSpacing: '-0.5px', background: 'linear-gradient(135deg, #a78bfa 0%, #6366f1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              POS-GATEWAY
            </span>
          </div>

          {/* User Profile Info Card */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid var(--panel-border)',
            borderRadius: '16px',
            padding: '18px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div>
              <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>MERCHANT</span>
              <strong style={{ fontSize: '16px', color: 'var(--text-primary)' }}>{merchantName}</strong>
            </div>
            
            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.04)', paddingTop: '10px' }}>
              <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>TRẠNG THÁI</span>
              <div className={`badge ${balanceData?.status === 2 ? 'badge-withdraw' : 'badge-failed'}`} style={{ gap: '4px', fontSize: '12px', padding: '4px 10px', borderRadius: '8px' }}>
                {statusInfo.icon}
                {statusInfo.label}
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.04)', paddingTop: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
              Tài khoản: <span style={{ fontWeight: '500', color: 'var(--text-primary)' }}>{username}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="btn"
              style={{
                background: activeTab === 'dashboard' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'dashboard' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                justifyContent: 'flex-start',
                padding: '12px 16px',
                fontSize: '15px',
                borderRadius: '12px',
                boxShadow: activeTab === 'dashboard' ? '0 4px 12px rgba(99, 102, 241, 0.25)' : 'none'
              }}
            >
              <Wallet size={18} />
              Tổng quan Dashboard
            </button>
            <button
              onClick={() => setActiveTab('payment-link')}
              className="btn"
              style={{
                background: activeTab === 'payment-link' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'payment-link' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                justifyContent: 'flex-start',
                padding: '12px 16px',
                fontSize: '15px',
                borderRadius: '12px',
                boxShadow: activeTab === 'payment-link' ? '0 4px 12px rgba(99, 102, 241, 0.25)' : 'none'
              }}
            >
              <LinkIcon size={18} />
              Tạo Link Thanh Toán
            </button>
          </div>
        </div>

        {/* Bottom Logout Button */}
        <button
          onClick={handleLogout}
          className="btn btn-outline"
          style={{
            justifyContent: 'center',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '15px',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            color: '#f87171'
          }}
        >
          <LogOut size={16} />
          Đăng xuất
        </button>
      </div>

    </div>
  );
};

export default Dashboard;
