import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status}</span>;
const PriorityBadge = ({ priority }) => <span className={`badge badge-${priority}`}>{priority}</span>;

const WORKFLOW_STEPS = ['pending', 'approved', 'purchased', 'paid', 'completed'];

function WorkflowTracker({ status }) {
  const currentIdx = WORKFLOW_STEPS.indexOf(status);
  const isRejected = status === 'rejected';
  return (
    <div className="workflow" style={{ flexWrap: 'wrap', gap: 4 }}>
      {WORKFLOW_STEPS.map((step, i) => {
        const done = currentIdx > i;
        const active = currentIdx === i && !isRejected;
        return (
          <React.Fragment key={step}>
            <div className="workflow-step">
              <div className={`step-dot ${done ? 'done' : active ? 'active' : 'pending'}`}>
                {done ? '✓' : i + 1}
              </div>
              <span style={{ fontSize: 12, color: done || active ? 'var(--text)' : 'var(--text-muted)', fontWeight: done || active ? 600 : 400, whiteSpace: 'nowrap' }}>
                {step.charAt(0).toUpperCase() + step.slice(1)}
              </span>
            </div>
            {i < WORKFLOW_STEPS.length - 1 && <div className={`step-line ${done ? 'done' : 'pending'}`} />}
          </React.Fragment>
        );
      })}
      {isRejected && <div style={{ marginLeft: 8 }}><span className="badge badge-rejected">REJECTED</span></div>}
    </div>
  );
}

