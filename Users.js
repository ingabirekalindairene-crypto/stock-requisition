import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const DEPARTMENTS = ['Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

function UserModal({ user, onClose, onSaved }) {
  const isEdit = !!user;
  const [form, setForm] = useState(
    isEdit
      ? { firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role, department: user.department || '', phone: user.phone || '', isActive: user.isActive }
      : { firstName: '', lastName: '', email: '', password: '', role: 'employee', department: '', phone: '', isActive: true }
  );
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: val });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await API.put(`/users/${user.id}`, form);
        toast.success('User updated successfully');
      } else {
        await API.post('/users', form);
        toast.success('User created successfully');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{isEdit ? 'Edit User' : 'Create New User'}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22 }}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" name="firstName" className="form-control" value={form.firstName} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" name="lastName" className="form-control" value={form.lastName} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email <span className="required">*</span></label>
              <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required disabled={isEdit} />
            </div>
            {!isEdit && (
              <div className="form-group">
                <label className="form-label">Password <span className="required">*</span></label>
                <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required minLength={6} placeholder="Min 6 characters" />
              </div>
            )}
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select name="role" className="form-control" value={form.role} onChange={handleChange}>
                  <option value="employee">Employee</option>
                  <option value="accountant">Accountant</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select name="department" className="form-control" value={form.department} onChange={handleChange}>
                  <option value="">Select department</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="tel" name="phone" className="form-control" value={form.phone} onChange={handleChange} placeholder="+250 700 000 000" />
            </div>
            {isEdit && (
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="checkbox" name="isActive" id="isActive" checked={form.isActive} onChange={handleChange} style={{ width: 16, height: 16 }} />
                <label htmlFor="isActive" className="form-label" style={{ margin: 0 }}>Account is Active</label>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: '', role: '', isActive: '' });
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [stats, setStats] = useState(null);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      Object.entries(filters).forEach(([k, v]) => { if (v !== '') params.set(k, v); });
      const { data } = await API.get(`/users?${params}`);
      setUsers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchStats = async () => {
    try {
      const { data } = await API.get('/users/stats');
      setStats(data.data);
    } catch {}
  };

  useEffect(() => { fetchUsers(1); }, [filters]);
  useEffect(() => { fetchStats(); }, []);

  const handleFilterChange = (e) => setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const toggleStatus = async (user) => {
    if (user.id === currentUser.id) return toast.error('Cannot deactivate your own account');
    try {
      await API.put(`/users/${user.id}/toggle-status`);
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`);
      fetchUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const deleteUser = async (user) => {
    if (user.id === currentUser.id) return toast.error('Cannot delete your own account');
    if (!window.confirm(`Delete ${user.firstName} ${user.lastName}? This cannot be undone.`)) return;
    try {
      await API.delete(`/users/${user.id}`);
      toast.success('User deleted');
      fetchUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  return (
    <Layout title="User Management">
      {(showModal || editUser) && (
        <UserModal
          user={editUser}
          onClose={() => { setShowModal(false); setEditUser(null); }}
          onSaved={() => { fetchUsers(1); fetchStats(); }}
        />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Manage Users</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Total: {pagination.total} users</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Add User
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          {[
            { label: 'Total Users', value: stats.totalUsers, color: '#dbeafe', iconColor: '#2563eb' },
            { label: 'Total Requests', value: stats.totalRequests, color: '#fef3c7', iconColor: '#d97706' },
            { label: 'Pending Requests', value: stats.pendingRequests, color: '#fee2e2', iconColor: '#dc2626' },
            { label: 'Completed', value: stats.completedRequests, color: '#d1fae5', iconColor: '#059669' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.color }}>
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke={s.iconColor}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              </div>
              <div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Role breakdown */}
      {stats?.usersByRole && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {stats.usersByRole.map(r => (
            <div key={r.role} style={{ background: 'white', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px', display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={`badge badge-${r.role}`}>{r.role}</span>
              <span style={{ fontWeight: 700, fontSize: 18 }}>{r.count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16, padding: '14px 16px' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="search-input-wrap">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input type="text" name="search" className="form-control search-input" placeholder="Search by name or email..." value={filters.search} onChange={handleFilterChange} />
          </div>
          <select name="role" className="form-control" style={{ width: 'auto' }} value={filters.role} onChange={handleFilterChange}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="accountant">Accountant</option>
            <option value="employee">Employee</option>
          </select>
          <select name="isActive" className="form-control" style={{ width: 'auto' }} value={filters.isActive} onChange={handleFilterChange}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          {Object.values(filters).some(Boolean) && (
            <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ search: '', role: '', isActive: '' })}>Clear</button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              <h3>No users found</h3>
              <p>Try adjusting your filters or create a new user.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12, fontWeight: 600, flexShrink: 0 }}>
                          {u.firstName?.[0]}{u.lastName?.[0]}
                        </div>
                        <span style={{ fontWeight: 500 }}>{u.firstName} {u.lastName}</span>
                        {u.id === currentUser.id && <span style={{ fontSize: 10, background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: 4, fontWeight: 600 }}>YOU</span>}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                    <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                    <td>{u.department || '—'}</td>
                    <td>{u.phone || '—'}</td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-approved' : 'badge-rejected'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(u.createdAt), 'PP')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditUser(u)} title="Edit">✏️</button>
                        <button
                          className={`btn btn-sm ${u.isActive ? 'btn-warning' : 'btn-success'}`}
                          onClick={() => toggleStatus(u)}
                          disabled={u.id === currentUser.id}
                          title={u.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {u.isActive ? '🔒' : '🔓'}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteUser(u)}
                          disabled={u.id === currentUser.id}
                          title="Delete"
                        >
                          🗑️
                        </button>
                      </div>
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
              <button className="page-btn" disabled={pagination.page === 1} onClick={() => fetchUsers(pagination.page - 1)}>‹ Prev</button>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn${p === pagination.page ? ' active' : ''}`} onClick={() => fetchUsers(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={pagination.page === pagination.pages} onClick={() => fetchUsers(pagination.page + 1)}>Next ›</button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
