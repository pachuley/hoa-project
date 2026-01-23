import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Contractor } from '../../../types';

export default function Contractors() {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Contractor | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    certifications: [] as string[],
    phone: '',
    email: '',
    description: '',
    neighborhoodIds: [] as string[],
  });
  const [image, setImage] = useState<File | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<any[]>([]);
  const [certInput, setCertInput] = useState('');

  useEffect(() => {
    fetchContractors();
    fetchNeighborhoods();
  }, []);

  const fetchNeighborhoods = async () => {
    try {
      const response = await api.get('/neighborhoods');
      setNeighborhoods(response.data);
    } catch (error) {
      console.error('Failed to fetch neighborhoods:', error);
    }
  };

  const fetchContractors = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/contractors${selectedId ? `?neighborhoodId=${selectedId}` : ''}`);
      setContractors(response.data);
    } catch (error) {
      console.error('Failed to fetch contractors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'neighborhoodIds' || key === 'certifications') {
        formDataToSend.append(key, JSON.stringify(value));
      } else if (value) {
        formDataToSend.append(key, value);
      }
    });
    if (image) formDataToSend.append('image', image);

    try {
      if (editing) {
        await api.put(`/contractors/${editing.id}`, formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/contractors', formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ name: '', certifications: [], phone: '', email: '', description: '', neighborhoodIds: [] });
      setImage(null);
      fetchContractors();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save contractor');
    }
  };

  const addCertification = () => {
    if (certInput.trim()) {
      setFormData({ ...formData, certifications: [...formData.certifications, certInput.trim()] });
      setCertInput('');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Contractors</h3>
        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
          Create Contractor
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contractors.map((c) => (
          <div key={c.id} className="bg-white shadow rounded-lg p-4">
            {c.imageUrl && <img src={`http://localhost:3005${c.imageUrl}`} alt={c.name} className="w-full h-32 object-cover mb-2" />}
            <h4 className="font-semibold">{c.name}</h4>
            {c.phone && <p className="text-sm text-gray-600">Phone: {c.phone}</p>}
            {c.email && <p className="text-sm text-gray-600">Email: {c.email}</p>}
            {c.description && <p className="text-sm text-gray-600 mt-2">{c.description}</p>}
            {c.certifications.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium">Certifications:</p>
                <ul className="text-xs text-gray-600 list-disc list-inside">
                  {c.certifications.map((cert, i) => (
                    <li key={i}>{cert}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-2">
              <button onClick={() => { setEditing(c); setFormData({ name: c.name, certifications: c.certifications, phone: c.phone || '', email: c.email || '', description: c.description || '', neighborhoodIds: c.neighborhoods?.map(n => n.neighborhood.id) || [] }); setShowModal(true); }} className="text-op-blue text-sm mr-2 hover:text-op-blue/80 transition-colors">Edit</button>
              <button onClick={() => { if (confirm('Delete?')) api.delete(`/contractors/${c.id}`).then(fetchContractors); }} className="text-red-600 text-sm">Delete</button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Contractor' : 'Create Contractor'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Name" className="w-full border rounded px-3 py-2" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              <input type="tel" placeholder="Phone" className="w-full border rounded px-3 py-2" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              <input type="email" placeholder="Email" className="w-full border rounded px-3 py-2" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              <textarea placeholder="Description" className="w-full border rounded px-3 py-2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Certifications</label>
                <div className="flex space-x-2 mb-2">
                  <input type="text" className="flex-1 border rounded px-3 py-2" value={certInput} onChange={(e) => setCertInput(e.target.value)} placeholder="Add certification" />
                  <button type="button" onClick={addCertification} className="px-4 py-2 bg-gray-200 rounded">Add</button>
                </div>
                <ul className="text-sm">
                  {formData.certifications.map((cert, i) => (
                    <li key={i} className="flex justify-between items-center">
                      <span>{cert}</span>
                      <button type="button" onClick={() => setFormData({ ...formData, certifications: formData.certifications.filter((_, idx) => idx !== i) })} className="text-red-600">Remove</button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Neighborhoods (multiple)</label>
                <select
                  multiple
                  className="w-full border rounded px-3 py-2"
                  value={formData.neighborhoodIds}
                  onChange={(e) => setFormData({ ...formData, neighborhoodIds: Array.from(e.target.selectedOptions, option => option.value) })}
                >
                  {neighborhoods.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
              </div>
              <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} className="w-full border rounded px-3 py-2" />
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