function StatusModal({ request, onClose, onUpdated }) {
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [actualCost, setActualCost] = useState('');
  const [loading, setLoading] = useState(false);

  const transitions = {
    pending: ['approved', 'rejected'],
    approved: ['purchased', 'rejected'],
    purchased: ['paid'],
    paid: ['completed'],
  };
  const options = transitions[request.status] || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!status) return toast.error('Please select a status');
    setLoading(true);
    try {
      await API.put(`/requests/${request.id}/status`, {
        status,
        rejectionReason: reason || undefined,
        notes: notes || undefined,
        actualCost: actualCost || undefined,
      });
      toast.success(`Status updated to ${status}`);
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Update Request Status</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">New Status <span className="required">*</span></label>
              <select className="form-control" value={status} onChange={e => setStatus(e.target.value)} required>
                <option value="">Select status...</option>
                {options.map(o => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
              </select>
            </div>
            {status === 'rejected' && (
              <div className="form-group">
                <label className="form-label">Rejection Reason <span className="required">*</span></label>
                <textarea className="form-control" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain the reason for rejection..." required />
              </div>
            )}
            {status === 'purchased' && (
              <div className="form-group">
                <label className="form-label">Actual Cost (RWF)</label>
                <input type="number" className="form-control" value={actualCost} onChange={e => setActualCost(e.target.value)} placeholder="Enter actual purchase cost" min="0" step="0.01" />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea className="form-control" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any additional notes..." />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !status}>
              {loading ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PaymentModal({ request, onClose, onUpdated }) {
  const [form, setForm] = useState({ amount: request.estimatedCost || '', paymentMethod: 'bank_transfer', transactionReference: '', notes: '' });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount) return toast.error('Amount is required');
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      fd.append('requestId', request.id);
      if (file) fd.append('receipt', file);
      await API.post('/payments', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Payment recorded successfully!');
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Record Payment & Upload Receipt</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20 }}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Amount (RWF) <span className="required">*</span></label>
                <input type="number" className="form-control" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required min="0" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="form-control" value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })}>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Transaction Reference</label>
              <input type="text" className="form-control" value={form.transactionReference} onChange={e => setForm({ ...form, transactionReference: e.target.value })} placeholder="e.g., TXN-001234" />
            </div>
            <div className="form-group">
              <label className="form-label">Upload Receipt (PDF/Image)</label>
              <div
                className={`file-upload-zone${dragging ? ' dragging' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) setFile(f); }}
                onClick={() => document.getElementById('receipt-input').click()}
              >
                <input id="receipt-input" type="file" accept=".pdf,.jpg,.jpeg,.png,.gif" style={{ display: 'none' }}
                  onChange={e => setFile(e.target.files[0])} />
                {file ? (
                  <div>
                    <p style={{ fontWeight: 500, color: 'var(--success)' }}>✓ {file.name}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div>
                    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--text-muted)', margin: '0 auto 8px', display: 'block' }}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Click or drag & drop receipt here</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>PDF, JPG, PNG up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Any payment notes..." />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-success" disabled={loading}>
              {loading ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isAccountant, isEmployee, user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => { fetchRequest(); }, [id]);

  const fetchRequest = async () => {
    try {
      const { data } = await API.get(`/requests/${id}`);
      setRequest(data.data);
    } catch {
      toast.error('Request not found');
      navigate('/requests');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this request?')) return;
    try {
      await API.delete(`/requests/${id}`);
      toast.success('Request deleted');
      navigate('/requests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete request');
    }
  };

  const downloadReceipt = async () => {
    try {
      const res = await API.get(`/payments/${request.payment.id}/receipt`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = request.payment.receiptOriginalName || 'receipt';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download receipt');
    }
  };

  if (loading) return <Layout title="Request Detail"><div className="page-loader"><div className="spinner" /></div></Layout>;
  if (!request) return null;

  const canUpdateStatus = (isAdmin || isAccountant) && !['rejected', 'completed'].includes(request.status);
  const canAddPayment = (isAdmin || isAccountant) && request.status === 'purchased' && !request.payment;
  const canDelete = (isEmployee && request.requestedById === user.id && request.status === 'pending') || isAdmin;

  return (
    <Layout title="Request Detail">
      {showStatusModal && <StatusModal request={request} onClose={() => setShowStatusModal(false)} onUpdated={fetchRequest} />}
      {showPaymentModal && <PaymentModal request={request} onClose={() => setShowPaymentModal(false)} onUpdated={fetchRequest} />}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/requests')} style={{ marginBottom: 8 }}>← Back</button>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>{request.itemName}</h2>
          <code style={{ fontSize: 13, background: '#f1f5f9', padding: '3px 8px', borderRadius: 4 }}>{request.requestNumber}</code>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canAddPayment && <button className="btn btn-success" onClick={() => setShowPaymentModal(true)}>💳 Record Payment</button>}
          {canUpdateStatus && <button className="btn btn-primary" onClick={() => setShowStatusModal(true)}>Update Status</button>}
          {canDelete && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
        </div>
      </div>

      {/* Workflow tracker */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <WorkflowTracker status={request.status} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        {/* Main details */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3 className="card-title">Request Details</h3></div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                  { label: 'Item Name', value: request.itemName },
                  { label: 'Quantity', value: request.quantity },
                  { label: 'Department', value: request.department },
                  { label: 'Priority', value: <PriorityBadge priority={request.priority} /> },
                  { label: 'Status', value: <StatusBadge status={request.status} /> },
                  { label: 'Estimated Cost', value: request.estimatedCost ? `RWF ${Number(request.estimatedCost).toLocaleString()}` : '—' },
                  { label: 'Actual Cost', value: request.actualCost ? `RWF ${Number(request.actualCost).toLocaleString()}` : '—' },
                  { label: 'Submitted', value: format(new Date(request.createdAt), 'PPpp') },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</p>
                    <p style={{ fontWeight: 500 }}>{value}</p>
                  </div>
                ))}
              </div>
              {request.description && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Description</p>
                  <p style={{ lineHeight: 1.7 }}>{request.description}</p>
                </div>
              )}
              {request.rejectionReason && (
                <div className="alert alert-danger" style={{ marginTop: 16 }}>
                  <strong>Rejection Reason:</strong> {request.rejectionReason}
                </div>
              )}
              {request.notes && (
                <div className="alert alert-info" style={{ marginTop: 16 }}>
                  <strong>Notes:</strong> {request.notes}
                </div>
              )}
            </div>
          </div>

          {/* Payment info */}
          {request.payment && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Payment Information</h3>
                <span className="badge badge-paid">Paid</span>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {[
                    { label: 'Amount', value: `RWF ${Number(request.payment.amount).toLocaleString()}` },
                    { label: 'Method', value: request.payment.paymentMethod.replace('_', ' ').toUpperCase() },
                    { label: 'Reference', value: request.payment.transactionReference || '—' },
                    { label: 'Processed By', value: `${request.payment.processedBy?.firstName} ${request.payment.processedBy?.lastName}` },
                    { label: 'Paid At', value: format(new Date(request.payment.paidAt), 'PPpp') },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</p>
                      <p style={{ fontWeight: 500 }}>{value}</p>
                    </div>
                  ))}
                </div>
                {request.payment.receiptPath && (
                  <div style={{ marginTop: 16 }}>
                    <button className="btn btn-secondary btn-sm" onClick={downloadReceipt}>
                      📥 Download Receipt ({request.payment.receiptOriginalName})
                    </button>
                  </div>
                )}
                {request.payment.notes && (
                  <div style={{ marginTop: 12, padding: '10px 12px', background: '#f8fafc', borderRadius: 6, fontSize: 13 }}>
                    <strong>Notes:</strong> {request.payment.notes}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><h3 className="card-title">Requester</h3></div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 600 }}>
                  {request.requestedBy?.firstName?.[0]}{request.requestedBy?.lastName?.[0]}
                </div>
                <div>
                  <p style={{ fontWeight: 600 }}>{request.requestedBy?.firstName} {request.requestedBy?.lastName}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{request.requestedBy?.email}</p>
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department: <strong>{request.requestedBy?.department}</strong></p>
            </div>
          </div>

          {request.approvedBy && (
            <div className="card" style={{ marginBottom: 16 }}>
              <div className="card-header"><h3 className="card-title">Approved By</h3></div>
              <div className="card-body">
                <p style={{ fontWeight: 600 }}>{request.approvedBy?.firstName} {request.approvedBy?.lastName}</p>
                {request.approvedAt && <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{format(new Date(request.approvedAt), 'PPp')}</p>}
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header"><h3 className="card-title">Timeline</h3></div>
            <div className="card-body">
              {[
                { label: 'Submitted', date: request.createdAt },
                { label: 'Approved', date: request.approvedAt },
                { label: 'Purchased', date: request.purchasedAt },
                { label: 'Paid', date: request.paidAt },
                { label: 'Completed', date: request.completedAt },
              ].filter(t => t.date).map(({ label, date }) => (
                <div key={label} style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', marginTop: 6, flexShrink: 0 }} />
                  <div>
                    <p style={{ fontWeight: 500, fontSize: 13 }}>{label}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(date), 'PPp')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
