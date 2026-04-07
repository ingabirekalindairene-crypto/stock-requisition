import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/dashboard/Layout';
import API from '../utils/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const TYPE_ICONS = {
  request_submitted: '📋',
  status_changed: '🔄',
  payment_uploaded: '💳',
  request_approved: '✅',
  request_rejected: '❌',
  general: '🔔',
};

const TYPE_COLORS = {
  request_submitted: '#dbeafe',
  status_changed: '#fef3c7',
  payment_uploaded: '#d1fae5',
  request_approved: '#d1fae5',
  request_rejected: '#fee2e2',
  general: '#f1f5f9',
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (filter === 'unread') params.set('unreadOnly', 'true');
      const { data } = await API.get(`/notifications?${params}`);
      setNotifications(data.data);
      setUnreadCount(data.unreadCount);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchNotifications(1); }, [filter]);

  const markAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All marked as read');
    } catch {}
  };

  const deleteNotification = async (id, e) => {
    e.stopPropagation();
    try {
      await API.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      toast.success('Notification deleted');
    } catch {}
  };

  const handleClick = (notif) => {
    if (!notif.isRead) markAsRead(notif.id);
    if (notif.relatedRequestId) navigate(`/requests/${notif.relatedRequestId}`);
  };

  return (
    <Layout title="Notifications">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Notifications</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {unreadCount > 0 ? <><strong style={{ color: 'var(--danger)' }}>{unreadCount}</strong> unread</> : 'All caught up!'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary btn-sm" onClick={markAllRead}>✓ Mark all read</button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="tabs">
        <button className={`tab-btn${filter === 'all' ? ' active' : ''}`} onClick={() => setFilter('all')}>
          All ({pagination.total})
        </button>
        <button className={`tab-btn${filter === 'unread' ? ' active' : ''}`} onClick={() => setFilter('unread')}>
          Unread {unreadCount > 0 && <span style={{ marginLeft: 4, background: 'var(--danger)', color: 'white', borderRadius: 10, padding: '0 6px', fontSize: 11 }}>{unreadCount}</span>}
        </button>
      </div>

      {loading ? (
        <div className="page-loader"><div className="spinner" /></div>
      ) : notifications.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <h3>{filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</h3>
            <p>Notifications will appear here when there's activity on your requests.</p>
          </div>
        </div>
      ) : (
        <div className="card">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => handleClick(notif)}
              style={{
                display: 'flex', gap: 14, padding: '14px 16px',
                borderBottom: '1px solid #f1f5f9', cursor: notif.relatedRequestId ? 'pointer' : 'default',
                background: notif.isRead ? 'white' : '#eff6ff',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = notif.isRead ? '#fafbfc' : '#dbeafe'}
              onMouseLeave={e => e.currentTarget.style.background = notif.isRead ? 'white' : '#eff6ff'}
            >
              <div style={{
                width: 42, height: 42, borderRadius: 10, flexShrink: 0,
                background: TYPE_COLORS[notif.type] || '#f1f5f9',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              }}>
                {TYPE_ICONS[notif.type] || '🔔'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <p style={{ fontWeight: notif.isRead ? 500 : 700, fontSize: 14 }}>{notif.title}</p>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.5 }}>{notif.message}</p>
                <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
                  {!notif.isRead && (
                    <button
                      onClick={(e) => { e.stopPropagation(); markAsRead(notif.id); }}
                      style={{ fontSize: 11, color: 'var(--primary-light)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                    >
                      Mark as read
                    </button>
                  )}
                  {notif.relatedRequestId && (
                    <span style={{ fontSize: 11, color: 'var(--primary-light)' }}>→ View request</span>
                  )}
                  {!notif.isRead && <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary-light)', display: 'inline-block' }} />}
                </div>
              </div>
              <button
                onClick={(e) => deleteNotification(notif.id, e)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, alignSelf: 'flex-start', fontSize: 16, opacity: 0.6 }}
                title="Delete"
              >
                ×
              </button>
            </div>
          ))}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <div className="pagination">
                <button className="page-btn" disabled={pagination.page === 1} onClick={() => fetchNotifications(pagination.page - 1)}>‹ Prev</button>
                {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(p => (
                  <button key={p} className={`page-btn${p === pagination.page ? ' active' : ''}`} onClick={() => fetchNotifications(p)}>{p}</button>
                ))}
                <button className="page-btn" disabled={pagination.page === pagination.pages} onClick={() => fetchNotifications(pagination.page + 1)}>Next ›</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
