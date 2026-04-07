import React, { useState, useEffect } from 'react';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid,
} from 'recharts';

const STATUS_COLORS = {
  pending: '#f59e0b', approved: '#10b981', rejected: '#ef4444',
  purchased: '#3b82f6', paid: '#8b5cf6', completed: '#06b6d4',
};
const PRIORITY_COLORS = { low: '#10b981', medium: '#f59e0b', high: '#ef4444', urgent: '#7c3aed' };
const DEPARTMENTS = ['', 'Administration', 'Finance', 'HR', 'IT', 'Operations', 'Procurement', 'Sales', 'Marketing', 'Legal', 'Other'];

export default function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ department: '', dateFrom: '', dateTo: '' });

  useEffect(() => { fetchReports(); }, [filters]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const res = await API.get(`/requests/reports?${params}`);
      setData(res.data.data);
    } catch {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const statusData = data?.byStatus?.map(s => ({ name: s.status, value: parseInt(s.count) })) || [];
  const deptData = data?.byDepartment?.map(d => ({ name: d.department || 'Unknown', count: parseInt(d.count) })) || [];
  const priorityData = data?.byPriority?.map(p => ({ name: p.priority, value: parseInt(p.count) })) || [];

  return (
    <Layout title="Reports">
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>Reports & Analytics</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Overview of all stock requisition activity</p>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 16px' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <select name="department" className="form-control" style={{ width: 'auto' }} value={filters.department} onChange={handleFilter}>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d || 'All Departments'}</option>)}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>From:</label>
            <input type="date" name="dateFrom" className="form-control" style={{ width: 'auto' }} value={filters.dateFrom} onChange={handleFilter} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>To:</label>
            <input type="date" name="dateTo" className="form-control" style={{ width: 'auto' }} value={filters.dateTo} onChange={handleFilter} />
          </div>
          {Object.values(filters).some(Boolean) && (
            <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ department: '', dateFrom: '', dateTo: '' })}>Clear</button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            {[
              { label: 'Total Requests', value: data?.totals?.totalRequests || 0, color: '#dbeafe', iconColor: '#2563eb' },
              { label: 'Total Estimated', value: `RWF ${Number(data?.totals?.totalEstimated || 0).toLocaleString()}`, color: '#fef3c7', iconColor: '#d97706' },
              { label: 'Total Actual Paid', value: `RWF ${Number(data?.totals?.totalActual || 0).toLocaleString()}`, color: '#d1fae5', iconColor: '#059669' },
              { label: 'Completion Rate', value: (() => {
                  const total = parseInt(data?.totals?.totalRequests || 0);
                  const completed = parseInt(data?.byStatus?.find(s => s.status === 'completed')?.count || 0);
                  return total > 0 ? `${Math.round((completed / total) * 100)}%` : '0%';
                })(), color: '#ede9fe', iconColor: '#7c3aed' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className="stat-icon" style={{ background: s.color }}>
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke={s.iconColor}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                </div>
                <div>
                  <div className="stat-value" style={{ fontSize: 22 }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts row 1 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            <div className="card">
              <div className="card-header"><h3 className="card-title">Requests by Status</h3></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {statusData.map(entry => <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />)}
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'Requests']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h3 className="card-title">Requests by Priority</h3></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={priorityData} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {priorityData.map(entry => <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || '#94a3b8'} />)}
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'Requests']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts row 2 */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3 className="card-title">Requests by Department</h3></div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={deptData} margin={{ top: 0, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Requests" fill="var(--primary-light)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent requests table */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Recent Requests</h3></div>
            <div className="table-wrap">
              {data?.recentRequests?.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <h3>No data</h3><p>No requests found for selected filters.</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Request #</th>
                      <th>Item</th>
                      <th>Requested By</th>
                      <th>Department</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Est. Cost</th>
                      <th>Actual Cost</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.recentRequests?.map(r => (
                      <tr key={r.id}>
                        <td><code style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 5px', borderRadius: 3 }}>{r.requestNumber}</code></td>
                        <td style={{ fontWeight: 500 }}>{r.itemName}</td>
                        <td>{r.requestedBy?.firstName} {r.requestedBy?.lastName}</td>
                        <td>{r.department}</td>
                        <td><span className={`badge badge-${r.priority}`}>{r.priority}</span></td>
                        <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                        <td>{r.estimatedCost ? `RWF ${Number(r.estimatedCost).toLocaleString()}` : '—'}</td>
                        <td>{r.actualCost ? `RWF ${Number(r.actualCost).toLocaleString()}` : '—'}</td>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
