import React, { useState } from 'react';

const Notifications = ({ data, setData, currentUserId }) => {
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const allNotifications = (data?.sysNotifications || [])
    .filter(n => n.recipientId === currentUserId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const displayed = filter === 'unread' ? allNotifications.filter(n => !n.read) : allNotifications;
  const unreadCount = allNotifications.filter(n => !n.read).length;

  const markRead = (id) => {
    setData(prev => ({
      ...prev,
      sysNotifications: (prev.sysNotifications || []).map(n => n.id === id ? { ...n, read: true } : n),
    }));
  };

  const markAllRead = () => {
    setData(prev => ({
      ...prev,
      sysNotifications: (prev.sysNotifications || []).map(n =>
        n.recipientId === currentUserId ? { ...n, read: true } : n
      ),
    }));
  };

  const dismissNotif = (id) => {
    setData(prev => ({
      ...prev,
      sysNotifications: (prev.sysNotifications || []).filter(n => n.id !== id),
    }));
  };

  const clearAll = () => {
    setData(prev => ({
      ...prev,
      sysNotifications: (prev.sysNotifications || []).filter(n => n.recipientId !== currentUserId),
    }));
  };

  return (
    <div id="notifications-section" style={{ maxWidth: 720 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h3 style={{ margin: 0, color: '#EAECEF' }}>🔔 Notifications</h3>
          {unreadCount > 0 && (
            <span style={{ background: '#F0B90B', color: '#2A2E36', borderRadius: 12, padding: '2px 10px', fontSize: 12, fontWeight: 700 }}>
              {unreadCount} new
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setFilter(f => f === 'unread' ? 'all' : 'unread')}
            style={{ padding: '6px 14px', background: filter === 'unread' ? '#F0B90B' : '#363B44', color: filter === 'unread' ? '#2A2E36' : '#848E9C', border: '1px solid #444A55', borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600 }}
          >
            {filter === 'unread' ? 'Show All' : 'Unread Only'}
          </button>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              style={{ padding: '6px 14px', background: '#363B44', color: '#0ECB81', border: '1px solid #444A55', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
            >
              ✓ Mark All Read
            </button>
          )}
          {allNotifications.length > 0 && (
            <button
              onClick={clearAll}
              style={{ padding: '6px 14px', background: '#363B44', color: '#c0392b', border: '1px solid #444A55', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {displayed.length === 0 ? (
        <div style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 8, padding: '40px 20px', textAlign: 'center', color: '#848E9C' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔕</div>
          <div>{filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}</div>
          <div style={{ fontSize: 12, marginTop: 6 }}>Notifications will appear here when staff come online or take actions.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {displayed.map(notif => (
            <div
              key={notif.id}
              style={{
                background: notif.read ? '#363B44' : '#1a2535',
                border: `1px solid ${notif.read ? '#444A55' : '#F0B90B40'}`,
                borderLeft: `3px solid ${notif.read ? '#444A55' : '#F0B90B'}`,
                borderRadius: 8,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                cursor: notif.read ? 'default' : 'pointer',
              }}
              onClick={() => !notif.read && markRead(notif.id)}
            >
              <div style={{ flex: 1 }}>
                <div style={{ color: '#EAECEF', fontSize: 14, fontWeight: notif.read ? 400 : 600 }}>{notif.message}</div>
                <div style={{ color: '#848E9C', fontSize: 11, marginTop: 4 }}>{notif.timestamp}</div>
              </div>
              {!notif.read && (
                <div style={{ width: 8, height: 8, background: '#F0B90B', borderRadius: '50%', flexShrink: 0 }} />
              )}
              <button
                onClick={(e) => { e.stopPropagation(); dismissNotif(notif.id); }}
                style={{ background: 'none', border: 'none', color: '#848E9C', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 4px', flexShrink: 0 }}
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
