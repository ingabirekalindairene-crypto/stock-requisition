import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Requests from './pages/Requests';
import NewRequest from './pages/NewRequest';
import RequestDetail from './pages/RequestDetail';
import Payments from './pages/Payments';
import Reports from './pages/Reports';
import Users from './pages/Users';
import Notifications from './pages/Notifications';

// Route guards
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--secondary)' }}>
      <div>
        <div className="spinner" style={{ borderTopColor: '#3b82f6' }} />
        <p style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginTop: 12, fontSize: 14 }}>Loading...</p>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

      {/* Protected */}
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/requests" element={<PrivateRoute><Requests /></PrivateRoute>} />
      <Route path="/requests/new" element={<PrivateRoute><RoleRoute roles={['employee', 'admin']}><NewRequest /></RoleRoute></PrivateRoute>} />
      <Route path="/requests/:id" element={<PrivateRoute><RequestDetail /></PrivateRoute>} />
      <Route path="/payments" element={<PrivateRoute><RoleRoute roles={['accountant', 'admin']}><Payments /></RoleRoute></PrivateRoute>} />
      <Route path="/reports" element={<PrivateRoute><RoleRoute roles={['accountant', 'admin']}><Reports /></RoleRoute></PrivateRoute>} />
      <Route path="/users" element={<PrivateRoute><RoleRoute roles={['admin']}><Users /></RoleRoute></PrivateRoute>} />
      <Route path="/notifications" element={<PrivateRoute><Notifications /></PrivateRoute>} />

      {/* Default */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: { fontSize: 14, borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' },
              success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
          <AppRoutes />
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
