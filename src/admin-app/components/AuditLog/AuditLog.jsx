import React, { useState, useContext } from 'react';
import { DataContext } from '../../App';

const AuditLog = () => {
  const { auditLog } = useContext(DataContext);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = auditLog.filter(log => {
    const searchString = `${log.admin} ${log.action} ${log.details}`.toLowerCase();
    return searchString.includes(searchQuery.toLowerCase());
  });

  return (
    <div id="audit-log-section" className="aax-admin-section">
      <h2>📋 Audit & Activity Logs</h2>
      <div className="search-container">
        <input
          type="search"
          id="audit-log-search"
          className="aax-search-input"
          placeholder="🔍 Search by admin or action..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <div className="aax-admin-table-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
        <table className="aax-admin-table">
          <thead>
            <tr>
              <th>📅 Timestamp</th>
              <th>👤 Admin</th>
              <th>⚙️ Action</th>
              <th>📝 Details</th>
            </tr>
          </thead>
          <tbody id="audit-log-tbody">
            {filteredLogs.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px', color: '#a3adc0' }}>No audit logs found.</td></tr>
            ) : (
              filteredLogs.map((log, index) => (
                <tr key={index}>
                  <td style={{ fontSize: '0.85rem' }}>{new Date(log.timestamp).toLocaleString()}</td>
                  <td><strong>{log.admin}</strong></td>
                  <td><code style={{ fontSize: '0.85rem', background: '#444A55', padding: '2px 6px', borderRadius: '3px' }}>{log.action}</code></td>
                  <td style={{ fontSize: '0.9rem', color: '#b5bac1' }}>{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLog;