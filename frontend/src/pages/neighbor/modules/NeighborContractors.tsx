import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Contractor } from '../../../types';

export default function NeighborContractors() {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContractors();
  }, []);

  const fetchContractors = async () => {
    try {
      const response = await api.get('/contractors');
      setContractors(response.data);
    } catch (error) {
      console.error('Failed to fetch contractors:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4">Sanctioned Contractors</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contractors.map((contractor) => (
          <div key={contractor.id} className="bg-white shadow rounded-lg p-4">
            {contractor.imageUrl && (
              <img
                src={`http://localhost:3005${contractor.imageUrl}`}
                alt={contractor.name}
                className="w-full h-48 object-cover rounded mb-4"
              />
            )}
            <h4 className="font-semibold text-lg mb-2">{contractor.name}</h4>
            {contractor.phone && <p className="text-sm text-gray-600 mb-1">Phone: {contractor.phone}</p>}
            {contractor.email && <p className="text-sm text-gray-600 mb-1">Email: {contractor.email}</p>}
            {contractor.description && <p className="text-sm text-gray-600 mt-2">{contractor.description}</p>}
            {contractor.certifications.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium mb-1">Certifications:</p>
                <ul className="text-sm text-gray-600 list-disc list-inside">
                  {contractor.certifications.map((cert, i) => (
                    <li key={i}>{cert}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
      {contractors.length === 0 && (
        <div className="text-center py-12 text-gray-500">No contractors available</div>
      )}
    </div>
  );
}
