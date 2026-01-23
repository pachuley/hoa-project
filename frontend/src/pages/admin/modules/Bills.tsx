import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Bill, BillPayment } from '../../../types';

export default function Bills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<BillPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'bills' | 'payments'>('bills');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    dueDate: '',
    neighborhoodIds: [] as string[],
  });
  const [invoice, setInvoice] = useState<File | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<any[]>([]);

  useEffect(() => {
    fetchBills();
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

  const fetchBills = async () => {
    try {
      const selectedId = localStorage.getItem('selectedNeighborhoodId');
      const response = await api.get(`/bills${selectedId ? `?neighborhoodId=${selectedId}` : ''}`);
      setBills(response.data);
    } catch (error) {
      console.error('Failed to fetch bills:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async (billId: string) => {
    try {
      const response = await api.get(`/bills/${billId}/payments`);
      setPayments(response.data);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'neighborhoodIds') {
        formDataToSend.append(key, JSON.stringify(value));
      } else if (value) {
        formDataToSend.append(key, value);
      }
    });
    if (invoice) formDataToSend.append('invoice', invoice);

    try {
      await api.post('/bills', formDataToSend, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowModal(false);
      setFormData({ title: '', description: '', amount: '', dueDate: '', neighborhoodIds: [] });
      setInvoice(null);
      fetchBills();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to create bill');
    }
  };

  const handlePaymentStatusChange = async (paymentId: string, isPaid: boolean) => {
    try {
      await api.put(`/bills/${selectedBill?.id}/payments/${paymentId}`, { isPaid });
      if (selectedBill) fetchPayments(selectedBill.id);
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update payment');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex space-x-2">
          <button onClick={() => setActiveTab('bills')} className={`px-4 py-2 rounded transition-colors ${activeTab === 'bills' ? 'bg-op-blue text-white' : 'bg-op-grey/20'}`}>
            Bills
          </button>
          <button onClick={() => setActiveTab('payments')} className={`px-4 py-2 rounded transition-colors ${activeTab === 'payments' ? 'bg-op-blue text-white' : 'bg-op-grey/20'}`}>
            Payments
          </button>
        </div>
        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">
          Create Bill
        </button>
      </div>

      {activeTab === 'bills' && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {bills.map((bill) => (
                <tr key={bill.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">{bill.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">${bill.amount.toFixed(2)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(bill.dueDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <button onClick={() => { setSelectedBill(bill); setActiveTab('payments'); fetchPayments(bill.id); }} className="text-op-blue hover:text-op-blue/80 transition-colors">
                      View Payments
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'payments' && selectedBill && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="p-4 border-b">
            <h4 className="font-semibold">{selectedBill.title} - Payments</h4>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Neighbor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Evidence</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">{payment.neighbor?.firstName} {payment.neighbor?.lastName}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span className={`px-2 py-1 rounded ${payment.isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {payment.isPaid ? 'Paid' : 'Unpaid'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {payment.evidenceUrl ? (
                      <a href={`http://localhost:3005${payment.evidenceUrl}`} target="_blank" rel="noopener noreferrer" className="text-op-blue hover:text-op-blue/80 transition-colors">View</a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <button onClick={() => handlePaymentStatusChange(payment.id, !payment.isPaid)} className="text-op-blue hover:text-op-blue/80 transition-colors">
                      {payment.isPaid ? 'Mark Unpaid' : 'Mark Paid'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Create Bill</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" required placeholder="Title" className="w-full border rounded px-3 py-2" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              <textarea placeholder="Description" className="w-full border rounded px-3 py-2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              <input type="number" step="0.01" required placeholder="Amount" className="w-full border rounded px-3 py-2" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} />
              <input type="date" required className="w-full border rounded px-3 py-2" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} />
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
              <input type="file" accept=".pdf,.jpg,.png" onChange={(e) => setInvoice(e.target.files?.[0] || null)} className="w-full border rounded px-3 py-2" />
              <div className="flex justify-end space-x-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
