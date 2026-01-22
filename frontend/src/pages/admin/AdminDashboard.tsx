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
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-gray-900 text-white">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-800">
            <h1 className="text-xl font-bold">HOA Platform</h1>
            <p className="text-sm text-gray-400">Admin Backoffice</p>
          </div>
          
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {canAccessUsers && (
              <Link
                to="/admin/users"
                className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/users') ? 'bg-gray-800' : ''}`}
              >
                Users
              </Link>
            )}
            {canAccessAdmin && (
              <Link
                to="/admin/neighborhoods"
                className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/neighborhoods') ? 'bg-gray-800' : ''}`}
              >
                Neighborhoods
              </Link>
            )}
            <Link
              to="/admin/neighbors"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/neighbors') ? 'bg-gray-800' : ''}`}
            >
              Neighbors
            </Link>
            <Link
              to="/admin/rules"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/rules') ? 'bg-gray-800' : ''}`}
            >
              Rules
            </Link>
            <Link
              to="/admin/bulletins"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/bulletins') ? 'bg-gray-800' : ''}`}
            >
              Bulletin Board
            </Link>
            <Link
              to="/admin/requests"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/requests') ? 'bg-gray-800' : ''}`}
            >
              Requests
            </Link>
            <Link
              to="/admin/bills"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/bills') ? 'bg-gray-800' : ''}`}
            >
              Bills
            </Link>
            <Link
              to="/admin/contractors"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/admin/contractors') ? 'bg-gray-800' : ''}`}
            >
              Contractors
            </Link>
          </nav>

          <div className="p-4 border-t border-gray-800">
            <div className="mb-2 text-sm">
              <p className="font-medium">{user?.username}</p>
              <p className="text-gray-400 text-xs">{user?.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        {/* Top bar */}
        <div className="bg-white shadow-sm border-b">
          <div className="px-6 py-4 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-800">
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
