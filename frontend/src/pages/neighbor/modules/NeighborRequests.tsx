import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Request } from '../../../types';

export default function NeighborRequests() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Request | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    phoneNumber: '',
    date: '',
    time: '',
    address: '',
  });
  const [images, setImages] = useState<File[]>([]);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await api.get('/requests');
      setRequests(response.data);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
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
        await api.put(`/requests/${editing.id}`, formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/requests', formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ title: '', description: '', phoneNumber: '', date: '', time: '', address: '' });
      setImages([]);
      fetchRequests();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to save request');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this request?')) return;
    try {
      await api.delete(`/requests/${id}`);
      fetchRequests();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete request');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">My Requests</h3>
        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
          Create Request
        </button>
      </div>
      <div className="space-y-4">
        {requests.map((req) => (
          <div key={req.id} className="bg-white shadow rounded-lg p-4">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-semibold">{req.title}</h4>
                  <span className={`text-xs px-2 py-1 rounded ${
                    req.status === 'ACCEPTED' ? 'bg-green-100 text-green-800' :
                    req.status === 'DENIED' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {req.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-2">{req.description}</p>
                {req.response && <p className="text-sm text-gray-700 mt-2"><strong>Response:</strong> {req.response}</p>}
                {req.images.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {req.images.map((img, i) => (
                      <img key={i} src={`http://localhost:3005${img}`} alt={`${req.title} ${i}`} className="w-full h-32 object-cover rounded" />
                    ))}
                  </div>
                )}
              </div>
              <div className="ml-4">
                {req.status === 'PENDING' && (
                  <>
                    <button onClick={() => { setEditing(req); setFormData({ title: req.title, description: req.description, phoneNumber: req.phoneNumber || '', date: req.date || '', time: req.time || '', address: req.address || '' }); setShowModal(true); }} className="text-op-blue text-sm mr-2 hover:text-op-blue/80 transition-colors">Edit</button>
                    <button onClick={() => handleDelete(req.id)} className="text-red-600 text-sm">Delete</button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editing ? 'Edit Request' : 'Create Request'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Title" className="w-full border rounded px-3 py-2" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              <textarea required placeholder="Description" className="w-full border rounded px-3 py-2" rows={4} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              <input type="tel" placeholder="Phone Number" className="w-full border rounded px-3 py-2" value={formData.phoneNumber} onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <input type="date" className="w-full border rounded px-3 py-2" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                <input type="time" className="w-full border rounded px-3 py-2" value={formData.time} onChange={(e) => setFormData({ ...formData, time: e.target.value })} />
              </div>
              <input type="text" placeholder="Address" className="w-full border rounded px-3 py-2" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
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
