import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import Login from './pages/Login';
import Register from './pages/Register';

import DonorDashboard from './pages/donor/DonorDashboard';
import PostFood from './pages/donor/PostFood';
import CookingPlan from './pages/donor/CookingPlan';

import ReceiverDashboard from './pages/receiver/ReceiverDashboard';
import RequestFood from './pages/receiver/RequestFood';

import Marketplace from './pages/customer/Marketplace';
import MyOrders from './pages/customer/MyOrders';
import CustomerDashboard from './pages/customer/CustomerDashboard';

import DeliveryDashboard from './pages/delivery/DeliveryDashboard';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';

import AIChat from './pages/AIChat';

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main>{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/unauthorized" element={<div className="min-h-screen flex items-center justify-center"><p className="text-gray-500 text-lg">Access denied. You don't have permission for this page.</p></div>} />

          {/* Donor */}
          <Route path="/donor" element={<ProtectedRoute roles={['DONOR']}><Layout><DonorDashboard /></Layout></ProtectedRoute>} />
          <Route path="/donor/post" element={<ProtectedRoute roles={['DONOR']}><Layout><PostFood /></Layout></ProtectedRoute>} />
          <Route path="/donor/cooking-plan" element={<ProtectedRoute roles={['DONOR']}><Layout><CookingPlan /></Layout></ProtectedRoute>} />

          {/* Receiver */}
          <Route path="/receiver" element={<ProtectedRoute roles={['RECEIVER']}><Layout><ReceiverDashboard /></Layout></ProtectedRoute>} />
          <Route path="/receiver/request" element={<ProtectedRoute roles={['RECEIVER']}><Layout><RequestFood /></Layout></ProtectedRoute>} />

          {/* Customer */}
          <Route path="/marketplace" element={<ProtectedRoute roles={['CUSTOMER']}><Layout><Marketplace /></Layout></ProtectedRoute>} />
          <Route path="/customer" element={<ProtectedRoute roles={['CUSTOMER']}><Layout><CustomerDashboard /></Layout></ProtectedRoute>} />
          <Route path="/customer/orders" element={<ProtectedRoute roles={['CUSTOMER']}><Layout><MyOrders /></Layout></ProtectedRoute>} />

          {/* Delivery */}
          <Route path="/delivery" element={<ProtectedRoute roles={['DELIVERY_PARTNER']}><Layout><DeliveryDashboard /></Layout></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><Layout><AdminDashboard /></Layout></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['ADMIN']}><Layout><AdminUsers /></Layout></ProtectedRoute>} />

          {/* AI Chat — all authenticated */}
          <Route path="/chat" element={<ProtectedRoute><Layout><AIChat /></Layout></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
