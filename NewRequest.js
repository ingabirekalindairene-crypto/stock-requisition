import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

export default function NewRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    itemName: '',
    quantity: '',
    description: '',
    priority: 'medium',
    department: user?.department || '',
    estimatedCost: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.itemName.trim()) errs.itemName = 'Item name is required';
    if (!form.quantity || form.quantity < 1) errs.quantity = 'Quantity must be at least 1';
    if (!form.department) errs.department = 'Department is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const payload = { ...form, quantity: parseInt(form.quantity) };
      if (!payload.estimatedCost) delete payload.estimatedCost;
      const { data } = await API.post('/requests', payload);
      toast.success('Request submitted successfully!');
      navigate(`/requests/${data.data.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="New Stock Request">
      <div style={{ maxWidth: 680 }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Submit New Request</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Fill in the details below to request stock items.</p>
        </div>

        <div className="card">
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Item Name <span className="required">*</span></label>
                <input type="text" name="itemName" className={`form-control${errors.itemName ? ' error' : ''}`}
                  placeholder="e.g., A4 Paper Ream, Laptop Battery..." value={form.itemName} onChange={handleChange} />
                {errors.itemName && <p className="form-error">{errors.itemName}</p>}
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Quantity <span className="required">*</span></label>
                  <input type="number" name="quantity" className={`form-control${errors.quantity ? ' error' : ''}`}
                    placeholder="1" min="1" value={form.quantity} onChange={handleChange} />
                  {errors.quantity && <p className="form-error">{errors.quantity}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Cost (RWF)</label>
                  <input type="number" name="estimatedCost" className="form-control"
                    placeholder="Optional" min="0" step="0.01" value={form.estimatedCost} onChange={handleChange} />
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Department <span className="required">*</span></label>
                  <select name="department" className={`form-control${errors.department ? ' error' : ''}`} value={form.department} onChange={handleChange}>
                    <option value="">Select department</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  {errors.department && <p className="form-error">{errors.department}</p>}
                </div>
                <div className="form-group">
                  <label className="form-label">Priority Level</label>
                  <select name="priority" className="form-control" value={form.priority} onChange={handleChange}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description / Justification</label>
                <textarea name="description" className="form-control" rows={4}
                  placeholder="Explain why this item is needed, how it will be used, any specific specifications..."
                  value={form.description} onChange={handleChange} style={{ resize: 'vertical' }} />
              </div>

              {/* Priority indicator */}
              {form.priority === 'urgent' && (
                <div className="alert alert-warning">
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  <span>Urgent requests will be flagged for immediate attention by accountants.</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/requests')}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
