import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Checkout from './pages/Checkout';
import MockBankVerify from './pages/MockBankVerify';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentCancel from './pages/PaymentCancel';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        {/* Auth & Dashboard */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* Checkout Flow */}
        <Route path="/request/checkout/:orderCode" element={<Checkout />} />
        <Route path="/mock-bank/3ds-verify" element={<MockBankVerify />} />
        <Route path="/request/checkout/success/:orderCode" element={<PaymentSuccess />} />
        <Route path="/request/checkout/cancel/:orderCode" element={<PaymentCancel />} />
        
        {/* Default Redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
