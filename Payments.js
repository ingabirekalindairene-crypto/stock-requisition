import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const navigate = useNavigate();

  const fetchPayments = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await API.get(`/payments?page=${page}&limit=15`);
      setPayments(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPayments(); }, []);

  const downloadReceipt = async (payment, e) => {
    e.stopPropagation();
    try {
      const res = await API.get(`/payments/${payment.id}/receipt`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = payment.receiptOriginalName || 'receipt';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download receipt');
    }
  };

  const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <Layout title="Payments">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Payment Records</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>All processed payments and receipts</p>
        </div>
        {payments.length > 0 && (
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total (this page)</p>
            <p style={{ fontWeight: 700, fontSize: 18, color: 'var(--primary)' }}>RWF {totalAmount.toLocaleString()}</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : payments.length === 0 ? (
            <div className="empty-state">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              <h3>No payments yet</h3>
              <p>Payments will appear here after processing purchased requests.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Item</th>
                  <th>Department</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Processed By</th>
                  <th>Date</th>
                  <th>Receipt</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/requests/${p.request?.id}`)}>
                    <td><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{p.request?.requestNumber}</code></td>
                    <td style={{ fontWeight: 500 }}>{p.request?.itemName}</td>
                    <td>{p.request?.requestedBy?.department}</td>
                    <td style={{ fontWeight: 600, color: 'var(--success)' }}>RWF {Number(p.amount).toLocaleString()}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.paymentMethod.replace('_', ' ')}</td>
                    <td>{p.transactionReference || '—'}</td>
                    <td>{p.processedBy?.firstName} {p.processedBy?.lastName}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{format(new Date(p.paidAt), 'PP')}</td>
                    <td>
                      {p.receiptPath ? (
                        <span className="badge badge-approved">✓ Uploaded</span>
                      ) : (
                        <span className="badge badge-pending">No receipt</span>
                      )}
                    </td>
                    <td>
                      {p.receiptPath && (
                        <button className="btn btn-secondary btn-sm" onClick={(e) => downloadReceipt(p, e)}>📥</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {pagination.pages > 1 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
            <div className="pagination">
              <button className="page-btn" disabled={pagination.page === 1} onClick={() => fetchPayments(pagination.page - 1)}>‹</button>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn${p === pagination.page ? ' active' : ''}`} onClick={() => fetchPayments(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={pagination.page === pagination.pages} onClick={() => fetchPayments(pagination.page + 1)}>›</button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
