import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import API from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';

export default function Topbar({ title }) {
  const { user } = useAuth();
  const { unreadCount: liveCount, liveNotifications, markRead } = useSocket();
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (liveNotifications.length > 0) {
      setNotifications((prev) => [...liveNotifications, ...prev]);
      setUnreadCount((prev) => prev + liveCount);
    }
  }, [liveNotifications]);

  const fetchNotifications = async () => {
    try {
      const { data } = await API.get('/notifications?limit=10');
      setNotifications(data.data);
      setUnreadCount(data.unreadCount);
    } catch {}
  };

  const handleOpen = () => {
    setShowNotifs(!showNotifs);
    markRead && markRead();
  };

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const totalUnread = unreadCount + liveCount;

  return (
    <header className="topbar">
      <h2 className="topbar-title">{title}</h2>
      <div className="topbar-actions">
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button className="btn btn-secondary btn-icon notif-btn" onClick={handleOpen}>
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {totalUnread > 0 && <span className="notif-count">{totalUnread > 99 ? '99+' : totalUnread}</span>}
          </button>

          {showNotifs && (
            <div className="notif-dropdown">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 14 }}>Notifications</strong>
                {totalUnread > 0 && (
                  <button onClick={markAllRead} style={{ fontSize: 12, color: 'var(--primary-light)', background: 'none', border: 'none', cursor: 'pointer' }}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight: 360, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No notifications yet</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`notif-item${!n.isRead ? ' unread' : ''}`}
                      onClick={() => { if (n.relatedRequestId) navigate(`/requests/${n.relatedRequestId}`); setShowNotifs(false); }}>
                      <p>{n.title}</p>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{n.message}</div>
                      <span>{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
                    </div>
                  ))
                )}
              </div>
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                <button onClick={() => { navigate('/notifications'); setShowNotifs(false); }}
                  style={{ fontSize: 13, color: 'var(--primary-light)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12, fontWeight: 600 }}>
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <span style={{ fontSize: 13, fontWeight: 500 }}>{user?.firstName} {user?.lastName}</span>
        </div>
      </div>
    </header>
  );
}
