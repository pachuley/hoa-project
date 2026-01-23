import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Users from './modules/Users';
import Neighborhoods from './modules/Neighborhoods';
import Neighbors from './modules/Neighbors';
import Rules from './modules/Rules';
import Bulletins from './modules/Bulletins';
import Requests from './modules/Requests';
import Bills from './modules/Bills';
import Contractors from './modules/Contractors';
import NeighborhoodSelector from './components/NeighborhoodSelector';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const isActive = (path: string) => location.pathname === path;

  const canAccessUsers = user?.role === 'SUPERADMIN';
  const canAccessAdmin = user?.role === 'SUPERADMIN' || user?.role === 'ADMINISTRATOR';

  return (
    <div className="min-h-screen bg-op-cream">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-op-blue text-white">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-op-blue/20">
            <div className="flex items-center space-x-3 mb-2">
              <img src="/logo.png" alt="Owners Place" className="h-10 w-10" />
              <div>
                <h1 className="text-xl font-bold">Owners Place</h1>
                <p className="text-xs text-white/70">Admin Backoffice</p>
              </div>
            </div>
          </div>
          
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {canAccessUsers && (
              <Link
                to="/admin/users"
                className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/users') ? 'bg-op-blue/80' : ''}`}
              >
                Users
              </Link>
            )}
            {canAccessAdmin && (
              <Link
                to="/admin/neighborhoods"
                className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/neighborhoods') ? 'bg-op-blue/80' : ''}`}
              >
                Neighborhoods
              </Link>
            )}
            <Link
              to="/admin/neighbors"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/neighbors') ? 'bg-op-blue/80' : ''}`}
            >
              Neighbors
            </Link>
            <Link
              to="/admin/rules"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/rules') ? 'bg-op-blue/80' : ''}`}
            >
              Rules
            </Link>
            <Link
              to="/admin/bulletins"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/bulletins') ? 'bg-op-blue/80' : ''}`}
            >
              Bulletin Board
            </Link>
            <Link
              to="/admin/requests"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/requests') ? 'bg-op-blue/80' : ''}`}
            >
              Requests
            </Link>
            <Link
              to="/admin/bills"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/bills') ? 'bg-op-blue/80' : ''}`}
            >
              Bills
            </Link>
            <Link
              to="/admin/contractors"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/admin/contractors') ? 'bg-op-blue/80' : ''}`}
            >
              Contractors
            </Link>
          </nav>

          <div className="p-4 border-t border-op-blue/20">
            <div className="mb-2 text-sm">
              <p className="font-medium">{user?.username}</p>
              <p className="text-white/70 text-xs">{user?.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full px-4 py-2 bg-op-brown hover:bg-op-brown/80 rounded text-sm transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        {/* Top bar */}
        <div className="bg-white shadow-sm border-b border-op-grey/20">
          <div className="px-6 py-4 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-op-blue">
              {location.pathname.split('/').pop()?.charAt(0).toUpperCase() + location.pathname.split('/').pop()?.slice(1) || 'Dashboard'}
            </h2>
            {(user?.role === 'SUPERADMIN' || user?.role === 'ADMINISTRATOR') && (
              <NeighborhoodSelector />
            )}
          </div>
        </div>

        {/* Content area */}
        <div className="p-6">
          <Routes>
            {canAccessUsers && <Route path="users" element={<Users />} />}
            {canAccessAdmin && <Route path="neighborhoods" element={<Neighborhoods />} />}
            <Route path="neighbors" element={<Neighbors />} />
            <Route path="rules" element={<Rules />} />
            <Route path="bulletins" element={<Bulletins />} />
            <Route path="requests" element={<Requests />} />
            <Route path="bills" element={<Bills />} />
            <Route path="contractors" element={<Contractors />} />
            <Route path="" element={<div className="text-center py-12"><p className="text-gray-500">Select a module from the sidebar</p></div>} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
