import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NeighborBulletins from './modules/NeighborBulletins';
import NeighborRequests from './modules/NeighborRequests';
import NeighborBills from './modules/NeighborBills';
import NeighborContractors from './modules/NeighborContractors';

export default function NeighborDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/neighbor/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-gray-900 text-white">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-gray-800">
            <h1 className="text-xl font-bold">HOA Platform</h1>
            <p className="text-sm text-gray-400">Neighbor Portal</p>
          </div>
          
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <Link
              to="/neighbor"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/neighbor') ? 'bg-gray-800' : ''}`}
            >
              Bulletin Board
            </Link>
            <Link
              to="/neighbor/requests"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/neighbor/requests') ? 'bg-gray-800' : ''}`}
            >
              Requests
            </Link>
            <Link
              to="/neighbor/bills"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/neighbor/bills') ? 'bg-gray-800' : ''}`}
            >
              Bills
            </Link>
            <Link
              to="/neighbor/contractors"
              className={`block px-4 py-2 rounded hover:bg-gray-800 ${isActive('/neighbor/contractors') ? 'bg-gray-800' : ''}`}
            >
              Contractors
            </Link>
          </nav>

          <div className="p-4 border-t border-gray-800">
            <div className="mb-2 text-sm">
              <p className="font-medium">{user?.firstName} {user?.lastName}</p>
              <p className="text-gray-400 text-xs">{user?.username}</p>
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
          <div className="px-6 py-4">
            <h2 className="text-2xl font-semibold text-gray-800">
              {location.pathname.split('/').pop()?.charAt(0).toUpperCase() + location.pathname.split('/').pop()?.slice(1) || 'Bulletin Board'}
            </h2>
          </div>
        </div>

        {/* Content area */}
        <div className="p-6">
          <Routes>
            <Route path="" element={<NeighborBulletins />} />
            <Route path="requests" element={<NeighborRequests />} />
            <Route path="bills" element={<NeighborBills />} />
            <Route path="contractors" element={<NeighborContractors />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
