import React, { useState, useEffect, useContext } from 'react';
import { DataContext, NotificationContext, LEAD_STATUSES } from '../../App';
import { updateLead, deleteLead } from '../../data/mockData';
import EditNameModal from '../Modals/EditNameModal';
import EditEmailModal from '../Modals/EditEmailModal';
import SetPasswordModal from '../Modals/SetPasswordModal';
import ViewPasswordModal from '../Modals/ViewPasswordModal';
import KycDetailsModal from '../Modals/KycDetailsModal';
import LeadAssignment from '../ClientAssignment/ClientAssignment';

const UserManagement = () => {
  const { leads, setLeads, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [currentView, setCurrentView] = useState('all');
  const leadsPerPage = 10;

  const [isEditNameModalOpen, setIsEditNameModalOpen] = useState(false);
  const [isEditEmailModalOpen, setIsEditEmailModalOpen] = useState(false);
  const [isSetPasswordModalOpen, setIsSetPasswordModalOpen] = useState(false);
  const [isViewPasswordModalOpen, setIsViewPasswordModalOpen] = useState(false);
  const [isKycDetailsModalOpen, setIsKycDetailsModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const filteredLeads = (leads || []).filter(lead => {
    if (!lead) return false;

    let viewMatch = true;
    if (currentView === 'assigned') {
      viewMatch = lead.officeId && lead.teamId && lead.agentId;
    } else if (currentView === 'new') {
      viewMatch = !lead.officeId && !lead.teamId && !lead.agentId;
    }

    const searchMatch = searchQuery === '' ||
      (lead.name && lead.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (lead.email && lead.email.toLowerCase().includes(searchQuery.toLowerCase()));

    const statusMatch = statusFilter === 'all' || (lead.status && lead.status.toLowerCase() === statusFilter);
    const kycMatch = kycFilter === 'all' || (lead.kycStatus && lead.kycStatus.toLowerCase() === kycFilter.toLowerCase());
    const leadStatusMatch = leadStatusFilter === 'all' || (lead.leadStatus && lead.leadStatus.toLowerCase() === leadStatusFilter.toLowerCase());

    return viewMatch && searchMatch && statusMatch && kycMatch && leadStatusMatch;
  });

  const totalPages = Math.ceil(filteredLeads.length / leadsPerPage);
  const startIndex = (currentPage - 1) * leadsPerPage;
  const paginatedLeads = filteredLeads.slice(startIndex, startIndex + leadsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleLeadAction = (lead, action) => {
    setSelectedLead(lead);
    switch (action) {
      case 'edit-name':
        setIsEditNameModalOpen(true);
        break;
      case 'edit-email':
        setIsEditEmailModalOpen(true);
        break;
      case 'set-password':
        setIsSetPasswordModalOpen(true);
        break;
      case 'view-password':
        setIsViewPasswordModalOpen(true);
        break;
      case 'kyc-details':
        setIsKycDetailsModalOpen(true);
        break;
      case 'suspend':
        if (window.confirm(`Are you sure you want to suspend ${lead.name}?`)) {
          const applySuspend = () => {
            setLeads(prevLeads => prevLeads.map(item =>
              item.id === lead.id ? { ...item, status: 'suspended' } : item
            ));
            logAdminAction('Admin', 'Suspend Lead', `Suspended lead ${lead.name}`);
            showNotification(`${lead.name} has been suspended.`, 'success');
          };
          updateLead(lead.id, { status: 'suspended' }).then(applySuspend).catch(applySuspend);
        }
        break;
      case 'activate':
        if (window.confirm(`Are you sure you want to activate ${lead.name}?`)) {
          const applyActivate = () => {
            setLeads(prevLeads => prevLeads.map(item =>
              item.id === lead.id ? { ...item, status: 'active' } : item
            ));
            logAdminAction('Admin', 'Activate Lead', `Activated lead ${lead.name}`);
            showNotification(`${lead.name} has been activated.`, 'success');
          };
          updateLead(lead.id, { status: 'active' }).then(applyActivate).catch(applyActivate);
        }
        break;
      case 'delete':
        if (window.confirm(`Are you sure you want to delete ${lead.name}? This action cannot be undone.`)) {
          const applyDelete = () => {
            setLeads(prevLeads => prevLeads.filter(item => item.id !== lead.id));
            logAdminAction('Admin', 'Delete Lead', `Deleted lead ${lead.name}`);
            showNotification(`${lead.name} has been deleted.`, 'success');
          };
          deleteLead(lead.id).then(applyDelete).catch(applyDelete);
        }
        break;
      case 'unassign':
        if (window.confirm(`Are you sure you want to unassign ${lead.name} from their current office/team/agent?`)) {
          const applyUnassign = () => {
            setLeads(prevLeads => prevLeads.map(item =>
              item.id === lead.id ? { ...item, officeId: undefined, teamId: undefined, agentId: undefined } : item
            ));
            logAdminAction('Admin', 'Unassign Lead', `Unassigned lead ${lead.name}`);
            showNotification(`${lead.name} has been unassigned.`, 'success');
          };
          updateLead(lead.id, { assignedToOffice: null, assignedToTeam: null, assignedToAgent: null }).then(applyUnassign).catch(applyUnassign);
        }
        break;
      default:
        break;
    }
  };



  return (
    <div id="lead-management-section" className="aax-admin-section">
      <h2>👥 Lead Management System</h2>
      
      {/* Tab Navigation */}
      <div className="tab-navigation" style={{ marginBottom: '20px', borderBottom: '1px solid #e1e5e9' }}>
        <button 
          className={`tab-button ${currentView === 'all' ? 'aax-active' : ''}`}
          onClick={() => setCurrentView('all')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'all' ? '#007bff' : 'transparent',
            color: currentView === 'all' ? 'white' : '#666',
            borderBottom: currentView === 'all' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          📋 All Leads ({(leads || []).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'assigned' ? 'aax-active' : ''}`}
          onClick={() => setCurrentView('assigned')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'assigned' ? '#007bff' : 'transparent',
            color: currentView === 'assigned' ? 'white' : '#666',
            borderBottom: currentView === 'assigned' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          👥 Assigned Leads ({(leads || []).filter(item => item && item.officeId && item.teamId && item.agentId).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'aax-new' ? 'aax-active' : ''}`}
          onClick={() => setCurrentView('new')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'new' ? '#007bff' : 'transparent',
            color: currentView === 'new' ? 'white' : '#666',
            borderBottom: currentView === 'new' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          🆕 New Leads ({(leads || []).filter(item => item && !item.officeId && !item.teamId && !item.agentId).length})
        </button>
        <button 
          className={`tab-button ${currentView === 'assignment' ? 'aax-active' : ''}`}
          onClick={() => setCurrentView('assignment')}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: currentView === 'assignment' ? '#007bff' : 'transparent',
            color: currentView === 'assignment' ? 'white' : '#666',
            borderBottom: currentView === 'assignment' ? '2px solid #007bff' : 'none',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          🎯 Assign Leads
        </button>
      </div>

      {currentView === 'assignment' ? (
        <LeadAssignment />
      ) : (
        <>
      <div className="search-container">
        <input
          type="search"
          id="user-search"
          className="aax-search-input"
          placeholder="🔍 Search by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select id="user-status-filter" className="search-dropdown" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="active">🟢 Active</option>
          <option value="suspended">⏸️ Suspended</option>
          <option value="blacklisted">🚫 Blacklisted</option>
        </select>
        <select id="user-kyc-filter" className="search-dropdown" value={kycFilter} onChange={(e) => setKycFilter(e.target.value)}>
          <option value="all">All KYC Status</option>
          <option value="verified">✅ Verified</option>
          <option value="pending">⏳ Pending</option>
          <option value="rejected">❌ Rejected</option>
          <option value="not submitted">📋 Not Submitted</option>
        </select>
        <select id="user-lead-status-filter" className="search-dropdown" value={leadStatusFilter} onChange={(e) => setLeadStatusFilter(e.target.value)}>
          <option value="all">All Lead Status</option>
          {LEAD_STATUSES.map(status => (
            <option key={status} value={status.toLowerCase()}>{status}</option>
          ))}
        </select>
      </div>
      <div className="aax-admin-table-container">
        <table className="aax-admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>KYC Status</th>
              <th>Lead Status</th>
              {currentView === 'assigned' && (
                <>
                  <th>Office</th>
                  <th>Team</th>
                  <th>Agent</th>
                </>
              )}
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedLeads.length === 0 ? (
              <tr><td colSpan={currentView === 'assigned' ? '10' : '7'} style={{ textAlign: 'center', padding: '32px', color: '#a3adc0' }}>No leads found</td></tr>
            ) : (
              paginatedLeads.map((lead) => (
                <tr key={lead.id}>
                  <td><strong>{lead.name || 'Unknown'}</strong></td>
                  <td>{lead.email || 'Unknown'}</td>
                  <td>
                    <span className={`aax-status-badge status-${lead.status || 'unknown'}`}>
                      {(lead.status === 'active' ? '🟢' : lead.status === 'suspended' ? '⏸️' : '🚫')} {lead.status || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <span className={`aax-status-badge status-${lead.kycStatus ? lead.kycStatus.toLowerCase() : 'unknown'}`}>
                      {lead.kycStatus === 'verified' ? '✅' : lead.kycStatus === 'pending' ? '⏳' : '❌'} {lead.kycStatus || 'Unknown'}
                    </span>
                  </td>
                  <td>
                    <span className={`aax-status-badge status-${lead.leadStatus ? lead.leadStatus.toLowerCase().replace(' ', '-') : 'unknown'}`}>
                      {lead.leadStatus || 'Unknown'}
                    </span>
                  </td>
                  {currentView === 'assigned' && (
                    <>
                      <td>{lead.officeId ? `Office ${lead.officeId.split('-')[1]}` : 'N/A'}</td>
                      <td>{lead.teamId ? `Team ${lead.teamId.split('-')[3]?.toUpperCase()}` : 'N/A'}</td>
                      <td>{lead.agentId ? `Agent ${lead.agentId.split('-')[5]}` : 'N/A'}</td>
                    </>
                  )}
                  <td style={{ fontSize: '0.85rem' }}>{lead.lastLogin || 'Never'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <button className="aax-btn-small btn-info" onClick={() => handleLeadAction(lead, 'edit-name')} title="Edit Name">📝 Name</button>
                      <button className="aax-btn-small btn-info" onClick={() => handleLeadAction(lead, 'edit-email')} title="Edit Email">✉️ Email</button>
                      <button className="aax-btn-small aax-btn-secondary" onClick={() => handleLeadAction(lead, 'set-password')} title="Set Password">🔐 Pwd</button>
                      <button className="aax-btn-small aax-btn-secondary" onClick={() => handleLeadAction(lead, 'view-password')} title="View Password">👁️ View</button>
                      <button className="aax-btn-small btn-info" onClick={() => handleLeadAction(lead, 'kyc-details')} title="KYC Details">📋 KYC</button>
                      {lead.status === 'active' ? (
                        <button className="aax-btn-small btn-danger" onClick={() => handleLeadAction(lead, 'suspend')} title="Suspend">🚫 Block</button>
                      ) : (
                        <button className="aax-btn-small btn-success" onClick={() => handleLeadAction(lead, 'activate')} title="Activate">✅ Active</button>
                      )}
                      {currentView === 'assigned' && (
                        <button className="aax-btn-small btn-warning" onClick={() => handleLeadAction(lead, 'unassign')} title="Unassign from Office/Team/Agent">🔄 Unassign</button>
                      )}
                      <button className="aax-btn-small btn-danger" onClick={() => handleLeadAction(lead, 'delete')} title="Delete">🗑️ Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="aax-pagination">
        <div style={{ color: '#a3adc0', fontSize: '0.85rem' }}>
          Showing {filteredLeads.length > 0 ? startIndex + 1 : 0} to {Math.min(startIndex + leadsPerPage, filteredLeads.length)} of {filteredLeads.length} results
        </div>
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button
            className="aax-btn-small"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            style={{ background: currentPage === 1 ? '#444A55' : '#363B44', opacity: currentPage === 1 ? 0.5 : 1 }}
          >
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((i) => (
            <button
              key={i}
              className={`aax-btn-small ${i === currentPage ? '' : ''}`}
              onClick={() => handlePageChange(i)}
              style={{ 
                background: i === currentPage ? '#f3ba2f' : '#444A55',
                color: i === currentPage ? '#363B44' : '#848E9C',
                fontWeight: i === currentPage ? '700' : '600'
              }}
            >
              {i}
            </button>
          ))}
          <button
            className="aax-btn-small"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            style={{ background: currentPage >= totalPages ? '#444A55' : '#363B44', opacity: currentPage >= totalPages ? 0.5 : 1 }}
          >
            Next →
          </button>
        </div>
      </div>
        </>
      )}

      {/* Modals */}
      {isEditNameModalOpen && selectedLead && (
        <EditNameModal
          isOpen={isEditNameModalOpen}
          onClose={() => setIsEditNameModalOpen(false)}
          lead={selectedLead}
        />
      )}
      {isEditEmailModalOpen && selectedLead && (
        <EditEmailModal
          isOpen={isEditEmailModalOpen}
          onClose={() => setIsEditEmailModalOpen(false)}
          lead={selectedLead}
        />
      )}
      {isSetPasswordModalOpen && selectedLead && (
        <SetPasswordModal
          isOpen={isSetPasswordModalOpen}
          onClose={() => setIsSetPasswordModalOpen(false)}
          lead={selectedLead}
        />
      )}
      {isViewPasswordModalOpen && selectedLead && (
        <ViewPasswordModal
          isOpen={isViewPasswordModalOpen}
          onClose={() => setIsViewPasswordModalOpen(false)}
          lead={selectedLead}
        />
      )}
      {isKycDetailsModalOpen && selectedLead && (
        <KycDetailsModal
          isOpen={isKycDetailsModalOpen}
          onClose={() => setIsKycDetailsModalOpen(false)}
          lead={selectedLead}
        />
      )}
    </div>
  );
};

export default UserManagement;
