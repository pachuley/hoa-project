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
    <div className="min-h-screen bg-op-cream">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-op-blue text-white">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-op-blue/20">
            <div className="flex items-center space-x-3 mb-2">
              <img src="/logo.png" alt="Owners Place" className="h-10 w-10" />
              <div>
                <h1 className="text-xl font-bold">Owners Place</h1>
                <p className="text-xs text-white/70">Neighbor Portal</p>
              </div>
            </div>
          </div>
          
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <Link
              to="/neighbor"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/neighbor') ? 'bg-op-blue/80' : ''}`}
            >
              Bulletin Board
            </Link>
            <Link
              to="/neighbor/requests"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/neighbor/requests') ? 'bg-op-blue/80' : ''}`}
            >
              Requests
            </Link>
            <Link
              to="/neighbor/bills"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/neighbor/bills') ? 'bg-op-blue/80' : ''}`}
            >
              Bills
            </Link>
            <Link
              to="/neighbor/contractors"
              className={`block px-4 py-2 rounded hover:bg-op-blue/80 transition-colors ${isActive('/neighbor/contractors') ? 'bg-op-blue/80' : ''}`}
            >
              Contractors
            </Link>
          </nav>

          <div className="p-4 border-t border-op-blue/20">
            <div className="mb-2 text-sm">
              <p className="font-medium">{user?.firstName} {user?.lastName}</p>
              <p className="text-white/70 text-xs">{user?.username}</p>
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
          <div className="px-6 py-4">
            <h2 className="text-2xl font-semibold text-op-blue">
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
