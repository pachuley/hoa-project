import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import NeighborLogin from './pages/neighbor/NeighborLogin';
import NeighborDashboard from './pages/neighbor/NeighborDashboard';
import SetPassword from './pages/neighbor/SetPassword';

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({
  children,
  allowedRoles,
}) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      {/* Admin routes */}
      <Route path="/admin/login" element={!isAuthenticated ? <AdminLogin /> : <Navigate to="/admin" replace />} />
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['SUPERADMIN', 'ADMINISTRATOR', 'HOA_PRESIDENT']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Neighbor routes */}
      <Route path="/neighbor/login" element={!isAuthenticated ? <NeighborLogin /> : <Navigate to="/neighbor" replace />} />
      <Route path="/neighbor/set-password" element={<SetPassword />} />
      <Route
        path="/neighbor/*"
        element={
          <ProtectedRoute allowedRoles={['NEIGHBOR']}>
            <NeighborDashboard />
          </ProtectedRoute>
        }
      />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/admin/login" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
