import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

const STATUS_COLORS = {
  pending: '#f59e0b', approved: '#10b981', rejected: '#ef4444',
  purchased: '#3b82f6', paid: '#8b5cf6', completed: '#06b6d4',
};

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status}</span>;
const PriorityBadge = ({ priority }) => <span className={`badge badge-${priority}`}>{priority}</span>;

export default function Dashboard() {
  const { user, isAdmin, isAccountant, isEmployee } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [reqRes, reportRes] = await Promise.all([
        API.get('/requests?limit=5&page=1'),
        (isAdmin || isAccountant) ? API.get('/requests/reports') : Promise.resolve(null),
      ]);
      setRecentRequests(reqRes.data.data);
      if (reportRes) setStats(reportRes.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const statusData = stats?.byStatus?.map(s => ({ name: s.status, value: parseInt(s.count) })) || [];
  const deptData = stats?.byDepartment?.map(d => ({ name: d.department || 'Unknown', count: parseInt(d.count) })) || [];

  if (loading) return <Layout title="Dashboard"><div className="page-loader"><div className="spinner" /></div></Layout>;

  return (
    <Layout title="Dashboard">
      {/* Welcome banner */}
      <div style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary-light))', borderRadius: 12, padding: '20px 24px', marginBottom: 24, color: 'white' }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>Welcome back, {user?.firstName}! </h2>
        <p style={{ opacity: 0.85, marginTop: 4 }}>
          {isAdmin && 'Monitor and manage the entire stock requisition system.'}
          {isAccountant && 'Process payments and manage approved requests.'}
          {isEmployee && 'Track your stock requests and submit new ones.'}
        </p>
      </div>

      {/* Stats */}
      {(isAdmin || isAccountant) && stats && (
        <div className="stats-grid">
          {[
            { label: 'Total Requests', value: stats.totals?.totalRequests || 0, color: '#dbeafe', iconColor: '#2563eb', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
            { label: 'Pending', value: stats.byStatus?.find(s => s.status === 'pending')?.count || 0, color: '#fef3c7', iconColor: '#d97706', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
            { label: 'Approved', value: stats.byStatus?.find(s => s.status === 'approved')?.count || 0, color: '#d1fae5', iconColor: '#059669', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
            { label: 'Total Paid', value: `RWF ${Number(stats.totals?.totalActual || 0).toLocaleString()}`, color: '#ede9fe', iconColor: '#7c3aed', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
          ].map((stat) => (
            <div key={stat.label} className="stat-card">
              <div className="stat-icon" style={{ background: stat.color }}>
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke={stat.iconColor}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={stat.icon} />
                </svg>
              </div>
              <div>
                <div className="stat-value">{stat.value}</div>
                <div className="stat-label">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      {(isAdmin || isAccountant) && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Requests by Status</h3></div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Requests by Department</h3></div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="var(--primary-light)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent requests */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{isEmployee ? 'My Recent Requests' : 'Recent Requests'}</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/requests')}>View All</button>
        </div>
        <div className="table-wrap">
          {recentRequests.length === 0 ? (
            <div className="empty-state">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              <h3>No requests yet</h3>
              <p>Submit your first stock request to get started</p>
              {isEmployee && <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/requests/new')}>New Request</button>}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Priority</th>
                  <th>Status</th>
                  {!isEmployee && <th>Requested By</th>}
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((r) => (
                  <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/requests/${r.id}`)}>
                    <td><code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{r.requestNumber}</code></td>
                    <td style={{ fontWeight: 500 }}>{r.itemName}</td>
                    <td>{r.quantity}</td>
                    <td><PriorityBadge priority={r.priority} /></td>
                    <td><StatusBadge status={r.status} /></td>
                    {!isEmployee && <td>{r.requestedBy?.firstName} {r.requestedBy?.lastName}</td>}
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
