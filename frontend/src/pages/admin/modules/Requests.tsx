import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Request } from '../../../types';

export default function Requests() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [response, setResponse] = useState('');
  const [status, setStatus] = useState<'ACCEPTED' | 'DENIED'>('ACCEPTED');
  const [createBulletin, setCreateBulletin] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/requests${selectedId ? `?neighborhoodId=${selectedId}` : ''}`);
      setRequests(response.data.filter((r: Request) => r.status === 'PENDING'));
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async () => {
    if (!selectedRequest || !response) return;
    try {
      await api.post(`/requests/${selectedRequest.id}/respond`, { response, status, createBulletin });
      setSelectedRequest(null);
      setResponse('');
      fetchRequests();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to respond');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4">Pending Requests</h3>
      <div className="space-y-4">
        {requests.map((req) => (
          <div key={req.id} className="bg-white shadow rounded-lg p-4">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold">{req.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{req.description}</p>
                <p className="text-xs text-gray-500 mt-2">From: {req.neighbor?.firstName} {req.neighbor?.lastName}</p>
                {req.images.length > 0 && <img src={`http://localhost:3005${req.images[0]}`} alt={req.title} className="mt-2 w-32 h-32 object-cover" />}
              </div>
              <button onClick={() => setSelectedRequest(req)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
                View & Respond
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{selectedRequest.title}</h3>
            <div className="space-y-4">
              <p><strong>Description:</strong> {selectedRequest.description}</p>
              {selectedRequest.phoneNumber && <p><strong>Phone:</strong> {selectedRequest.phoneNumber}</p>}
              {selectedRequest.address && <p><strong>Address:</strong> {selectedRequest.address}</p>}
              {selectedRequest.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {selectedRequest.images.map((img, i) => (
                    <img key={i} src={`http://localhost:3005${img}`} alt={`${selectedRequest.title} ${i}`} className="w-full h-32 object-cover" />
                  ))}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Response</label>
                <textarea
                  className="w-full border rounded px-3 py-2"
                  rows={4}
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder="Enter your response..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select className="w-full border rounded px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value as 'ACCEPTED' | 'DENIED')}>
                  <option value="ACCEPTED">Accept</option>
                  <option value="DENIED">Deny</option>
                </select>
              </div>
              {status === 'ACCEPTED' && (
                <label className="flex items-center">
                  <input type="checkbox" checked={createBulletin} onChange={(e) => setCreateBulletin(e.target.checked)} className="mr-2" />
                  Create Bulletin Board entry
                </label>
              )}
              <div className="flex justify-end space-x-2">
                <button onClick={() => setSelectedRequest(null)} className="px-4 py-2 border rounded">Cancel</button>
                <button onClick={handleRespond} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">Submit Response</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
