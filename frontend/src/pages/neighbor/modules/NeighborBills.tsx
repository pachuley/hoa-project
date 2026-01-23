import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import { Bill } from '../../../types';
import { format, startOfMonth, endOfMonth, eachMonthOfInterval, subMonths } from 'date-fns';

export default function NeighborBills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [evidence, setEvidence] = useState<File | null>(null);

  useEffect(() => {
    fetchBills();
  }, [selectedMonth]);

  const fetchBills = async () => {
    try {
      const month = format(selectedMonth, 'M');
      const year = format(selectedMonth, 'yyyy');
      const response = await api.get(`/bills?month=${month}&year=${year}`);
      setBills(response.data);
    } catch (error) {
      console.error('Failed to fetch bills:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadEvidence = async (billId: string) => {
    if (!evidence) return;
    const payment = bills.find(b => b.id === billId)?.payments?.[0];
    if (!payment) return;

    const formData = new FormData();
    formData.append('evidence', evidence);

    try {
      await api.post(`/bills/${billId}/payments/${payment.id}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSelectedBill(null);
      setEvidence(null);
      fetchBills();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to upload evidence');
    }
  };

  const months = eachMonthOfInterval({
    start: subMonths(new Date(), 11),
    end: new Date(),
  }).reverse();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Bills</h3>
        <select
          value={format(selectedMonth, 'yyyy-MM')}
          onChange={(e) => setSelectedMonth(new Date(e.target.value + '-01'))}
          className="px-4 py-2 border rounded"
        >
          {months.map((month) => (
            <option key={format(month, 'yyyy-MM')} value={format(month, 'yyyy-MM')}>
              {format(month, 'MMMM yyyy')}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-4">
        {bills.map((bill) => {
          const payment = bill.payments?.[0];
          return (
            <div key={bill.id} className="bg-white shadow rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold text-lg">{bill.title}</h4>
                  {bill.description && <p className="text-sm text-gray-600 mt-1">{bill.description}</p>}
                  <div className="mt-2 space-y-1">
                    <p className="text-sm"><strong>Amount:</strong> ${bill.amount.toFixed(2)}</p>
                    <p className="text-sm"><strong>Due Date:</strong> {new Date(bill.dueDate).toLocaleDateString()}</p>
                    <p className="text-sm">
                      <strong>Status:</strong>{' '}
                      <span className={`px-2 py-1 rounded text-xs ${
                        payment?.isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {payment?.isPaid ? 'Paid' : 'Unpaid'}
                      </span>
                    </p>
                    {payment?.evidenceUrl && (
                      <p className="text-sm">
                        <strong>Evidence:</strong>{' '}
                        <a href={`http://localhost:3005${payment.evidenceUrl}`} target="_blank" rel="noopener noreferrer" className="text-op-blue hover:text-op-blue/80 transition-colors">
                          View
                        </a>
                      </p>
                    )}
                  </div>
                  {bill.invoiceUrl && (
                    <a href={`http://localhost:3005${bill.invoiceUrl}`} target="_blank" rel="noopener noreferrer" className="text-op-blue hover:text-op-blue/80 text-sm mt-2 inline-block transition-colors">
                      View Invoice
                    </a>
                  )}
                </div>
                {!payment?.isPaid && (
                  <button
                    onClick={() => setSelectedBill(bill)}
                    className="px-4 py-2 bg-op-blue text-white rounded hover:bg-op-blue/90 transition-colors"
                  >
                    Upload Evidence
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Upload Payment Evidence</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Evidence File</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.png"
                  onChange={(e) => setEvidence(e.target.files?.[0] || null)}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button onClick={() => { setSelectedBill(null); setEvidence(null); }} className="px-4 py-2 border rounded">
                  Cancel
                </button>
                <button
                  onClick={() => handleUploadEvidence(selectedBill.id)}
                  disabled={!evidence}
                  className="px-4 py-2 bg-op-blue text-white rounded disabled:opacity-50 hover:bg-op-blue/90 transition-colors"
                >
                  Upload
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
