import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../utils/api';
import { Neighborhood } from '../../../types';

export default function NeighborhoodSelector() {
  const { user } = useAuth();
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (user?.role === 'SUPERADMIN' || user?.role === 'ADMINISTRATOR') {
      fetchNeighborhoods();
    }
  }, [user]);

  const fetchNeighborhoods = async () => {
    try {
      const response = await api.get('/neighborhoods');
      setNeighborhoods(response.data);
      
      // Load saved selection from localStorage
      const saved = localStorage.getItem('selectedNeighborhoodId');
      if (saved && response.data.find((n: Neighborhood) => n.id === saved)) {
        setSelectedId(saved);
      }
    } catch (error) {
      console.error('Failed to fetch neighborhoods:', error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedId(value);
    localStorage.setItem('selectedNeighborhoodId', value);
    window.location.reload(); // Reload to apply filter
  };

  if (user?.role === 'HOA_PRESIDENT') {
    return null; // HOA President doesn't get a selector
  }

  return (
    <div className="flex items-center space-x-2">
      <label htmlFor="neighborhood-select" className="text-sm font-medium text-gray-700">
        Neighborhood:
      </label>
      <select
        id="neighborhood-select"
        value={selectedId}
        onChange={handleChange}
        className="px-3 py-2 border border-op-grey/30 rounded-md shadow-sm focus:outline-none focus:ring-op-blue focus:border-op-blue bg-white text-op-blue"
      >
        <option value="">All Neighborhoods</option>
        {neighborhoods.map((neighborhood) => (
          <option key={neighborhood.id} value={neighborhood.id}>
            {neighborhood.name}
          </option>
        ))}
      </select>
    </div>
  );
}
