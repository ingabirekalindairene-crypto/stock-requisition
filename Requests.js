import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status}</span>;
const PriorityBadge = ({ priority }) => <span className={`badge badge-${priority}`}>{priority}</span>;

const STATUSES = ['', 'pending', 'approved', 'rejected', 'purchased', 'paid', 'completed'];
const PRIORITIES = ['', 'low', 'medium', 'high', 'urgent'];
const DEPARTMENTS = ['', 'Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

export default function Requests() {
  const { isAdmin, isAccountant, isEmployee } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: '', department: '', priority: '', search: '', dateFrom: '', dateTo: '' });

  const fetchRequests = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const { data } = await API.get(`/requests?${params}`);
      setRequests(data.data);
      setPagination(data.pagination);
    } catch (e) {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchRequests(1); }, [filters]);

  const handleFilterChange = (e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const clearFilters = () => setFilters({ status: '', department: '', priority: '', search: '', dateFrom: '', dateTo: '' });

  return (
    <Layout title="Stock Requests">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>
          {isEmployee ? 'My Requests' : 'All Requests'}
          <span style={{ marginLeft: 8, fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>({pagination.total})</span>
        </h2>
        {(isEmployee || isAdmin) && (
          <button className="btn btn-primary" onClick={() => navigate('/requests/new')}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            New Request
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16, padding: '14px 16px' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="search-input-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input type="text" name="search" className="form-control search-input" placeholder="Search item, request #..." value={filters.search} onChange={handleFilterChange} />
          </div>
          <select name="status" className="form-control" style={{ width: 'auto' }} value={filters.status} onChange={handleFilterChange}>
            <option value="">All Statuses</option>
            {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <select name="priority" className="form-control" style={{ width: 'auto' }} value={filters.priority} onChange={handleFilterChange}>
            <option value="">All Priorities</option>
            {PRIORITIES.filter(Boolean).map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          {!isEmployee && (
            <select name="department" className="form-control" style={{ width: 'auto' }} value={filters.department} onChange={handleFilterChange}>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d || 'All Departments'}</option>)}
            </select>
          )}
          <input type="date" name="dateFrom" className="form-control" style={{ width: 'auto' }} value={filters.dateFrom} onChange={handleFilterChange} title="From date" />
          <input type="date" name="dateTo" className="form-control" style={{ width: 'auto' }} value={filters.dateTo} onChange={handleFilterChange} title="To date" />
          {Object.values(filters).some(Boolean) && (
            <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear</button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              <h3>No requests found</h3>
              <p>Try adjusting your filters or submit a new request.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Department</th>
                  <th>Priority</th>
                  <th>Status</th>
                  {!isEmployee && <th>Requested By</th>}
                  <th>Est. Cost</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{r.requestNumber}</code></td>
                    <td style={{ fontWeight: 500 }}>{r.itemName}</td>
                    <td>{r.quantity}</td>
                    <td>{r.department}</td>
                    <td><PriorityBadge priority={r.priority} /></td>
                    <td><StatusBadge status={r.status} /></td>
                    {!isEmployee && <td>{r.requestedBy?.firstName} {r.requestedBy?.lastName}<br /><small style={{ color: 'var(--text-muted)' }}>{r.requestedBy?.department}</small></td>}
                    <td>{r.estimatedCost ? `RWF ${Number(r.estimatedCost).toLocaleString()}` : '—'}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12, whiteSpace: 'nowrap' }}>{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/requests/${r.id}`)}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
            <div className="pagination">
              <button className="page-btn" disabled={pagination.page === 1} onClick={() => fetchRequests(pagination.page - 1)}>‹ Prev</button>
              {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn${p === pagination.page ? ' active' : ''}`} onClick={() => fetchRequests(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={pagination.page === pagination.pages} onClick={() => fetchRequests(pagination.page + 1)}>Next ›</button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
