import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Neighbor, Neighborhood } from '../../../types';

export default function Neighbors() {
  const [neighbors, setNeighbors] = useState<Neighbor[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Neighbor | null>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    familySize: '1',
    numPets: '0',
    neighborhoodId: '',
  });

  useEffect(() => {
    fetchNeighborhoods();
    fetchNeighbors();
  }, [page]);

  const fetchNeighborhoods = async () => {
    try {
      const response = await api.get('/neighborhoods');
      setNeighborhoods(response.data);
      if (response.data.length > 0 && !formData.neighborhoodId) {
        setFormData({ ...formData, neighborhoodId: response.data[0].id });
      }
    } catch (error) {
      console.error('Failed to fetch neighborhoods:', error);
    }
  };

  const fetchNeighbors = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/neighbors?page=${page}&limit=10${selectedId ? `&neighborhoodId=${selectedId}` : ''}`);
      setNeighbors(response.data.data);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Failed to fetch neighbors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/neighbors/${editing.id}`, formData);
      } else {
        await api.post('/neighbors', formData);
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ firstName: '', lastName: '', email: '', phone: '', address: '', familySize: '1', numPets: '0', neighborhoodId: neighborhoods[0]?.id || '' });
      fetchNeighbors();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save neighbor');
    }
  };

  const handleEdit = (neighbor: Neighbor) => {
    setEditing(neighbor);
    setFormData({
      firstName: neighbor.firstName,
      lastName: neighbor.lastName,
      email: neighbor.email,
      phone: neighbor.phone || '',
      address: neighbor.address,
      familySize: neighbor.familySize.toString(),
      numPets: neighbor.numPets.toString(),
      neighborhoodId: neighbor.neighborhoodId,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this neighbor?')) return;
    try {
      await api.delete(`/neighbors/${id}`);
      fetchNeighbors();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete neighbor');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Neighbors</h3>
        <button
          onClick={() => {
            setEditing(null);
            setFormData({ firstName: '', lastName: '', email: '', phone: '', address: '', familySize: '1', numPets: '0', neighborhoodId: neighborhoods[0]?.id || '' });
            setShowModal(true);
          }}
          className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors"
        >
          Create Neighbor
        </button>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {neighbors.map((n) => (
              <tr key={n.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{n.firstName} {n.lastName}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{n.email}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{n.phone || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{n.address}</td>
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
        <div className="px-6 py-3 bg-gray-50 flex justify-between">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 border rounded disabled:opacity-50">
            Previous
          </button>
          <span className="py-2">Page {page} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 border rounded disabled:opacity-50">
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Neighbor' : 'Create Neighbor'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">First Name *</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last Name *</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email *</label>
                <input
                  type="email"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <input
                  type="tel"
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Address *</label>
                <input
                  type="text"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Family Size</label>
                  <input
                    type="number"
                    min="1"
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.familySize}
                    onChange={(e) => setFormData({ ...formData, familySize: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Number of Pets</label>
                  <input
                    type="number"
                    min="0"
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.numPets}
                    onChange={(e) => setFormData({ ...formData, numPets: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Neighborhood *</label>
                  <select
                    required
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    value={formData.neighborhoodId}
                    onChange={(e) => setFormData({ ...formData, neighborhoodId: e.target.value })}
                  >
                    {neighborhoods.map((n) => (
                      <option key={n.id} value={n.id}>{n.name}</option>
                    ))}
                  </select>
                </div>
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
