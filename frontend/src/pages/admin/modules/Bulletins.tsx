import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Bulletin } from '../../../types';

export default function Bulletins() {
  const [bulletins, setBulletins] = useState<Bulletin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Bulletin | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    phoneNumber: '',
    date: '',
    time: '',
    status: 'ACTIVE' as Bulletin['status'],
    neighborhoodId: '',
  });
  const [images, setImages] = useState<File[]>([]);

  useEffect(() => {
    fetchBulletins();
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

  const fetchBulletins = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/bulletins${selectedId ? `?neighborhoodId=${selectedId}` : ''}`);
      setBulletins(response.data);
    } catch (error) {
      console.error('Failed to fetch bulletins:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value) formDataToSend.append(key, value);
    });
    images.forEach((img) => formDataToSend.append('images', img));

    try {
      if (editing) {
        await api.put(`/bulletins/${editing.id}`, formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/bulletins', formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ title: '', description: '', phoneNumber: '', date: '', time: '', status: 'ACTIVE', neighborhoodId: '' });
      setImages([]);
      fetchBulletins();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save bulletin');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Bulletin Board</h3>
        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
          Create Bulletin
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bulletins.map((b) => (
          <div key={b.id} className="bg-white shadow rounded-lg p-4">
            <h4 className="font-semibold">{b.title}</h4>
            <p className="text-sm text-gray-600 mt-2">{b.description}</p>
            {b.images.length > 0 && <img src={`http://localhost:3005${b.images[0]}`} alt={b.title} className="mt-2 w-full h-32 object-cover" />}
            <div className="mt-2 flex justify-between">
              <span className={`text-xs px-2 py-1 rounded ${b.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{b.status}</span>
              <div>
                <button onClick={() => { setEditing(b); setFormData({ title: b.title, description: b.description || '', phoneNumber: b.phoneNumber || '', date: b.date || '', time: b.time || '', status: b.status, neighborhoodId: b.neighborhoodId }); setShowModal(true); }} className="text-op-blue text-sm mr-2 hover:text-op-blue/80 transition-colors">Edit</button>
                <button onClick={() => { if (confirm('Delete?')) api.delete(`/bulletins/${b.id}`).then(fetchBulletins); }} className="text-red-600 text-sm">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Bulletin' : 'Create Bulletin'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Title" className="w-full border rounded px-3 py-2" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              <textarea placeholder="Description" className="w-full border rounded px-3 py-2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              <input type="tel" placeholder="Phone Number" className="w-full border rounded px-3 py-2" value={formData.phoneNumber} onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <input type="date" className="w-full border rounded px-3 py-2" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                <input type="time" className="w-full border rounded px-3 py-2" value={formData.time} onChange={(e) => setFormData({ ...formData, time: e.target.value })} />
              </div>
              <select className="w-full border rounded px-3 py-2" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as Bulletin['status'] })}>
                <option value="ACTIVE">Active</option>
                <option value="EXPIRED">Expired</option>
              </select>
              <input type="file" multiple accept="image/*" onChange={(e) => setImages(Array.from(e.target.files || []))} className="w-full border rounded px-3 py-2" />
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
