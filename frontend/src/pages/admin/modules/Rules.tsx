import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Rule } from '../../../types';

export default function Rules() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    hasFine: false,
    fineAmount: '',
    neighborhoodId: '',
  });

  useEffect(() => {
    fetchRules();
    fetchNeighborhoods();
  }, []);

  const fetchNeighborhoods = async () => {
    try {
      const response = await api.get('/neighborhoods');
      if (response.data.length > 0 && !formData.neighborhoodId) {
        setFormData({ ...formData, neighborhoodId: response.data[0].id });
      }
    } catch (error) {
      console.error('Failed to fetch neighborhoods:', error);
    }
  };

  const fetchRules = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/rules${selectedId ? `?neighborhoodId=${selectedId}` : ''}`);
      setRules(response.data);
    } catch (error) {
      console.error('Failed to fetch rules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/rules/${editing.id}`, formData);
      } else {
        await api.post('/rules', formData);
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ name: '', description: '', hasFine: false, fineAmount: '', neighborhoodId: '' });
      fetchRules();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save rule');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Rules</h3>
        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
          Create Rule
        </button>
      </div>
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fine</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rules.map((r) => (
              <tr key={r.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{r.name}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{r.description}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{r.hasFine ? `$${r.fineAmount}` : 'No'}</td>
                <td className="px-6 py-4 text-sm font-medium">
                  <button onClick={() => { setEditing(r); setFormData({ name: r.name, description: r.description, hasFine: r.hasFine, fineAmount: r.fineAmount?.toString() || '', neighborhoodId: r.neighborhoodId }); setShowModal(true); }} className="text-op-blue hover:text-op-blue/80 mr-4 transition-colors">Edit</button>
                  <button onClick={() => { if (confirm('Delete?')) api.delete(`/rules/${r.id}`).then(fetchRules); }} className="text-red-600 hover:text-red-900">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Rule' : 'Create Rule'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Name" className="w-full border rounded px-3 py-2" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              <textarea required placeholder="Description" className="w-full border rounded px-3 py-2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              <label className="flex items-center"><input type="checkbox" checked={formData.hasFine} onChange={(e) => setFormData({ ...formData, hasFine: e.target.checked })} className="mr-2" />Has Fine</label>
              {formData.hasFine && <input type="number" step="0.01" placeholder="Fine Amount" className="w-full border rounded px-3 py-2" value={formData.fineAmount} onChange={(e) => setFormData({ ...formData, fineAmount: e.target.value })} />}
              <div className="flex justify-end space-x-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
