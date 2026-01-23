import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Neighborhood } from '../../../types';

export default function Neighborhoods() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Neighborhood | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    latitude: '',
    longitude: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
  });

  useEffect(() => {
    fetchNeighborhoods();
  }, []);

  const fetchNeighborhoods = async () => {
    try {
      const response = await api.get('/neighborhoods');
      setNeighborhoods(response.data);
    } catch (error) {
      console.error('Failed to fetch neighborhoods:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/neighborhoods/${editing.id}`, formData);
      } else {
        await api.post('/neighborhoods', formData);
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ name: '', address: '', latitude: '', longitude: '', adminName: '', adminEmail: '', adminPhone: '' });
      fetchNeighborhoods();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save neighborhood');
    }
  };

  const handleEdit = (neighborhood: Neighborhood) => {
    setEditing(neighborhood);
    setFormData({
      name: neighborhood.name,
      address: neighborhood.address || '',
      latitude: neighborhood.latitude?.toString() || '',
      longitude: neighborhood.longitude?.toString() || '',
      adminName: neighborhood.adminName || '',
      adminEmail: neighborhood.adminEmail || '',
      adminPhone: neighborhood.adminPhone || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this neighborhood?')) return;
    try {
      await api.delete(`/neighborhoods/${id}`);
      fetchNeighborhoods();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete neighborhood');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Neighborhoods</h3>
        <button
          onClick={() => {
            setEditing(null);
            setFormData({ name: '', address: '', latitude: '', longitude: '', adminName: '', adminEmail: '', adminPhone: '' });
            setShowModal(true);
          }}
          className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors"
        >
          Create Neighborhood
        </button>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Admin</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {neighborhoods.map((n) => (
              <tr key={n.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{n.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{n.address || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{n.adminName || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button onClick={() => handleEdit(n)} className="text-op-blue hover:text-op-blue/80 mr-4 transition-colors">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(n.id)} className="text-red-600 hover:text-red-900">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Neighborhood' : 'Create Neighborhood'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Name *</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <input
                  type="text"
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Admin Name</label>
                <input
                  type="text"
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.adminName}
                  onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Admin Email</label>
                <input
                  type="email"
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.adminEmail}
                  onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Admin Phone</label>
                <input
                  type="tel"
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.adminPhone}
                  onChange={(e) => setFormData({ ...formData, adminPhone: e.target.value })}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-op-blue text-white rounded-md hover:bg-op-blue/90 transition-colors">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
