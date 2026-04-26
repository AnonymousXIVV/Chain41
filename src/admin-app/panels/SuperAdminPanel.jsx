import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCardData, getTransactionData, updateLead as updateLeadApi } from '../data/mockData';
import {
  ROLE, LEAD_STATUSES, normalizeStage, NotificationContext, DataContext,
  getOfficeName, getTeamName, getUserName, getCountryFlag, statusClass,
  EditLeadModal, KycReviewModal,
} from '../shared';
import Dashboard from '../components/Dashboard/Dashboard.jsx';
import Balances from '../components/Balances/Balances.jsx';
import Transactions from '../components/Transactions/Transactions.jsx';
import CardManagement from '../components/CardManagement/CardManagement.jsx';
import CryptoAddresses from '../components/CryptoAddresses/CryptoAddresses.jsx';
import Settings from '../components/Settings/Settings.jsx';
import AuditLog from '../components/AuditLog/AuditLog.jsx';
import Notifications from '../components/Notifications/Notifications.jsx';
import NotificationToast from '../components/NotificationToast/NotificationToast.jsx';
import { SearchAutocomplete } from '../components/UserChrome.jsx';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBell, faBuilding, faCog, faHistory, faTachometerAlt, faTrash, faUser, faUsers,
} from '@fortawesome/free-solid-svg-icons';
import {
  transactionData as initialCryptoTransactionData,
  activityLog as initialCryptoActivityLog,
  auditLog as initialCryptoAuditLog,
  cryptoData as initialCryptoData,
  cardData as initialCryptoCardData,
  cardRequestsData as initialCryptoCardRequestsData,
  withdrawalData as initialCryptoWithdrawalData,
  userFees as initialCryptoUserFees,
  clientSpecificFees as initialCryptoClientSpecificFees,
  platformSettings as initialCryptoPlatformSettings,
  displaySettings as initialCryptoDisplaySettings,
  globalAddressData as initialCryptoGlobalAddressData,
  clientAddressData as initialCryptoClientAddressData,
  createLogAdminAction,
  createLogActivity,
} from '../data/data';

function AllLeadsTable({ data, setData, setLeadAssignment, showNotification }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterOffice, setFilterOffice] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterAgent, setFilterAgent] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [binPage, setBinPage] = useState(1);
  const pageSize = 20;
  const [view, setView] = useState('active'); // 'active' | 'bin'

  // Bulk selection & assignment state
  const [selected, setSelected] = useState([]);
  const [bulkMode, setBulkMode] = useState(null); // null | 'assign' | 'shuffle'
  const [bulkOfficeId, setBulkOfficeId] = useState('');
  const [bulkTeamId, setBulkTeamId] = useState('');
  const [bulkAgentId, setBulkAgentId] = useState('');
  const [shuffleScope, setShuffleScope] = useState('agents'); // 'offices' | 'teams' | 'agents'
  const [shuffleTargets, setShuffleTargets] = useState([]); // array of ids
  const [shuffleStatus, setShuffleStatus] = useState(''); // optional pre-filter

  // Lead profile modal state
  const [profileLead, setProfileLead] = useState(null);
  const [profileStage, setProfileStage] = useState('');
  const [profileComment, setProfileComment] = useState('');
  const [reassignOfficeId, setReassignOfficeId] = useState('');
  const [reassignTeamId, setReassignTeamId] = useState('');
  const [reassignAgentId, setReassignAgentId] = useState('');

  // Edit + KYC review modal state for inline row buttons
  const [editingLead, setEditingLead] = useState(null);
  const [kycReviewLead, setKycReviewLead] = useState(null);

  // Enter lead's own account (admin impersonation — no password required)
  const enterLeadAccount = async (lead) => {
    try {
      if (!lead || !lead.id) {
        showNotification('Invalid lead.');
        return;
      }
      try {
        sessionStorage.setItem('chainiq_impersonate_lead', JSON.stringify(lead));
      } catch (storageErr) {
        console.warn('Could not stash lead for impersonation:', storageErr);
      }
      window.location.href = `${window.location.origin}/login?impersonateLeadId=${encodeURIComponent(lead.id)}`;
    } catch (err) {
      console.error('Failed to enter lead account:', err);
      showNotification('Could not enter lead account.');
    }
  };

  // Bulk assign all selected leads to one specific office/team/agent
  const handleBulkAssign = () => {
    if (selected.length === 0) { showNotification('Select at least one lead first.'); return; }
    if (!bulkOfficeId && !bulkTeamId && !bulkAgentId) {
      showNotification('Pick a destination (office, team, or agent).');
      return;
    }
    let officeId = bulkOfficeId || null;
    let teamId = bulkTeamId || null;
    let agentId = bulkAgentId || null;
    // Derive parent ids if a child is chosen
    if (agentId) {
      const agent = data.users.find(u => u.id === agentId);
      if (agent) { teamId = teamId || agent.teamId; officeId = officeId || agent.officeId; }
    }
    if (teamId) {
      const team = data.teams.find(t => t.id === teamId);
      if (team) { officeId = officeId || team.officeId; }
    }
    selected.forEach(lid => setLeadAssignment({ leadId: lid, officeId, teamId, agentId }));
    showNotification(`${selected.length} lead(s) reassigned.`);
    setSelected([]);
    setBulkOfficeId(''); setBulkTeamId(''); setBulkAgentId('');
    setBulkMode(null);
  };

  // Shuffle (round-robin) selected leads among chosen targets
  const handleShuffle = () => {
    if (shuffleTargets.length === 0) { showNotification('Pick at least one target to shuffle into.'); return; }
    let pool = selected.length > 0 ? data.leads.filter(l => selected.includes(l.id)) : data.leads.filter(l => !l.assignedToAgent);
    if (shuffleStatus) pool = pool.filter(l => normalizeStage(l.stage) === shuffleStatus);
    if (pool.length === 0) { showNotification('No leads match the shuffle pool.'); return; }
    pool.forEach((lead, idx) => {
      const targetId = shuffleTargets[idx % shuffleTargets.length];
      let officeId = null, teamId = null, agentId = null;
      if (shuffleScope === 'offices') {
        officeId = targetId;
      } else if (shuffleScope === 'teams') {
        const team = data.teams.find(t => t.id === targetId);
        teamId = targetId;
        officeId = team ? team.officeId : null;
      } else if (shuffleScope === 'agents') {
        const agent = data.users.find(u => u.id === targetId);
        agentId = targetId;
        teamId = agent ? agent.teamId : null;
        officeId = agent ? agent.officeId : null;
      }
      setLeadAssignment({ leadId: lead.id, officeId, teamId, agentId });
    });
    showNotification(`Shuffled ${pool.length} lead(s) across ${shuffleTargets.length} ${shuffleScope}.`);
    setSelected([]);
    setShuffleTargets([]);
    setShuffleStatus('');
    setBulkMode(null);
  };

  const toggleShuffleTarget = (id) => {
    setShuffleTargets(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

  const openProfile = (lead) => {
    setProfileLead(lead);
    setProfileStage(lead.stage || '');
    setProfileComment(lead.comment || '');
    setReassignOfficeId(lead.assignedToOffice || '');
    setReassignTeamId(lead.assignedToTeam || '');
    setReassignAgentId(lead.assignedToAgent || '');
  };

  const closeProfile = () => setProfileLead(null);

  const saveProfile = () => {
    if (!profileLead) return;
    setLeadAssignment({ leadId: profileLead.id, officeId: reassignOfficeId || null, teamId: reassignTeamId || null, agentId: reassignAgentId || null });
    setData(prev => ({ ...prev, leads: prev.leads.map(l => l.id === profileLead.id ? { ...l, stage: profileStage, comment: profileComment } : l) }));
    showNotification(`${profileLead.firstName} ${profileLead.lastName} updated.`);
    closeProfile();
  };

  const unassignLead = () => {
    if (!profileLead) return;
    setLeadAssignment({ leadId: profileLead.id, officeId: null, teamId: null, agentId: null });
    showNotification(`${profileLead.firstName} ${profileLead.lastName} returned to pool.`);
    closeProfile();
  };

  const deleteLead = (lead) => {
    if (!window.confirm(`Move "${lead.firstName} ${lead.lastName}" to bin?`)) return;
    const now = new Date().toISOString();
    setData(prev => ({
      ...prev,
      leads: prev.leads.filter(l => l.id !== lead.id),
      deletedLeads: [...(prev.deletedLeads || []), { ...lead, deletedAt: now }],
    }));
    showNotification(`${lead.firstName} ${lead.lastName} moved to bin.`);
    if (profileLead?.id === lead.id) closeProfile();
  };

  const restoreLead = (lead) => {
    const { deletedAt, ...restoredLead } = lead;
    setData(prev => ({
      ...prev,
      deletedLeads: (prev.deletedLeads || []).filter(l => l.id !== lead.id),
      leads: [...prev.leads, restoredLead],
    }));
    showNotification(`${lead.firstName} ${lead.lastName} restored.`);
  };

  const permanentDelete = (lead) => {
    if (!window.confirm(`Permanently delete "${lead.firstName} ${lead.lastName}"? This cannot be undone.`)) return;
    setData(prev => ({ ...prev, deletedLeads: (prev.deletedLeads || []).filter(l => l.id !== lead.id) }));
    showNotification(`${lead.firstName} ${lead.lastName} permanently deleted.`);
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return data.leads.filter(lead => {
      if (showUnassignedOnly && lead.assignedToAgent) return false;
      if (filterOffice && lead.assignedToOffice !== filterOffice) return false;
      if (filterTeam && lead.assignedToTeam !== filterTeam) return false;
      if (filterAgent && lead.assignedToAgent !== filterAgent) return false;
      if (filterStatus && normalizeStage(lead.stage) !== filterStatus) return false;
      if (q && !(
        (lead.firstName || '').toLowerCase().includes(q) ||
        (lead.lastName || '').toLowerCase().includes(q) ||
        (lead.email || '').toLowerCase().includes(q) ||
        (lead.phone || '').toLowerCase().includes(q) ||
        (lead.country || '').toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [data.leads, search, filterOffice, filterTeam, filterAgent, filterStatus, showUnassignedOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const deletedLeads = data.deletedLeads || [];
  const binTotalPages = Math.max(1, Math.ceil(deletedLeads.length / pageSize));
  const pagedBin = deletedLeads.slice((binPage - 1) * pageSize, binPage * pageSize);

  const teamsForFilter = filterOffice ? data.teams.filter(t => t.officeId === filterOffice) : data.teams;
  const agentsForFilter = filterTeam ? data.users.filter(u => u.role === ROLE.AGENT && u.teamId === filterTeam) : data.users.filter(u => u.role === ROLE.AGENT);

  const unassignedCount = data.leads.filter(l => !l.assignedToOffice).length;
  const poolCount = data.leads.filter(l => l.assignedToOffice && !l.assignedToTeam).length;
  const pendingAgentCount = data.leads.filter(l => l.assignedToTeam && !l.assignedToAgent).length;
  const assignedCount = data.leads.filter(l => l.assignedToAgent).length;

  const profileOffice = profileLead ? data.offices.find(o => o.id === profileLead.assignedToOffice) : null;
  const profileTeam = profileLead ? data.teams.find(t => t.id === profileLead.assignedToTeam) : null;
  const profileAgent = profileLead ? data.users.find(u => u.id === profileLead.assignedToAgent) : null;

  return (
    <div>
      {/* View toggle: Active | Bin */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          className={`aax-super-admin-btn aax-super-admin-btn-small${view === 'aax-active' ? '' : ' aax-super-admin-btn-secondary'}`}
          onClick={() => setView('active')}
        >
          📋 Active Leads ({data.leads.length})
        </button>
        <button
          className={`aax-super-admin-btn aax-super-admin-btn-small${view === 'bin' ? '' : ' aax-super-admin-btn-secondary'}`}
          onClick={() => setView('bin')}
        >
          🗑️ Bin ({deletedLeads.length})
        </button>
      </div>

      {view === 'bin' ? (
        /* ── BIN VIEW ── */
        <div>
          <div style={{ fontSize: 13, color: '#848E9C', marginBottom: 12 }}>
            Deleted leads can be restored or permanently removed.
          </div>
          {pagedBin.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#848E9C' }}>The bin is empty.</div>
          ) : (
            <div className="aax-admin-table-container">
              <table className="aax-admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Country</th>
                    <th>Last Assignment</th>
                    <th>Deleted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedBin.map(lead => (
                    <tr key={lead.id}>
                      <td style={{ fontWeight: 600 }}>{lead.firstName} {lead.lastName}</td>
                      <td style={{ fontSize: 12, color: '#848E9C' }}>{lead.email}</td>
                      <td>{getCountryFlag(lead.countryCode, lead.country)} {lead.country}</td>
                      <td style={{ fontSize: 12, color: '#848E9C' }}>
                        {lead.assignedToAgent ? getUserName(lead.assignedToAgent, data.users) :
                          lead.assignedToTeam ? getTeamName(lead.assignedToTeam, data.teams) :
                          lead.assignedToOffice ? getOfficeName(lead.assignedToOffice, data.offices) : 'Pool'}
                      </td>
                      <td style={{ fontSize: 11, color: '#848E9C' }}>{lead.deletedAt ? new Date(lead.deletedAt).toLocaleDateString() : '—'}</td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button className="aax-super-admin-btn aax-super-admin-btn-small" onClick={() => restoreLead(lead)}>↩ Restore</button>
                        <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ background: '#c0392b', color: '#fff' }} onClick={() => permanentDelete(lead)}>✕ Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {binTotalPages > 1 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={binPage === 1} onClick={() => setBinPage(1)}>«</button>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={binPage === 1} onClick={() => setBinPage(p => p - 1)}>‹ Prev</button>
              <span style={{ color: '#848E9C', fontSize: 12 }}>Page {binPage} of {binTotalPages}</span>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={binPage >= binTotalPages} onClick={() => setBinPage(p => p + 1)}>Next ›</button>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={binPage >= binTotalPages} onClick={() => setBinPage(binTotalPages)}>»</button>
            </div>
          )}
        </div>
      ) : (
        /* ── ACTIVE LEADS VIEW ── */
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }}>
            {[
              { label: 'Unassigned Pool', value: unassignedCount, color: '#F0B90B' },
              { label: 'Pending Team', value: poolCount, color: '#848E9C' },
              { label: 'Pending Agent', value: pendingAgentCount, color: '#0A84FF' },
              { label: 'With Agents', value: assignedCount, color: '#0ECB81' },
              { label: 'Total', value: data.leads.length, color: '#EAECEF' },
            ].map(s => (
              <div key={s.label} style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 6, padding: '10px 14px' }}>
                <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <SearchAutocomplete
              className="aax-super-admin-input"
              placeholder="Search name, email, phone, country..."
              value={search}
              onChange={(v) => { setSearch(v); setPage(1); }}
              style={{ flex: 2, minWidth: 180 }}
              buildSuggestions={(q) => {
                const ql = q.toLowerCase();
                return data.leads
                  .filter(l => {
                    const full = `${l.firstName || ''} ${l.lastName || ''}`.toLowerCase();
                    return (
                      full.includes(ql) ||
                      (l.email || '').toLowerCase().includes(ql) ||
                      (l.phone || '').toLowerCase().includes(ql) ||
                      (l.country || '').toLowerCase().includes(ql)
                    );
                  })
                  .slice(0, 8)
                  .map(l => ({
                    key: l.id,
                    value: `${l.firstName || ''} ${l.lastName || ''}`.trim() || l.email || l.phone || '',
                    label: `${l.firstName || ''} ${l.lastName || ''}`.trim() || '(no name)',
                    meta: [l.email, l.country].filter(Boolean).join(' · '),
                  }));
              }}
            />
            <select className="aax-super-admin-select" value={filterOffice} onChange={e => { setFilterOffice(e.target.value); setFilterTeam(''); setFilterAgent(''); setPage(1); }} style={{ flex: 1, minWidth: 120 }}>
              <option value="">All Offices</option>
              {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select className="aax-super-admin-select" value={filterTeam} onChange={e => { setFilterTeam(e.target.value); setFilterAgent(''); setPage(1); }} style={{ flex: 1, minWidth: 120 }}>
              <option value="">All Teams</option>
              {teamsForFilter.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select className="aax-super-admin-select" value={filterAgent} onChange={e => { setFilterAgent(e.target.value); setPage(1); }} style={{ flex: 1, minWidth: 120 }}>
              <option value="">All Agents</option>
              {agentsForFilter.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <select className="aax-super-admin-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ flex: 1, minWidth: 120 }}>
              <option value="">All Statuses</option>
              {LEAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {(search || filterOffice || filterTeam || filterAgent || filterStatus) && (
              <button className="aax-super-admin-btn aax-super-admin-btn-small" onClick={() => { setSearch(''); setFilterOffice(''); setFilterTeam(''); setFilterAgent(''); setFilterStatus(''); setPage(1); }}>Clear</button>
            )}
          </div>

          {/* Quick action toolbar: Unassigned filter + bulk / shuffle entry */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' }}>
            <button
              className={`aax-super-admin-btn aax-super-admin-btn-small${showUnassignedOnly ? '' : ' aax-super-admin-btn-secondary'}`}
              onClick={() => { setShowUnassignedOnly(v => !v); setPage(1); }}
              style={showUnassignedOnly ? { background: '#F0B90B', color: '#2A2E36' } : {}}
            >
              {showUnassignedOnly ? '✓ Showing Unassigned' : '👤 Show Unassigned Only'}
            </button>
            <button
              className={`aax-super-admin-btn aax-super-admin-btn-small${bulkMode === 'assign' ? '' : ' aax-super-admin-btn-secondary'}`}
              onClick={() => setBulkMode(bulkMode === 'assign' ? null : 'assign')}
            >
              📌 Bulk Assign / Reassign
            </button>
            <button
              className={`aax-super-admin-btn aax-super-admin-btn-small${bulkMode === 'shuffle' ? '' : ' aax-super-admin-btn-secondary'}`}
              onClick={() => setBulkMode(bulkMode === 'shuffle' ? null : 'shuffle')}
            >
              🔀 Shuffle / Distribute
            </button>
            {selected.length > 0 && (
              <span style={{ color: '#F0B90B', fontSize: 12, fontWeight: 600 }}>
                {selected.length} selected
                <button onClick={() => setSelected([])} style={{ marginLeft: 8, background: 'transparent', border: '1px solid #444A55', color: '#848E9C', fontSize: 11, padding: '3px 8px', borderRadius: 4, cursor: 'pointer' }}>clear</button>
              </span>
            )}
          </div>

          {/* Bulk Assign / Reassign panel */}
          {bulkMode === 'assign' && (
            <div style={{ background: '#363B44', border: '1px solid #F0B90B', borderRadius: 8, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#F0B90B', fontWeight: 600, marginBottom: 10 }}>
                Bulk Assign / Reassign — {selected.length} lead(s) selected
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: '1 1 160px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Office</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={bulkOfficeId} onChange={e => { setBulkOfficeId(e.target.value); setBulkTeamId(''); setBulkAgentId(''); }}>
                    <option value="">— None (Pool) —</option>
                    {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: '1 1 160px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Team</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={bulkTeamId} onChange={e => { setBulkTeamId(e.target.value); setBulkAgentId(''); }} disabled={!bulkOfficeId}>
                    <option value="">— None —</option>
                    {data.teams.filter(t => t.officeId === bulkOfficeId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: '1 1 160px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Agent</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={bulkAgentId} onChange={e => setBulkAgentId(e.target.value)} disabled={!bulkTeamId}>
                    <option value="">— None —</option>
                    {data.users.filter(u => u.role === ROLE.AGENT && u.teamId === bulkTeamId).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <button className="aax-super-admin-btn" onClick={handleBulkAssign} disabled={selected.length === 0}>Apply</button>
              </div>
              <div style={{ fontSize: 11, color: '#848E9C', marginTop: 8 }}>
                Tip: leaving fields empty assigns to the highest level you picked. Reassigning works the same way — already-assigned leads will move.
              </div>
            </div>
          )}

          {/* Shuffle / Distribute panel */}
          {bulkMode === 'shuffle' && (
            <div style={{ background: '#363B44', border: '1px solid #0A84FF', borderRadius: 8, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#0A84FF', fontWeight: 600, marginBottom: 10 }}>
                Shuffle / Distribute — {selected.length > 0 ? `${selected.length} selected lead(s)` : 'all leads with no agent'}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Distribute among</div>
                  <select className="aax-super-admin-select" value={shuffleScope} onChange={e => { setShuffleScope(e.target.value); setShuffleTargets([]); }}>
                    <option value="offices">Offices</option>
                    <option value="teams">Teams</option>
                    <option value="agents">Agents</option>
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Filter by status (optional)</div>
                  <select className="aax-super-admin-select" value={shuffleStatus} onChange={e => setShuffleStatus(e.target.value)}>
                    <option value="">All statuses</option>
                    {LEAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 6 }}>
                Pick targets ({shuffleTargets.length} selected):
              </div>
              <div style={{ maxHeight: 140, overflowY: 'auto', background: '#2A2E36', border: '1px solid #444A55', borderRadius: 6, padding: 8, display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {(shuffleScope === 'offices' ? data.offices.map(o => ({ id: o.id, label: o.name })) :
                  shuffleScope === 'teams' ? data.teams.map(t => ({ id: t.id, label: `${t.name} (${getOfficeName(t.officeId, data.offices)})` })) :
                  data.users.filter(u => u.role === ROLE.AGENT).map(u => ({ id: u.id, label: `${u.name} · ${getTeamName(u.teamId, data.teams)}` }))
                ).map(t => (
                  <button
                    key={t.id}
                    onClick={() => toggleShuffleTarget(t.id)}
                    style={{
                      padding: '4px 10px', borderRadius: 4, fontSize: 11, cursor: 'pointer',
                      background: shuffleTargets.includes(t.id) ? '#0A84FF' : '#363B44',
                      color: shuffleTargets.includes(t.id) ? '#2A2E36' : '#EAECEF',
                      border: '1px solid #444A55', fontWeight: shuffleTargets.includes(t.id) ? 600 : 400,
                    }}
                  >{t.label}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="aax-super-admin-btn" style={{ background: '#0A84FF', color: '#2A2E36' }} onClick={handleShuffle} disabled={shuffleTargets.length === 0}>🔀 Shuffle Now</button>
                <button className="aax-super-admin-btn aax-super-admin-btn-small aax-super-admin-btn-secondary" onClick={() => setShuffleTargets([])}>Clear targets</button>
              </div>
            </div>
          )}

          <div style={{ fontSize: 12, color: '#848E9C', marginBottom: 8 }}>
            Click any row to open the lead profile. Showing {paged.length} of {filtered.length} leads (page {page}/{totalPages})
          </div>

          <div className="aax-admin-table-container">
            <table className="aax-admin-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}>
                    <input
                      type="checkbox"
                      checked={paged.length > 0 && paged.every(l => selected.includes(l.id))}
                      onChange={e => {
                        if (e.target.checked) setSelected([...new Set([...selected, ...paged.map(l => l.id)])]);
                        else setSelected(selected.filter(id => !paged.find(l => l.id === id)));
                      }}
                    />
                  </th>
                  <th>Name</th>
                  <th>Country</th>
                  <th>Status</th>
                  <th>Office</th>
                  <th>Team</th>
                  <th>Agent</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 20, color: '#848E9C' }}>No leads match your filters.</td></tr>
                ) : paged.map(lead => (
                  <tr key={lead.id} style={{ cursor: 'pointer', background: selected.includes(lead.id) ? '#363B44' : undefined }} onClick={() => openProfile(lead)}>
                    <td onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(lead.id)}
                        onChange={e => setSelected(e.target.checked ? [...selected, lead.id] : selected.filter(id => id !== lead.id))}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{lead.firstName} {lead.lastName}</div>
                      <div style={{ fontSize: 11, color: '#848E9C' }}>{lead.email}</div>
                    </td>
                    <td>{getCountryFlag(lead.countryCode, lead.country)} {lead.country}</td>
                    <td><span className={`aax-status-badge ${statusClass(lead.stage)}`}>{normalizeStage(lead.stage)}</span></td>
                    <td style={{ color: lead.assignedToOffice ? '#EAECEF' : '#F0B90B', fontSize: 12 }}>
                      {lead.assignedToOffice ? getOfficeName(lead.assignedToOffice, data.offices) : 'Pool'}
                    </td>
                    <td style={{ color: lead.assignedToTeam ? '#EAECEF' : '#848E9C', fontSize: 12 }}>
                      {lead.assignedToTeam ? getTeamName(lead.assignedToTeam, data.teams) : '—'}
                    </td>
                    <td style={{ color: lead.assignedToAgent ? '#0ECB81' : '#848E9C', fontSize: 12 }}>
                      {lead.assignedToAgent ? getUserName(lead.assignedToAgent, data.users) : '—'}
                    </td>
                    <td style={{ fontSize: 11, color: '#848E9C' }}>{lead.registeredDate || '—'}</td>
                    <td onClick={e => e.stopPropagation()} style={{ whiteSpace: 'nowrap' }}>
                      <button
                        className="aax-super-admin-btn aax-super-admin-btn-small"
                        style={{ fontSize: 11, padding: '4px 10px' }}
                        onClick={() => {
                          const superAdminId = data.users.find(u => u.role === ROLE.SUPER_ADMIN)?.id;
                          // The /admin/agent/:userId/* route requires :userId to be a user with role AGENT.
                          // Fall back to ANY agent user when the lead is unassigned, so super admin can still
                          // open the lead's full profile page.
                          const agentParam =
                            lead.assignedToAgent ||
                            data.users.find(u => u.role === ROLE.AGENT)?.id;
                          if (!agentParam) {
                            showNotification('No agent available to open this profile.');
                            return;
                          }
                          const target = `/admin/agent/${agentParam}/lead/${lead.id}`;
                          navigate(target, {
                            state: {
                              returnTo: '/admin/super-admin',
                              returnLabel: 'Back to Lead Management',
                              impersonatedFrom: superAdminId,
                            },
                          });
                        }}
                        title="Open the full lead profile page"
                      >Open Profile</button>
                      <button
                        className="aax-super-admin-btn aax-super-admin-btn-small"
                        style={{ fontSize: 11, padding: '4px 10px', marginLeft: 4, background: '#3a7bd5', color: '#fff', fontWeight: 600 }}
                        onClick={() => { setEditingLead(lead); }}
                        title="Edit lead profile fields"
                      >✏ Edit</button>
                      <button
                        className="aax-super-admin-btn aax-super-admin-btn-small"
                        style={{ fontSize: 11, padding: '4px 10px', marginLeft: 4, background: '#FF9F0A', color: '#fff', fontWeight: 600 }}
                        onClick={() => { setKycReviewLead(lead); }}
                        title="Review KYC documents"
                      >🪪 KYC</button>
                      <button
                        className="aax-super-admin-btn aax-super-admin-btn-small"
                        style={{ fontSize: 11, padding: '4px 10px', marginLeft: 4, background: '#0ECB81', color: '#2A2E36', fontWeight: 600 }}
                        onClick={() => enterLeadAccount(lead)}
                        title="Log in to this lead's own account"
                      >Enter Account</button>
                      <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ fontSize: 11, padding: '4px 10px', marginLeft: 4, background: '#c0392b', color: '#fff' }} onClick={() => deleteLead(lead)} title="Move to Recycle Bin">🗑 Bin</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={page === 1} onClick={() => setPage(1)}>«</button>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹ Prev</button>
              <span style={{ color: '#848E9C', fontSize: 12 }}>Page {page} of {totalPages}</span>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next ›</button>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
            </div>
          )}
        </div>
      )}

      {/* ── LEAD PROFILE MODAL ── */}
      {profileLead && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 2000, overflowY: 'auto', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '32px 16px' }} onClick={closeProfile}>
          <div style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 12, width: '100%', maxWidth: 860, padding: 28, position: 'relative' }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: profileLead.isOnline ? '#0ECB81' : '#848E9C', display: 'inline-block' }} />
                  <span style={{ color: profileLead.isOnline ? '#0ECB81' : '#848E9C', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {profileLead.isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
                <h2 style={{ margin: '0 0 4px', color: '#EAECEF', fontSize: 20, fontWeight: 700 }}>{profileLead.firstName} {profileLead.lastName}</h2>
                <div style={{ fontSize: 12, color: '#848E9C' }}>{profileLead.email} · {profileLead.phone}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto', marginLeft: 'auto', flexWrap: 'nowrap' }}>
                <button
                  style={{ background: '#0ECB81', color: '#2A2E36', fontWeight: 600, padding: '8px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, whiteSpace: 'nowrap' }}
                  onClick={() => enterLeadAccount(profileLead)}
                  title="Log in to this lead's own account"
                >
                  Enter Lead Account
                </button>
                <button
                  onClick={closeProfile}
                  style={{ background: 'none', border: '1px solid #444A55', color: '#848E9C', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}
                  aria-label="Close"
                >✕</button>
              </div>
            </div>

            {/* Lead Info Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div style={{ background: '#363B44', borderRadius: 8, padding: 16 }}>
                <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 12 }}>Lead Details</div>
                {[
                  ['Country', `${getCountryFlag(profileLead.countryCode, profileLead.country)} ${profileLead.country || '—'}`],
                  ['Funnel', profileLead.funnel || '—'],
                  ['Affiliate', profileLead.affiliate || '—'],
                  ['Registered', profileLead.registeredDate || '—'],
                  ['Last Comment', profileLead.lastCommentDate || '—'],
                ].map(([label, val]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
                    <span style={{ color: '#848E9C' }}>{label}</span>
                    <span style={{ color: '#EAECEF' }}>{val}</span>
                  </div>
                ))}
              </div>
              <div style={{ background: '#363B44', borderRadius: 8, padding: 16 }}>
                <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 12 }}>Assignment Chain</div>
                {[
                  ['Office', profileOffice?.name || 'Unassigned (Pool)', !!profileLead.assignedToOffice],
                  ['Team', profileTeam?.name || '—', !!profileLead.assignedToTeam],
                  ['Agent', profileAgent?.name || '—', !!profileLead.assignedToAgent],
                  ['Assigned By', profileLead.assignedBy || '—', false],
                ].map(([label, val, active]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
                    <span style={{ color: '#848E9C' }}>{label}</span>
                    <span style={{ color: active ? '#F0B90B' : '#EAECEF' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stage & Comment */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: 11, color: '#848E9C', display: 'block', marginBottom: 6 }}>Select Status</label>
                <select className="aax-super-admin-select" style={{ width: '100%' }} value={profileStage} onChange={e => setProfileStage(e.target.value)}>
                  {LEAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: '#848E9C', display: 'block', marginBottom: 6 }}>Comment</label>
                <textarea
                  value={profileComment}
                  onChange={e => setProfileComment(e.target.value)}
                  rows={3}
                  style={{ width: '100%', background: '#363B44', border: '1px solid #444A55', borderRadius: 6, color: '#EAECEF', padding: '8px 10px', resize: 'vertical', fontSize: 13, boxSizing: 'border-box' }}
                />
              </div>
            </div>

            {/* Reassign Controls */}
            <div style={{ background: '#363B44', borderRadius: 8, padding: 16, marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 12 }}>Reassign</div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 140px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Office</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={reassignOfficeId} onChange={e => { setReassignOfficeId(e.target.value); setReassignTeamId(''); setReassignAgentId(''); }}>
                    <option value="">None (Pool)</option>
                    {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: '1 1 140px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Team</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={reassignTeamId} onChange={e => { setReassignTeamId(e.target.value); setReassignAgentId(''); }} disabled={!reassignOfficeId}>
                    <option value="">None</option>
                    {data.teams.filter(t => t.officeId === reassignOfficeId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: '1 1 140px' }}>
                  <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>Agent</div>
                  <select className="aax-super-admin-select" style={{ width: '100%' }} value={reassignAgentId} onChange={e => setReassignAgentId(e.target.value)} disabled={!reassignTeamId}>
                    <option value="">None</option>
                    {data.users.filter(u => u.role === ROLE.AGENT && u.teamId === reassignTeamId).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Comment History */}
            {profileLead.commentHistory && profileLead.commentHistory.length > 0 && (
              <div style={{ background: '#363B44', borderRadius: 8, padding: 16, marginBottom: 20, maxHeight: 180, overflowY: 'auto' }}>
                <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10 }}>Comment History</div>
                {[...profileLead.commentHistory].reverse().map((entry, i) => (
                  <div key={i} style={{ borderBottom: '1px solid #444A55', paddingBottom: 8, marginBottom: 8, fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <span style={{ color: '#F0B90B', fontWeight: 600 }}>{entry.by}</span>
                      <span style={{ color: '#848E9C' }}>{entry.date}</span>
                    </div>
                    <div style={{ color: '#EAECEF' }}>{entry.text}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="aax-super-admin-btn aax-super-admin-btn-small" onClick={saveProfile}>💾 Save Changes</button>
                <button className="aax-super-admin-btn aax-super-admin-btn-small aax-super-admin-btn-secondary" onClick={unassignLead}>↩ Return to Pool</button>
              </div>
              <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ background: '#c0392b', color: '#fff' }} onClick={() => deleteLead(profileLead)}>🗑️ Move to Bin</button>
            </div>
          </div>
        </div>
      )}

      {editingLead && (
        <EditLeadModal
          lead={editingLead}
          onClose={() => setEditingLead(null)}
          onSave={(updates) => {
            setData(prev => ({
              ...prev,
              leads: prev.leads.map(l => l.id === editingLead.id ? { ...l, ...updates } : l),
            }));
            showNotification(`Profile updated for ${updates.firstName} ${updates.lastName}.`);
            setEditingLead(null);
          }}
        />
      )}

      {kycReviewLead && (
        <KycReviewModal
          lead={kycReviewLead}
          onClose={() => setKycReviewLead(null)}
          onUpdate={(updates) => {
            setData(prev => ({
              ...prev,
              leads: prev.leads.map(l => l.id === kycReviewLead.id ? { ...l, ...updates } : l),
            }));
            setKycReviewLead(prev => prev ? { ...prev, ...updates } : prev);
          }}
          showNotification={showNotification}
        />
      )}
    </div>
  );
}

function RecycleBin({ data, setData, showNotification }) {
  const deletedLeads = data.deletedLeads || [];
  const recycleBin = data.recycleBin || [];

  const restoreLead = (lead) => {
    setData(prev => ({
      ...prev,
      leads: [...(prev.leads || []), lead],
      deletedLeads: (prev.deletedLeads || []).filter(l => l.id !== lead.id),
    }));
    showNotification(`Restored lead "${lead.firstName} ${lead.lastName}".`);
  };
  const purgeLead = (lead) => {
    if (!window.confirm(`Permanently delete "${lead.firstName} ${lead.lastName}"? This cannot be undone.`)) return;
    setData(prev => ({ ...prev, deletedLeads: (prev.deletedLeads || []).filter(l => l.id !== lead.id) }));
    showNotification('Lead permanently removed.');
  };
  const restoreItem = (entry) => {
    setData(prev => {
      const next = { ...prev, recycleBin: (prev.recycleBin || []).filter(e => e.id !== entry.id) };
      if (entry.type === 'office') next.offices = [...(prev.offices || []), entry.item];
      else if (entry.type === 'team') next.teams = [...(prev.teams || []), entry.item];
      else if (entry.type === 'agent' || entry.type === 'user') next.users = [...(prev.users || []), entry.item];
      return next;
    });
    showNotification(`Restored ${entry.type}.`);
  };
  const purgeItem = (entry) => {
    if (!window.confirm(`Permanently delete this ${entry.type}? This cannot be undone.`)) return;
    setData(prev => ({ ...prev, recycleBin: (prev.recycleBin || []).filter(e => e.id !== entry.id) }));
    showNotification(`${entry.type} permanently removed.`);
  };
  const emptyAll = () => {
    if (!window.confirm('Permanently delete ALL items in the bin? This cannot be undone.')) return;
    setData(prev => ({ ...prev, deletedLeads: [], recycleBin: [] }));
    showNotification('Recycle bin emptied.');
  };
  const totalCount = deletedLeads.length + recycleBin.length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, color: '#EAECEF' }}>🗑 Recycle Bin</h2>
          <div style={{ fontSize: 12, color: '#848E9C', marginTop: 4 }}>{totalCount} item{totalCount !== 1 ? 's' : ''} pending permanent deletion.</div>
        </div>
        {totalCount > 0 && (
          <button className="aax-super-admin-btn" style={{ background: '#c0392b', color: '#fff' }} onClick={emptyAll}>Empty Bin</button>
        )}
      </div>

      <div className="aax-super-admin-card" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 13, color: '#848E9C', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Deleted Leads ({deletedLeads.length})</h3>
        {deletedLeads.length === 0 ? (
          <div style={{ color: '#848E9C', fontSize: 13, padding: 12, textAlign: 'center' }}>No deleted leads.</div>
        ) : (
          <div className="aax-super-admin-table-wrapper">
            <table className="aax-super-admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Country</th><th>Status</th><th>Deleted</th><th>Actions</th></tr></thead>
              <tbody>
                {deletedLeads.map(lead => (
                  <tr key={lead.id}>
                    <td style={{ fontWeight: 600 }}>{lead.firstName} {lead.lastName}</td>
                    <td style={{ fontSize: 12, color: '#848E9C' }}>{lead.email}</td>
                    <td>{lead.country}</td>
                    <td><span className={`aax-status-badge ${statusClass(lead.stage)}`}>{normalizeStage(lead.stage)}</span></td>
                    <td style={{ fontSize: 11, color: '#848E9C' }}>{lead.deletedAt ? new Date(lead.deletedAt).toLocaleString() : '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ background: '#0ECB81', color: '#2A2E36' }} onClick={() => restoreLead(lead)}>↻ Restore</button>
                      <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ marginLeft: 4, background: '#c0392b', color: '#fff' }} onClick={() => purgeLead(lead)}>✕ Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="aax-super-admin-card">
        <h3 style={{ margin: '0 0 12px 0', fontSize: 13, color: '#848E9C', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Deleted Offices · Teams · Agents ({recycleBin.length})</h3>
        {recycleBin.length === 0 ? (
          <div style={{ color: '#848E9C', fontSize: 13, padding: 12, textAlign: 'center' }}>No deleted offices, teams, or agents.</div>
        ) : (
          <div className="aax-super-admin-table-wrapper">
            <table className="aax-super-admin-table">
              <thead><tr><th>Type</th><th>Name</th><th>Deleted</th><th>Actions</th></tr></thead>
              <tbody>
                {recycleBin.map(entry => (
                  <tr key={entry.id}>
                    <td><span style={{ padding: '2px 8px', borderRadius: 4, background: '#363B44', color: '#F0B90B', fontSize: 11, textTransform: 'uppercase' }}>{entry.type}</span></td>
                    <td style={{ fontWeight: 600 }}>{entry.item?.name || entry.item?.firstName || entry.id}</td>
                    <td style={{ fontSize: 11, color: '#848E9C' }}>{entry.deletedAt ? new Date(entry.deletedAt).toLocaleString() : '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ background: '#0ECB81', color: '#2A2E36' }} onClick={() => restoreItem(entry)}>↻ Restore</button>
                      <button className="aax-super-admin-btn aax-super-admin-btn-small" style={{ marginLeft: 4, background: '#c0392b', color: '#fff' }} onClick={() => purgeItem(entry)}>✕ Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function SuperAdminPanel({ data, setData, assignOfficeManager, createOfficeWithManager, createTeamLeader, createAgent, toggleStaffBlocked, setLeadAssignment, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const [officeId, setOfficeId] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [managerPassword, setManagerPassword] = useState('');
  const [newManager, setNewManager] = useState(null);
  // Team Leader creation states
  const [tlOfficeId, setTlOfficeId] = useState('');
  const [tlTeamName, setTlTeamName] = useState('');
  const [tlLeaderName, setTlLeaderName] = useState('');
  const [tlLeaderPassword, setTlLeaderPassword] = useState('');
  const [tlTeamSize, setTlTeamSize] = useState('');
  const [newTeamLeader, setNewTeamLeader] = useState(null);
  // Agent creation states
  const [agTeamId, setAgTeamId] = useState('');
  const [agAgentName, setAgAgentName] = useState('');
  const [agAgentPassword, setAgAgentPassword] = useState('');
  const [newAgent, setNewAgent] = useState(null);
  // Hierarchy expansion states (used for inline create-form toggles)
  const [expandedOffices, setExpandedOffices] = useState(new Set());
  const [expandedTeams, setExpandedTeams] = useState(new Set());

  // Staff blocking
  // Derived from data.users so the badge always reflects backend truth
  // (status === 'Suspended' or 'Disabled'). The legacy local-state map has
  // been removed — block/unblock now persists through toggleStaffBlocked.
  const staffBlockedStatus = useMemo(
    () => Object.fromEntries(
      (data.users || []).map((u) => [
        u.id,
        u.status === 'Suspended' || u.status === 'Disabled',
      ])
    ),
    [data.users]
  );
  // Info modal: { type: 'office' | 'team', id }
  const [infoModal, setInfoModal] = useState(null);

  // Edit modal state for renaming staff or changing their password
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [editModalType, setEditModalType] = useState('name'); // 'name' | 'password'
  const [editModalTitle, setEditModalTitle] = useState('');
  const [editingValue, setEditingValue] = useState('');
  const [staffMemberName, setStaffMemberName] = useState('');
  const [editPasswordShown, setEditPasswordShown] = useState(false);

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingStaffId(null);
    setEditingValue('');
    setStaffMemberName('');
    setEditModalTitle('');
    setEditPasswordShown(false);
  };

  const generateStrongPassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnpqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%^&*';
    const pool = upper + lower + digits + symbols;
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    let pwd = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
    for (let i = 0; i < 10; i += 1) pwd += pick(pool);
    pwd = pwd.split('').sort(() => Math.random() - 0.5).join('');
    setEditingValue(pwd);
    setEditPasswordShown(true);
  };

  const passwordStrength = (pw) => {
    if (!pw) return { level: 0, label: 'Empty' };
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (pw.length >= 12) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/\d/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;
    const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
    return { level: score, label: labels[score] };
  };

  const saveStaffEdit = () => {
    if (!editingStaffId) return;
    const value = (editingValue || '').trim();
    if (!value) {
      showNotification(editModalType === 'password' ? 'Password cannot be empty.' : 'Name cannot be empty.');
      return;
    }
    setData(prev => ({
      ...prev,
      users: prev.users.map(u => {
        if (u.id !== editingStaffId) return u;
        if (editModalType === 'name') return { ...u, name: value };
        if (editModalType === 'password') return { ...u, password: value };
        return u;
      }),
    }));
    showNotification(
      editModalType === 'password'
        ? `Password updated for ${staffMemberName}.`
        : `Renamed to "${value}".`
    );
    closeEditModal();
  };

  /**
   * Block / unblock a staff member through the real backend. The data.users
   * array is updated by the parent App.jsx via toggleStaffBlocked, which
   * means the badge re-derives automatically on the next render.
   *
   * Falls back to a no-op + notification if the parent didn't wire the prop
   * (e.g. when the panel is mounted in a non-real-auth test harness).
   */
  const blockUnblockStaff = async (staffId) => {
    const staffMember = data.users.find(u => u.id === staffId);
    if (!staffMember) return;
    if (typeof toggleStaffBlocked !== 'function') {
      showNotification('Block/unblock is unavailable in this view.');
      return;
    }
    const currentlyBlocked = staffBlockedStatus[staffId];
    const updated = await toggleStaffBlocked(staffId, currentlyBlocked);
    if (updated) {
      const isBlocked = updated.status === 'Suspended' || updated.status === 'Disabled';
      showNotification(`${staffMember.name} has been ${isBlocked ? 'blocked' : 'unblocked'}`);
    }
  };

  // Crypto admin data uses leads as the single account source for dashboard finance views.
  const [cryptoTransactionData, setCryptoTransactionData] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_transactions_global');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return initialCryptoTransactionData;
  });
  const [cryptoActivityLog, setCryptoActivityLog] = useState(initialCryptoActivityLog);
  const [cryptoAuditLog, setCryptoAuditLog] = useState(initialCryptoAuditLog);
  const [cryptoCryptoData, setCryptoCryptoData] = useState(initialCryptoData);
  const [cryptoCardData, setCryptoCardData] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_cards_global');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return initialCryptoCardData;
  });
  const [cryptoCardRequestsData, setCryptoCardRequestsData] = useState(initialCryptoCardRequestsData);
  const [cryptoWithdrawalData, setCryptoWithdrawalData] = useState(initialCryptoWithdrawalData);
  const [cryptoUserFees, setCryptoUserFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_user_fees');
      return saved ? { ...initialCryptoUserFees, ...JSON.parse(saved) } : initialCryptoUserFees;
    } catch {
      return initialCryptoUserFees;
    }
  });
  const [cryptoClientSpecificFees, setCryptoClientSpecificFees] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_client_fees');
      return saved ? { ...initialCryptoClientSpecificFees, ...JSON.parse(saved) } : initialCryptoClientSpecificFees;
    } catch {
      return initialCryptoClientSpecificFees;
    }
  });
  const [cryptoPlatformSettings, setCryptoPlatformSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('chainiq_platform_settings');
      return saved ? { ...initialCryptoPlatformSettings, ...JSON.parse(saved) } : initialCryptoPlatformSettings;
    } catch {
      return initialCryptoPlatformSettings;
    }
  });
  const [cryptoDisplaySettings, setCryptoDisplaySettings] = useState(initialCryptoDisplaySettings);
  const [cryptoGlobalAddressData, setCryptoGlobalAddressData] = useState(initialCryptoGlobalAddressData);
  const [cryptoClientAddressData, setCryptoClientAddressData] = useState(initialCryptoClientAddressData);

  const notificationRef = useRef(null);
  const showCryptoNotification = (message, type) => {
    notificationRef.current.show(message, type);
  };
  const logAdminAction = createLogAdminAction(setCryptoAuditLog);
  const logActivity = createLogActivity(setCryptoActivityLog);
  const leadAccounts = data.leads.map(lead => ({
    ...lead,
    name: lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Unknown',
    officeId: lead.assignedToOffice,
    teamId: lead.assignedToTeam,
    agentId: lead.assignedToAgent,
    leadStatus: lead.stage,
    password: lead.clientPassword || '',
    balances: lead.balances || {},
    balanceHistory: lead.balanceHistory || [],
    accountStatus: lead.accountStatus || 'active',
    kycStatus: lead.kycStatus || 'not submitted',
  }));

  const setLeadAccounts = (updater) => {
    setData(prev => {
      const mapped = prev.leads.map(l => ({
        ...l,
        name: l.name || `${l.firstName || ''} ${l.lastName || ''}`.trim() || 'Unknown',
        officeId: l.assignedToOffice,
        teamId: l.assignedToTeam,
        agentId: l.assignedToAgent,
        leadStatus: l.stage,
        password: l.clientPassword || '',
        balances: l.balances || {},
        balanceHistory: l.balanceHistory || [],
        accountStatus: l.accountStatus || 'active',
        kycStatus: l.kycStatus || 'not submitted',
      }));
      const updated = typeof updater === 'function' ? updater(mapped) : updater;
      const changedLeadUpdates = [];
      const updatedById = Object.fromEntries(updated.map(u => [u.id, u]));
      const nextState = {
        ...prev,
        leads: prev.leads.map(l => {
          const u = updatedById[l.id];
          if (!u) return l;
          const nextLead = {
            ...l,
            name: u.name ?? l.name,
            email: u.email ?? l.email,
            phone: u.phone ?? l.phone,
            country: u.country ?? l.country,
            funnel: u.funnel ?? l.funnel,
            affiliate: u.affiliate ?? l.affiliate,
            registeredDate: u.registeredDate ?? l.registeredDate,
            lastCommentDate: u.lastContactedAt ?? u.lastCommentDate ?? l.lastCommentDate,
            assignedToOffice: u.assignedToOffice ?? u.officeId ?? null,
            assignedToTeam: u.assignedToTeam ?? u.teamId ?? null,
            assignedToAgent: u.assignedToAgent ?? u.agentId ?? null,
            stage: u.stage ?? u.leadStatus ?? l.stage,
            status: u.status ?? l.status,
            kycStatus: u.kycStatus || 'not submitted',
            kycNotes: u.kycNotes ?? l.kycNotes,
            clientPassword: u.clientPassword ?? u.password ?? l.clientPassword,
            balances: u.balances || {},
            balanceHistory: u.balanceHistory || [],
            accountStatus: u.accountStatus || 'active',
          };
          if (
            l.name !== nextLead.name ||
            l.email !== nextLead.email ||
            l.phone !== nextLead.phone ||
            l.country !== nextLead.country ||
            l.funnel !== nextLead.funnel ||
            l.affiliate !== nextLead.affiliate ||
            l.registeredDate !== nextLead.registeredDate ||
            l.lastCommentDate !== nextLead.lastCommentDate ||
            l.assignedToOffice !== nextLead.assignedToOffice ||
            l.assignedToTeam !== nextLead.assignedToTeam ||
            l.assignedToAgent !== nextLead.assignedToAgent ||
            l.stage !== nextLead.stage ||
            l.status !== nextLead.status ||
            l.kycNotes !== nextLead.kycNotes ||
            l.clientPassword !== nextLead.clientPassword ||
            JSON.stringify(l.balances || {}) !== JSON.stringify(nextLead.balances || {}) ||
            JSON.stringify(l.balanceHistory || []) !== JSON.stringify(nextLead.balanceHistory || []) ||
            (l.accountStatus || 'active') !== nextLead.accountStatus ||
            (l.kycStatus || 'not submitted') !== nextLead.kycStatus
          ) {
            changedLeadUpdates.push({
              id: l.id,
              updates: {
                name: nextLead.name,
                email: nextLead.email,
                phone: nextLead.phone,
                country: nextLead.country,
                funnel: nextLead.funnel,
                affiliate: nextLead.affiliate,
                registeredDate: nextLead.registeredDate,
                lastCommentDate: nextLead.lastCommentDate,
                assignedToOffice: nextLead.assignedToOffice,
                assignedToTeam: nextLead.assignedToTeam,
                assignedToAgent: nextLead.assignedToAgent,
                stage: nextLead.stage,
                status: nextLead.status,
                kycNotes: nextLead.kycNotes,
                clientPassword: nextLead.clientPassword,
                balances: nextLead.balances,
                balanceHistory: nextLead.balanceHistory,
                accountStatus: nextLead.accountStatus,
                kycStatus: nextLead.kycStatus,
              },
            });
          }
          return nextLead;
        }),
      };
      changedLeadUpdates.forEach(({ id, updates }) => {
        updateLeadApi(id, updates).catch((error) => {
          console.error('[SuperAdminPanel] failed to persist lead account fields', error);
          showNotification('Could not persist lead account update.');
        });
      });
      return nextState;
    });
  };

  useEffect(() => {
    let cancelled = false;
    const loadFinancialData = async () => {
      try {
        const [cards, transactions] = await Promise.all([
          getCardData(),
          getTransactionData(),
        ]);
        if (!cancelled) {
          setCryptoCardData(Array.isArray(cards) ? cards : []);
          setCryptoTransactionData(Array.isArray(transactions) ? transactions : []);
        }
      } catch (error) {
        console.error('[SuperAdminPanel] failed to load financial data', error);
      }
    };
    loadFinancialData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (cryptoPlatformSettings && Object.keys(cryptoPlatformSettings).length > 0) {
      try {
        localStorage.setItem('chainiq_platform_settings', JSON.stringify(cryptoPlatformSettings));
      } catch (err) {
        console.warn('[Admin] Failed to persist platform settings to localStorage', err);
      }
    }
  }, [cryptoPlatformSettings]);

  useEffect(() => {
    try {
      localStorage.setItem('chainiq_user_fees', JSON.stringify(cryptoUserFees));
    } catch (err) {
      console.warn('[Admin] Failed to persist user fees to localStorage', err);
    }
  }, [cryptoUserFees]);

  useEffect(() => {
    try {
      localStorage.setItem('chainiq_client_fees', JSON.stringify(cryptoClientSpecificFees));
    } catch (err) {
      console.warn('[Admin] Failed to persist client-specific fees to localStorage', err);
    }
  }, [cryptoClientSpecificFees]);

  // Persist admin's full card list so leads can see cards admins issued to them,
  // even after a page reload (the lead UI reads this via api.js -> getCardData).
  useEffect(() => {
    try {
      localStorage.setItem('chainiq_cards_global', JSON.stringify(cryptoCardData));
    } catch (err) {
      console.warn('[Admin] Failed to persist cards to localStorage', err);
    }
  }, [cryptoCardData]);

  // Persist admin's full transaction list so leads can see their transactions
  // (and dashboard balances derived from them) without a backend.
  useEffect(() => {
    try {
      localStorage.setItem('chainiq_transactions_global', JSON.stringify(cryptoTransactionData));
    } catch (err) {
      console.warn('[Admin] Failed to persist transactions to localStorage', err);
    }
  }, [cryptoTransactionData]);

  // Persist the admin's working data set (leads, offices, teams, agents, etc.)
  // so credential/contact edits survive a page reload and the impersonated lead
  // reflects the admin's most recent changes.
  useEffect(() => {
    try {
      localStorage.setItem('chainiq_admin_data', JSON.stringify(data));
    } catch (err) {
      console.warn('[Admin] Failed to persist admin data to localStorage', err);
    }
  }, [data]);

  const dataContextValue = {
    leads: leadAccounts, setLeads: setLeadAccounts,
    users: leadAccounts, setUsers: setLeadAccounts,
    transactionData: cryptoTransactionData, setTransactionData: setCryptoTransactionData,
    activityLog: cryptoActivityLog, setActivityLog: setCryptoActivityLog,
    auditLog: cryptoAuditLog, setAuditLog: setCryptoAuditLog,
    cryptoData: cryptoCryptoData, setCryptoData: setCryptoCryptoData,
    cardData: cryptoCardData, setCardData: setCryptoCardData,
    cardRequestsData: cryptoCardRequestsData, setCardRequestsData: setCryptoCardRequestsData,
    withdrawalData: cryptoWithdrawalData, setWithdrawalData: setCryptoWithdrawalData,
    userFees: cryptoUserFees, setUserFees: setCryptoUserFees,
    clientSpecificFees: cryptoClientSpecificFees, setClientSpecificFees: setCryptoClientSpecificFees,
    platformSettingsState: cryptoPlatformSettings, setPlatformSettingsState: setCryptoPlatformSettings,
    displaySettings: cryptoDisplaySettings, setDisplaySettings: setCryptoDisplaySettings,
    globalAddressData: cryptoGlobalAddressData, setGlobalAddressData: setCryptoGlobalAddressData,
    clientAddressData: cryptoClientAddressData, setClientAddressData: setCryptoClientAddressData,
    logAdminAction,
    logActivity,
  };
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [activeSubTab, setActiveSubTab] = useState('Lead Management');
  const tabs = [
    { name: 'Dashboard', icon: faTachometerAlt },
    { name: 'Leads', icon: faUsers },
    { name: 'Offices', icon: faBuilding },
    { name: 'Teams', icon: faUsers },
    { name: 'Agents', icon: faUser },
    { name: 'Recycle Bin', icon: faTrash },
    { name: 'Settings', icon: faCog },
    { name: 'Audit Log', icon: faHistory },
    { name: 'Notifications', icon: faBell },
  ];

  const [uploadOfficeId, setUploadOfficeId] = useState('');
  const [uploadTeamId, setUploadTeamId] = useState('');
  const [uploadAgentId, setUploadAgentId] = useState('');
  const [manualLead, setManualLead] = useState({ firstName: '', lastName: '', email: '', phone: '', country: '', funnel: '', affiliate: '' });
  const [csvPreview, setCsvPreview] = useState([]);
  const [uploadDragOver, setUploadDragOver] = useState(false);
  const [importResults, setImportResults] = useState(null);

  const copyToClipboard = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      showNotification('Login link copied to clipboard');
    } catch {
      showNotification('Copy failed, please copy manually');
    }
  };

  return (
    <NotificationContext.Provider value={showCryptoNotification}>
      <DataContext.Provider value={dataContextValue}>
        <div className="aax-super-admin-container">
          <div className="aax-super-admin-header">
            <h3 className="aax-super-admin-title" style={{ marginRight: 32 }}>⚙️ Super Admin Panel</h3>
            <div className="aax-super-admin-tabs">
              {tabs.map(tab => (
                <button
                  key={tab.name}
                  onClick={() => setActiveTab(tab.name)}
                  className={`aax-super-admin-tab-btn ${activeTab === tab.name ? 'aax-active' : ''}`}
                >
                  <FontAwesomeIcon icon={tab.icon} />
                  {tab.name}
                </button>
              ))}
            </div>
          </div>
          <div className="aax-super-admin-content">
            {activeTab === 'Leads' ? (
              <div className="leads-content">
                <div className="aax-tab-row">
                  <button className={"aax-tab-btn " + (activeSubTab === 'Lead Management' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Lead Management')}>
                    Lead Management
                  </button>
                  <button className={"aax-tab-btn " + (activeSubTab === 'Lead Upload' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Lead Upload')}>
                    Lead Upload
                  </button>
                  <button className={"aax-tab-btn " + (activeSubTab === 'Balances' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Balances')}>
                    Balances
                  </button>
                  <button className={"aax-tab-btn " + (activeSubTab === 'Transactions' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Transactions')}>
                    Transactions
                  </button>
                  <button className={"aax-tab-btn " + (activeSubTab === 'Card Management' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Card Management')}>
                    Card Management
                  </button>
                  <button className={"aax-tab-btn " + (activeSubTab === 'Crypto Addresses' ? 'aax-active' : '')} onClick={() => setActiveSubTab('Crypto Addresses')}>
                    Crypto Addresses
                  </button>
                </div>
                {activeSubTab === 'Lead Management' ? (
                  <div>
                    <div className="aax-super-admin-card">
                      <h2 style={{ marginBottom: 6 }}>👥 Lead Management</h2>
                      <p style={{ color: '#848E9C', fontSize: 13, marginBottom: 20 }}>
                        Leads are the single account source visible to agents, teams, and offices — filtered by their scope. Here you see every record system-wide.
                      </p>
                      <AllLeadsTable data={data} setData={setData} setLeadAssignment={setLeadAssignment} showNotification={showNotification} />
                    </div>
                  </div>
                ) : activeSubTab === 'Lead Upload' ? (
                  <div style={{ padding: 24 }}>
                    <div className="aax-super-admin-card" style={{ marginBottom: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <div>
                          <h2 style={{ margin: '0 0 4px 0' }}>📤 Lead Import</h2>
                          <p style={{ margin: 0, color: '#848E9C', fontSize: 13 }}>Import leads via CSV or add them one at a time. Optionally assign to an office, team, or agent on import.</p>
                        </div>
                        <a href="data:text/csv;charset=utf-8,firstName,lastName,email,phone,country,funnel,affiliate" download="leads-template.csv" style={{ padding: '8px 16px', background: '#444A55', color: '#EAECEF', borderRadius: 8, fontSize: 13, textDecoration: 'none', border: '1px solid #3C4754', whiteSpace: 'nowrap' }}>⬇ Template</a>
                      </div>
                      <div className="aax-super-admin-form-row" style={{ marginBottom: 0 }}>
                        <div className="aax-super-admin-form-group">
                          <label>Assign to Office</label>
                          <select className="aax-super-admin-select" value={uploadOfficeId} onChange={e => { setUploadOfficeId(e.target.value); setUploadTeamId(''); setUploadAgentId(''); }}>
                            <option value="">— Any Office —</option>
                            {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                          </select>
                        </div>
                        <div className="aax-super-admin-form-group">
                          <label>Assign to Team</label>
                          <select className="aax-super-admin-select" value={uploadTeamId} onChange={e => { setUploadTeamId(e.target.value); setUploadAgentId(''); }}>
                            <option value="">— Any Team —</option>
                            {data.teams.filter(t => !uploadOfficeId || t.officeId === uploadOfficeId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                        <div className="aax-super-admin-form-group">
                          <label>Assign to Agent</label>
                          <select className="aax-super-admin-select" value={uploadAgentId} onChange={e => setUploadAgentId(e.target.value)}>
                            <option value="">— Any Agent —</option>
                            {data.users.filter(u => u.role === ROLE.AGENT && (!uploadTeamId || u.teamId === uploadTeamId)).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                      <div className="aax-super-admin-card">
                        <h3 style={{ margin: '0 0 16px 0', fontSize: 14, fontWeight: 600 }}>CSV File Import</h3>
                        <div
                          onDragOver={e => { e.preventDefault(); setUploadDragOver(true); }}
                          onDragLeave={() => setUploadDragOver(false)}
                          onDrop={e => {
                            e.preventDefault(); setUploadDragOver(false);
                            const file = e.dataTransfer.files[0];
                            if (file && file.name.endsWith('.csv')) {
                              const reader = new FileReader();
                              reader.onload = ev => {
                                const rows = ev.target.result.split('\n').filter(l => l.trim());
                                const headers = rows[0].split(',').map(h => h.trim());
                                setCsvPreview(rows.slice(1).map(line => { const v = line.split(','); return headers.reduce((o,h,i) => { o[h] = (v[i]||'').trim(); return o; }, {}); }));
                                setImportResults(null);
                              };
                              reader.readAsText(file);
                            } else { showNotification('Please drop a valid .csv file'); }
                          }}
                          onClick={() => document.getElementById('csvUploadInput').click()}
                          style={{ border: '2px dashed ' + (uploadDragOver ? '#F0B90B' : '#444A55'), borderRadius: 10, padding: '28px 20px', textAlign: 'center', marginBottom: 16, cursor: 'pointer', transition: 'all 0.2s', background: uploadDragOver ? 'rgba(240,185,11,0.04)' : 'transparent' }}
                        >
                          <div style={{ fontSize: 28, marginBottom: 8 }}>📂</div>
                          <div style={{ color: '#EAECEF', fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Drag &amp; drop a CSV file</div>
                          <div style={{ color: '#848E9C', fontSize: 12 }}>or click to browse &nbsp;&middot;&nbsp; columns: firstName, lastName, email, phone, country, funnel, affiliate</div>
                          <input id="csvUploadInput" type="file" accept=".csv" style={{ display: 'none' }} onChange={e => {
                            const file = e.target.files[0]; if (!file) return;
                            const reader = new FileReader();
                            reader.onload = ev => {
                              const rows = ev.target.result.split('\n').filter(l => l.trim());
                              const headers = rows[0].split(',').map(h => h.trim());
                              setCsvPreview(rows.slice(1).map(line => { const v = line.split(','); return headers.reduce((o,h,i) => { o[h] = (v[i]||'').trim(); return o; }, {}); }));
                              setImportResults(null);
                            };
                            reader.readAsText(file); e.target.value = '';
                          }} />
                        </div>
                        {csvPreview.length > 0 && (
                          <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                              <span style={{ color: '#848E9C', fontSize: 13 }}>{csvPreview.length} rows detected</span>
                              <button onClick={() => { setCsvPreview([]); setImportResults(null); }} style={{ padding: '3px 10px', background: 'transparent', border: '1px solid #3C4754', borderRadius: 6, color: '#848E9C', fontSize: 12, cursor: 'pointer' }}>✕ Clear</button>
                            </div>
                            <div className="aax-super-admin-table-wrapper" style={{ maxHeight: 220, overflowY: 'auto', marginBottom: 12 }}>
                              <table className="aax-super-admin-table">
                                <thead><tr>{csvPreview[0] && Object.keys(csvPreview[0]).map(h => <th key={h}>{h}</th>)}</tr></thead>
                                <tbody>{csvPreview.slice(0,10).map((row,i) => <tr key={i}>{Object.values(row).map((v,j) => <td key={j}>{v||'—'}</td>)}</tr>)}</tbody>
                              </table>
                            </div>
                            {csvPreview.length > 10 && <p style={{ color: '#848E9C', fontSize: 11, marginBottom: 10, margin: '0 0 10px 0' }}>Showing first 10 of {csvPreview.length} rows</p>}
                            <button className="aax-super-admin-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={() => {
                              const newLeads = csvPreview.map((row, idx) => ({
                                id: 'import-' + Date.now() + '-' + idx,
                                firstName: row.firstName || row.first_name || '',
                                lastName: row.lastName || row.last_name || '',
                                email: row.email || '',
                                phone: row.phone || '',
                                country: row.country || '',
                                funnel: row.funnel || '',
                                affiliate: row.affiliate || '',
                                stage: 'New',
                                registeredDate: new Date().toISOString().split('T')[0],
                                assignedToOffice: uploadOfficeId || null,
                                assignedToTeam: uploadTeamId || null,
                                assignedToAgent: uploadAgentId || null,
                                commentHistory: [],
                              }));
                              setData(prev => ({ ...prev, leads: [...prev.leads, ...newLeads] }));
                              setImportResults({ count: newLeads.length });
                              setCsvPreview([]);
                              showNotification(newLeads.length + ' leads imported successfully');
                            }}>✓ Import {csvPreview.length} Leads</button>
                          </>
                        )}
                        {importResults && (
                          <div style={{ background: 'rgba(69,210,160,0.08)', border: '1px solid #45d2a030', borderRadius: 8, padding: 14, marginTop: 12, textAlign: 'center' }}>
                            <div style={{ color: '#45d2a0', fontWeight: 700 }}>✅ {importResults.count} leads imported</div>
                            <div style={{ color: '#848E9C', fontSize: 12, marginTop: 4 }}>They now appear in Lead Management</div>
                          </div>
                        )}
                      </div>
                      <div className="aax-super-admin-card">
                        <h3 style={{ margin: '0 0 16px 0', fontSize: 14, fontWeight: 600 }}>Manual Entry</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                            <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>First Name *</div><input className="aax-super-admin-input" placeholder="First name..." value={manualLead.firstName} onChange={e => setManualLead(p => ({ ...p, firstName: e.target.value }))} autoComplete="off" /></div>
                            <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Last Name</div><input className="aax-super-admin-input" placeholder="Last name..." value={manualLead.lastName} onChange={e => setManualLead(p => ({ ...p, lastName: e.target.value }))} autoComplete="off" /></div>
                          </div>
                          <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Email *</div><input className="aax-super-admin-input" placeholder="email@example.com" type="email" value={manualLead.email} onChange={e => setManualLead(p => ({ ...p, email: e.target.value }))} autoComplete="off" /></div>
                          <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Phone</div><input className="aax-super-admin-input" placeholder="+1 234 567 8900" value={manualLead.phone} onChange={e => setManualLead(p => ({ ...p, phone: e.target.value }))} autoComplete="off" /></div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                            <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Country</div><input className="aax-super-admin-input" placeholder="Country..." value={manualLead.country} onChange={e => setManualLead(p => ({ ...p, country: e.target.value }))} autoComplete="off" /></div>
                            <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Funnel</div><input className="aax-super-admin-input" placeholder="Funnel name..." value={manualLead.funnel} onChange={e => setManualLead(p => ({ ...p, funnel: e.target.value }))} autoComplete="off" /></div>
                          </div>
                          <div><div style={{ fontSize: 12, color: '#848E9C', marginBottom: 4 }}>Affiliate</div><input className="aax-super-admin-input" placeholder="Affiliate code..." value={manualLead.affiliate} onChange={e => setManualLead(p => ({ ...p, affiliate: e.target.value }))} autoComplete="off" /></div>
                          <button className="aax-super-admin-btn" style={{ width: '100%', justifyContent: 'center', marginTop: 4 }} disabled={!manualLead.firstName || !manualLead.email} onClick={() => {
                            const newLead = { id: 'manual-' + Date.now(), ...manualLead, stage: 'New', registeredDate: new Date().toISOString().split('T')[0], assignedToOffice: uploadOfficeId || null, assignedToTeam: uploadTeamId || null, assignedToAgent: uploadAgentId || null, commentHistory: [] };
                            setData(prev => ({ ...prev, leads: [...prev.leads, newLead] }));
                            setManualLead({ firstName: '', lastName: '', email: '', phone: '', country: '', funnel: '', affiliate: '' });
                            showNotification('Lead added successfully');
                          }}>✓ Add Lead</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : activeSubTab === 'Balances' ? (
                  <Balances />
                ) : activeSubTab === 'Transactions' ? (
                  <Transactions />
                ) : activeSubTab === 'Card Management' ? (
                  <CardManagement />
                ) : activeSubTab === 'Crypto Addresses' ? (
                  <CryptoAddresses />
                ) : null}
              </div>
            ) : activeTab === 'Offices' ? (
              <div style={{ padding: 24 }}>
                <div className="aax-super-admin-card" style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h2 style={{ margin: '0 0 4px 0' }}>🏢 Offices</h2>
                      <p style={{ margin: 0, color: '#848E9C', fontSize: 13 }}>{data.offices.length} offices &mdash; manage offices and their managers</p>
                    </div>
                    <button className="aax-super-admin-btn" onClick={() => setExpandedOffices(prev => { const s = new Set(prev); s.has('__create') ? s.delete('__create') : s.add('__create'); return s; })}>
                      {expandedOffices.has('__create') ? '✕ Cancel' : '➕ New Office'}
                    </button>
                  </div>
                </div>
                {expandedOffices.has('__create') && (
                  <div className="aax-super-admin-card" style={{ marginBottom: 20, background: 'rgba(243,186,47,0.04)', borderColor: '#F0B90B30' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: 14, fontWeight: 600 }}>New Office &amp; Manager</h3>
                    <div className="aax-super-admin-form-row">
                      <div className="aax-super-admin-form-group">
                        <label>Office Name</label>
                        <input className="aax-super-admin-input" autoComplete="off" placeholder="Office name..." value={officeName} onChange={e => setOfficeName(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Manager Name</label>
                        <input className="aax-super-admin-input" autoComplete="off" placeholder="Manager name..." value={managerName} onChange={e => setManagerName(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Password</label>
                        <input className="aax-super-admin-input" autoComplete="new-password" placeholder="Password..." type="password" value={managerPassword} onChange={e => setManagerPassword(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group" style={{ justifyContent: 'flex-end' }}>
                        <label style={{ visibility: 'hidden' }}>_</label>
                        <button className="aax-super-admin-btn" disabled={!officeName || !managerName || !managerPassword} onClick={() => {
                          const newMgr = createOfficeWithManager(officeName, managerName, managerPassword);
                          if (newMgr) setNewManager(newMgr);
                          setOfficeName(''); setManagerName(''); setManagerPassword('');
                          showNotification('Office and Manager created successfully!');
                        }}>✓ Create</button>
                      </div>
                    </div>
                    {newManager && (
                      <div className="aax-credentials-output-container" style={{ marginTop: 14 }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: 13 }}>Created: {newManager.name}</h4>
                        <div className="aax-credential-item"><span>Login Link</span><code>{newManager.loginLink}</code><button className="aax-link-copy-btn" onClick={() => copyToClipboard(newManager.loginLink)}>📋 Copy</button></div>
                        <div className="aax-credential-item"><span>Password</span><code>{newManager.password}</code><button className="aax-link-copy-btn" onClick={() => copyToClipboard(newManager.password)}>📋 Copy</button></div>
                      </div>
                    )}
                  </div>
                )}
                <div className="aax-super-admin-card">
                  <div className="aax-super-admin-table-wrapper">
                    <table className="aax-super-admin-table">
                      <thead>
                        <tr>
                          <th>Office</th>
                          <th>Manager</th>
                          <th style={{ textAlign: 'center' }}>Teams</th>
                          <th style={{ textAlign: 'center' }}>Agents</th>
                          <th style={{ textAlign: 'center' }}>Leads</th>
                          <th style={{ textAlign: 'center' }}>Deposits</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.offices.map(office => {
                          const officeManager = data.users.find(u => u.role === ROLE.OFFICE_MANAGER && u.officeId === office.id);
                          const officeTeams = data.teams.filter(t => t.officeId === office.id);
                          const officeLeads = data.leads.filter(l => l.assignedToOffice === office.id);
                          const officeAgents = data.users.filter(u => u.role === ROLE.AGENT && u.officeId === office.id);
                          const officeDeposits = officeLeads.filter(l => l.stage === 'Deposit').length;
                          return (
                            <tr key={office.id} style={{ cursor: 'pointer' }} onClick={() => setInfoModal({ type: 'office', id: office.id })}>
                              <td style={{ fontWeight: 600 }}>{office.name}</td>
                              <td>
                                {officeManager ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span className={'status-indicator ' + (officeManager.isLoggedIn ? 'aax-online' : 'aax-offline')}></span>
                                    {officeManager.name}
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <select className="aax-super-admin-select" style={{ fontSize: 12, padding: '3px 6px', flex: 1 }} value={officeId} onChange={e => setOfficeId(e.target.value)}>
                                      <option value="">Assign manager...</option>
                                      {data.users.filter(u => u.role === ROLE.OFFICE_MANAGER && !u.officeId).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                    </select>
                                    <button className="aax-super-admin-btn aax-super-admin-btn-small" disabled={!officeId} onClick={() => { assignOfficeManager(office.id, officeId); showNotification('Manager assigned!'); setOfficeId(''); }}>✓</button>
                                  </div>
                                )}
                              </td>
                              <td style={{ textAlign: 'center' }}>{officeTeams.length}</td>
                              <td style={{ textAlign: 'center' }}>{officeAgents.length}</td>
                              <td style={{ textAlign: 'center' }}>{officeLeads.length}</td>
                              <td style={{ textAlign: 'center', color: '#45d2a0', fontWeight: 600 }}>{officeDeposits}</td>
                              <td>
                                {officeManager ? (
                                  <span className={'aax-badge ' + (staffBlockedStatus[officeManager.id] ? 'aax-badge-danger' : 'aax-badge-success')}>{staffBlockedStatus[officeManager.id] ? 'Blocked' : 'Active'}</span>
                                ) : <span className="aax-badge aax-badge-warning">No Manager</span>}
                              </td>
                              <td>
                                {officeManager && (
                                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
                                    <button className={'aax-staff-action-btn ' + (staffBlockedStatus[officeManager.id] ? 'btn-unblock' : 'btn-block')} onClick={() => blockUnblockStaff(officeManager.id, ROLE.OFFICE_MANAGER)} title={staffBlockedStatus[officeManager.id] ? 'Unblock' : 'Block'}>{staffBlockedStatus[officeManager.id] ? '🔓 Unblock' : '🔒 Block'}</button>
                                    <button className="aax-staff-action-btn btn-edit-name" onClick={() => { setEditingStaffId(officeManager.id); setEditModalType('name'); setEditingValue(officeManager.name); setStaffMemberName(officeManager.name); setEditModalTitle('Edit Name — ' + officeManager.name); setIsEditModalOpen(true); }} title="Edit name">✏️ Rename</button>
                                    <button className="aax-staff-action-btn btn-edit-password" onClick={() => { setEditingStaffId(officeManager.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(officeManager.name); setEditModalTitle('Change Password — ' + officeManager.name); setIsEditModalOpen(true); }} title="Change password">🔐 Password</button>
                                    <button className="aax-staff-action-btn btn-impersonate" onClick={() => navigate('/admin/office-manager/' + officeManager.id)} title="View panel">👁️ View Panel</button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'Teams' ? (
              <div style={{ padding: 24 }}>
                <div className="aax-super-admin-card" style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h2 style={{ margin: '0 0 4px 0' }}>👥 Teams</h2>
                      <p style={{ margin: 0, color: '#848E9C', fontSize: 13 }}>{data.teams.length} teams &mdash; manage teams and their leaders</p>
                    </div>
                    <button className="aax-super-admin-btn" onClick={() => setExpandedTeams(prev => { const s = new Set(prev); s.has('__create') ? s.delete('__create') : s.add('__create'); return s; })}>
                      {expandedTeams.has('__create') ? '✕ Cancel' : '➕ New Team'}
                    </button>
                  </div>
                </div>
                {expandedTeams.has('__create') && (
                  <div className="aax-super-admin-card" style={{ marginBottom: 20, background: 'rgba(69,210,160,0.04)', borderColor: '#45d2a030' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: 14, fontWeight: 600 }}>New Team &amp; Leader</h3>
                    <div className="aax-super-admin-form-row">
                      <div className="aax-super-admin-form-group">
                        <label>Office</label>
                        <select className="aax-super-admin-select" value={tlOfficeId} onChange={e => setTlOfficeId(e.target.value)}>
                          <option value="">Choose office...</option>
                          {data.offices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Team Name</label>
                        <input className="aax-super-admin-input" autoComplete="off" placeholder="Team name..." value={tlTeamName} onChange={e => setTlTeamName(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Max Size</label>
                        <input className="aax-super-admin-input" autoComplete="off" placeholder="e.g. 10" type="number" value={tlTeamSize} onChange={e => setTlTeamSize(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Leader Name</label>
                        <input className="aax-super-admin-input" autoComplete="off" placeholder="Leader name..." value={tlLeaderName} onChange={e => setTlLeaderName(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Password</label>
                        <input className="aax-super-admin-input" autoComplete="new-password" placeholder="Password..." type="password" value={tlLeaderPassword} onChange={e => setTlLeaderPassword(e.target.value)} />
                      </div>
                      <div className="aax-super-admin-form-group" style={{ justifyContent: 'flex-end' }}>
                        <label style={{ visibility: 'hidden' }}>_</label>
                        <button className="aax-super-admin-btn" disabled={!tlOfficeId || !tlTeamName || !tlLeaderName || !tlLeaderPassword || !tlTeamSize} onClick={() => {
                          const newTl = createTeamLeader(tlOfficeId, tlTeamName, tlLeaderName, tlLeaderPassword, tlTeamSize);
                          if (newTl) setNewTeamLeader(newTl);
                          setTlOfficeId(''); setTlTeamName(''); setTlLeaderName(''); setTlLeaderPassword(''); setTlTeamSize('');
                          showNotification('Team and Leader created successfully!');
                        }}>✓ Create</button>
                      </div>
                    </div>
                    {newTeamLeader && (
                      <div className="aax-credentials-output-container" style={{ marginTop: 14 }}>
                        <h4 style={{ margin: '0 0 10px 0', fontSize: 13 }}>Created: {newTeamLeader.name}</h4>
                        <div className="aax-credential-item"><span>Login Link</span><code>{newTeamLeader.loginLink}</code><button className="aax-link-copy-btn" onClick={() => copyToClipboard(newTeamLeader.loginLink)}>📋 Copy</button></div>
                        <div className="aax-credential-item"><span>Password</span><code>{newTeamLeader.password}</code><button className="aax-link-copy-btn" onClick={() => copyToClipboard(newTeamLeader.password)}>📋 Copy</button></div>
                      </div>
                    )}
                  </div>
                )}
                <div className="aax-super-admin-card">
                  <div className="aax-super-admin-table-wrapper">
                    <table className="aax-super-admin-table">
                      <thead>
                        <tr>
                          <th>Team</th>
                          <th>Office</th>
                          <th>Leader</th>
                          <th style={{ textAlign: 'center' }}>Agents</th>
                          <th style={{ textAlign: 'center' }}>Leads</th>
                          <th style={{ textAlign: 'center' }}>Deposits</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.teams.map(team => {
                          const teamLeader = data.users.find(u => u.role === ROLE.TEAM_LEADER && u.teamId === team.id);
                          const teamAgents = data.users.filter(u => u.role === ROLE.AGENT && u.teamId === team.id);
                          const teamLeads = data.leads.filter(l => l.assignedToTeam === team.id);
                          const teamDeposits = teamLeads.filter(l => l.stage === 'Deposit').length;
                          const office = data.offices.find(o => o.id === team.officeId);
                          return (
                            <tr key={team.id} style={{ cursor: 'pointer' }} onClick={() => setInfoModal({ type: 'team', id: team.id })}>
                              <td style={{ fontWeight: 600 }}>{team.name}</td>
                              <td style={{ color: '#848E9C' }}>{office ? office.name : '—'}</td>
                              <td>
                                {teamLeader ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span className={'status-indicator ' + (teamLeader.isLoggedIn ? 'aax-online' : 'aax-offline')}></span>
                                    {teamLeader.name}
                                  </div>
                                ) : <span style={{ color: '#848E9C', fontSize: 12 }}>Unassigned</span>}
                              </td>
                              <td style={{ textAlign: 'center' }}>{teamAgents.length}</td>
                              <td style={{ textAlign: 'center' }}>{teamLeads.length}</td>
                              <td style={{ textAlign: 'center', color: '#45d2a0', fontWeight: 600 }}>{teamDeposits}</td>
                              <td>
                                {teamLeader ? (
                                  <span className={'aax-badge ' + (staffBlockedStatus[teamLeader.id] ? 'aax-badge-danger' : 'aax-badge-success')}>{staffBlockedStatus[teamLeader.id] ? 'Blocked' : 'Active'}</span>
                                ) : <span className="aax-badge aax-badge-warning">No Leader</span>}
                              </td>
                              <td>
                                {teamLeader && (
                                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
                                    <button className={'aax-staff-action-btn ' + (staffBlockedStatus[teamLeader.id] ? 'btn-unblock' : 'btn-block')} onClick={() => blockUnblockStaff(teamLeader.id, ROLE.TEAM_LEADER)} title={staffBlockedStatus[teamLeader.id] ? 'Unblock' : 'Block'}>{staffBlockedStatus[teamLeader.id] ? '🔓 Unblock' : '🔒 Block'}</button>
                                    <button className="aax-staff-action-btn btn-edit-name" onClick={() => { setEditingStaffId(teamLeader.id); setEditModalType('name'); setEditingValue(teamLeader.name); setStaffMemberName(teamLeader.name); setEditModalTitle('Edit Name — ' + teamLeader.name); setIsEditModalOpen(true); }} title="Edit name">✏️ Rename</button>
                                    <button className="aax-staff-action-btn btn-edit-password" onClick={() => { setEditingStaffId(teamLeader.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(teamLeader.name); setEditModalTitle('Change Password — ' + teamLeader.name); setIsEditModalOpen(true); }} title="Change password">🔐 Password</button>
                                    <button className="aax-staff-action-btn btn-impersonate" onClick={() => navigate('/admin/team-leader/' + teamLeader.id)} title="View panel">👁️ View Panel</button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'Agents' ? (
              <div style={{ padding: 24 }}>
                <div className="aax-super-admin-card">
                  <h2>👤 Agents Management</h2>
                  <p style={{ color: '#848E9C', fontSize: 13, marginBottom: 20 }}>
                    Manage agents, assign to teams, and oversee agent performance.
                  </p>
                  
                  {/* Create Agent Form */}
                  <div className="aax-super-admin-card" style={{ marginBottom: 24, background: 'rgba(52,152,219,0.1)' }}>
                    <h3>👤 Create Agent</h3>
                    <div className="aax-super-admin-form-row">
                      <div className="aax-super-admin-form-group">
                        <label>Select Team</label>
                        <select 
                          className="aax-super-admin-select" 
                          value={agTeamId} 
                          onChange={(e) => setAgTeamId(e.target.value)}
                        >
                          <option value="">Choose a team...</option>
                          {data.teams.map((team) => <option key={team.id} value={team.id}>{team.name} ({getOfficeName(team.officeId, data.offices)})</option>)}
                        </select>
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Agent Name</label>
                        <input 
                          className="aax-super-admin-input" 
                          autoComplete="off" 
                          placeholder="Enter agent name..." 
                          value={agAgentName} 
                          onChange={(e) => setAgAgentName(e.target.value)} 
                        />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <label>Agent Password</label>
                        <input 
                          className="aax-super-admin-input"
                          autoComplete="new-password" 
                          placeholder="Enter password..." 
                          value={agAgentPassword} 
                          onChange={(e) => setAgAgentPassword(e.target.value)} 
                          type="password" 
                        />
                      </div>
                      <div className="aax-super-admin-form-group">
                        <button 
                          className="aax-super-admin-btn aax-super-admin-btn-small" 
                          disabled={!agTeamId || !agAgentName || !agAgentPassword} 
                          onClick={() => {
                            const newAg = createAgent(agTeamId, agAgentName, agAgentPassword);
                            if (newAg) setNewAgent(newAg);
                            setAgTeamId(''); setAgAgentName(''); setAgAgentPassword('');
                            showNotification('Agent created successfully!');
                          }}
                        >
                          ✓ Create
                        </button>
                      </div>
                    </div>
                    {newAgent && (
                      <div className="aax-credentials-output-container">
                        <h4>New Agent Created</h4>
                        <div className="aax-credential-item">
                          <span>Name:</span>
                          <code>{newAgent.name}</code>
                        </div>
                        <div className="aax-credential-item">
                          <span>Login Link:</span>
                          <code>{newAgent.loginLink}</code>
                          <button 
                            className="aax-link-copy-btn" 
                            onClick={() => copyToClipboard(newAgent.loginLink)} 
                            title="Copy login link"
                          >
                            📋 Copy Link
                          </button>
                        </div>
                        <div className="aax-credential-item">
                          <span>Password:</span>
                          <code>{newAgent.password}</code>
                          <button 
                            className="aax-link-copy-btn" 
                            onClick={() => copyToClipboard(newAgent.password)} 
                            title="Copy password"
                          >
                            📋 Copy Password
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Agents Table */}
                  <div className="aax-super-admin-table-wrapper">
                    <table className="aax-super-admin-table">
                      <thead>
                        <tr>
                          <th>Agent Name</th>
                          <th>Team</th>
                          <th>Office</th>
                          <th>Leads</th>
                          <th>Deposits</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.users.filter(u => u.role === ROLE.AGENT).map((agent) => {
                          const agentTeam = data.teams.find(t => t.id === agent.teamId);
                          const agentOffice = data.offices.find(o => o.id === agent.officeId);
                          const agentLeads = data.leads.filter(l => l.assignedToAgent === agent.id);
                          const agentDeposits = agentLeads.filter(l => l.stage === 'Deposit').length;
                          
                          return (
                            <tr key={agent.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span className={`status-indicator ${agent.isLoggedIn ? 'aax-online' : 'aax-offline'}`}></span>
                                  {agent.name}
                                </div>
                              </td>
                              <td>{agentTeam?.name || 'Unassigned'}</td>
                              <td>{agentOffice?.name || 'Unknown'}</td>
                              <td>{agentLeads.length}</td>
                              <td>{agentDeposits}</td>
                              <td>
                                <span className={`aax-badge ${staffBlockedStatus[agent.id] ? 'aax-badge-danger' : 'aax-badge-success'}`}>
                                  {staffBlockedStatus[agent.id] ? 'Blocked' : 'Active'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                  <button 
                                    className={`aax-staff-action-btn ${staffBlockedStatus[agent.id] ? 'btn-unblock' : 'btn-block'}`}
                                    onClick={() => blockUnblockStaff(agent.id, ROLE.AGENT)}
                                    title={staffBlockedStatus[agent.id] ? 'Unblock this agent' : 'Block this agent'}
                                  >
                                    {staffBlockedStatus[agent.id] ? '🔓 Unblock' : '🔒 Block'}
                                  </button>
                                  <button 
                                    className="aax-staff-action-btn btn-edit-name"
                                    onClick={() => { setEditingStaffId(agent.id); setEditModalType('name'); setEditingValue(agent.name); setStaffMemberName(agent.name); setEditModalTitle(`Edit Name - ${agent.name}`); setIsEditModalOpen(true); }}
                                    title="Edit agent name"
                                  >
                                    ✏️ Name
                                  </button>
                                  <button 
                                    className="aax-staff-action-btn btn-edit-password"
                                    onClick={() => { setEditingStaffId(agent.id); setEditModalType('password'); setEditingValue(''); setStaffMemberName(agent.name); setEditModalTitle(`Change Password - ${agent.name}`); setIsEditModalOpen(true); }}
                                    title="Change agent password"
                                  >
                                    🔐 Password
                                  </button>
                                  <button 
                                    className="aax-staff-action-btn btn-impersonate" 
                                    onClick={() => navigate(`/admin/agent/${agent.id}`)}
                                    title="Impersonate this agent"
                                  >
                                    👁️ View
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'Dashboard' ? (
              <Dashboard offices={data.offices} teams={data.teams} staffUsers={data.users} />
            ) : activeTab === 'Settings' ? (
              <Settings />
            ) : activeTab === 'Audit Log' ? (
              <AuditLog />
            ) : activeTab === 'Notifications' ? (
              <Notifications data={data} setData={setData} currentUserId={data.users.find(u => u.role === ROLE.SUPER_ADMIN)?.id} />
            ) : activeTab === 'Recycle Bin' ? (
              <RecycleBin data={data} setData={setData} showNotification={showNotification} />
            ) : null}
            <NotificationToast ref={notificationRef} />
          </div>
        </div>

        {/* Office / Team info modal */}
        {infoModal && (() => {
          const isOffice = infoModal.type === 'office';
          const office = isOffice ? data.offices.find(o => o.id === infoModal.id) : null;
          const team = !isOffice ? data.teams.find(t => t.id === infoModal.id) : null;
          if (!office && !team) return null;
          const officeForTeam = team ? data.offices.find(o => o.id === team.officeId) : null;
          const manager = isOffice ? data.users.find(u => u.role === ROLE.OFFICE_MANAGER && u.officeId === office.id) : null;
          const leader = team ? data.users.find(u => u.role === ROLE.TEAM_LEADER && u.teamId === team.id) : null;
          const teamsList = isOffice ? data.teams.filter(t => t.officeId === office.id) : [];
          const agentsList = isOffice
            ? data.users.filter(u => u.role === ROLE.AGENT && u.officeId === office.id)
            : data.users.filter(u => u.role === ROLE.AGENT && u.teamId === team.id);
          const leadsList = isOffice
            ? data.leads.filter(l => l.assignedToOffice === office.id)
            : data.leads.filter(l => l.assignedToTeam === team.id);
          const deposits = leadsList.filter(l => l.stage === 'Deposit').length;
          const title = isOffice ? `🏢 ${office.name}` : `👥 ${team.name}`;
          const head = isOffice ? 'Office Details' : `Team Details — ${officeForTeam?.name || ''}`;
          return (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 2000, overflowY: 'auto', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '32px 16px' }} onClick={() => setInfoModal(null)}>
              <div style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 12, width: '100%', maxWidth: 760, padding: 24 }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <h2 style={{ margin: 0, color: '#EAECEF', fontSize: 20 }}>{title}</h2>
                    <div style={{ fontSize: 12, color: '#848E9C', marginTop: 4 }}>{head}</div>
                  </div>
                  <button onClick={() => setInfoModal(null)} style={{ background: 'none', border: '1px solid #444A55', color: '#848E9C', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>✕</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10, marginBottom: 18 }}>
                  {[
                    isOffice && { label: 'Teams', value: teamsList.length, color: '#0A84FF' },
                    { label: 'Agents', value: agentsList.length, color: '#F0B90B' },
                    { label: 'Leads', value: leadsList.length, color: '#EAECEF' },
                    { label: 'Deposits', value: deposits, color: '#0ECB81' },
                  ].filter(Boolean).map(s => (
                    <div key={s.label} style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 6, padding: '10px 14px' }}>
                      <div style={{ fontSize: 11, color: '#848E9C', marginBottom: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ background: '#363B44', borderRadius: 8, padding: 14, marginBottom: 14 }}>
                  <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10 }}>{isOffice ? 'Office Manager' : 'Team Leader'}</div>
                  {(manager || leader) ? (
                    <div style={{ fontSize: 13, color: '#EAECEF', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div><strong>Name:</strong> {(manager || leader).name}</div>
                      <div><strong>Status:</strong> {staffBlockedStatus[(manager || leader).id] ? 'Blocked' : 'Active'} · {(manager || leader).isLoggedIn ? 'Online' : 'Offline'}</div>
                      <div style={{ fontSize: 12, color: '#848E9C' }}><strong>ID:</strong> {(manager || leader).id}</div>
                    </div>
                  ) : <div style={{ color: '#848E9C', fontSize: 13 }}>No {isOffice ? 'manager' : 'leader'} assigned.</div>}
                </div>

                {isOffice && teamsList.length > 0 && (
                  <div style={{ background: '#363B44', borderRadius: 8, padding: 14, marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10 }}>Teams ({teamsList.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                      {teamsList.map(t => {
                        const tl = data.users.find(u => u.role === ROLE.TEAM_LEADER && u.teamId === t.id);
                        const tAgents = data.users.filter(u => u.role === ROLE.AGENT && u.teamId === t.id).length;
                        const tLeads = data.leads.filter(l => l.assignedToTeam === t.id).length;
                        return (
                          <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#EAECEF', padding: '6px 8px', background: '#2A2E36', borderRadius: 4 }}>
                            <span>{t.name} {tl && <span style={{ color: '#848E9C' }}>· {tl.name}</span>}</span>
                            <span style={{ color: '#848E9C' }}>{tAgents} agents · {tLeads} leads</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {agentsList.length > 0 && (
                  <div style={{ background: '#363B44', borderRadius: 8, padding: 14, marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: '#848E9C', fontWeight: 600, textTransform: 'uppercase', marginBottom: 10 }}>Agents ({agentsList.length})</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                      {agentsList.map(a => {
                        const aLeads = data.leads.filter(l => l.assignedToAgent === a.id).length;
                        return (
                          <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#EAECEF', padding: '6px 8px', background: '#2A2E36', borderRadius: 4 }}>
                            <span>{a.name} <span style={{ color: '#848E9C' }}>· {getTeamName(a.teamId, data.teams)}</span></span>
                            <span style={{ color: a.isLoggedIn ? '#0ECB81' : '#848E9C' }}>{a.isLoggedIn ? 'Online' : 'Offline'} · {aLeads} leads</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {isOffice && manager && (
                    <button className="aax-super-admin-btn aax-super-admin-btn-small" onClick={() => { navigate('/admin/office-manager/' + manager.id); setInfoModal(null); }}>👁️ Open Manager Panel</button>
                  )}
                  {!isOffice && leader && (
                    <button className="aax-super-admin-btn aax-super-admin-btn-small" onClick={() => { navigate('/admin/team-leader/' + leader.id); setInfoModal(null); }}>👁️ Open Team Leader Panel</button>
                  )}
                  <button className="aax-super-admin-btn aax-super-admin-btn-small aax-super-admin-btn-secondary" onClick={() => setInfoModal(null)}>Close</button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Edit staff name / password modal */}
        {isEditModalOpen && (
          <div
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 2100, overflowY: 'auto', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '32px 16px' }}
            onClick={closeEditModal}
          >
            <div
              style={{ background: '#363B44', border: '1px solid #444A55', borderRadius: 12, width: '100%', maxWidth: 440, padding: 24 }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <h2 style={{ margin: 0, color: '#EAECEF', fontSize: 18 }}>{editModalTitle}</h2>
                <button
                  onClick={closeEditModal}
                  style={{ background: 'none', border: '1px solid #444A55', color: '#848E9C', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}
                >✕</button>
              </div>
              {editModalType === 'password' ? (
                <div className="aax-pw-field">
                  <div className="aax-pw-field-head">
                    <label className="aax-pw-field-label" htmlFor="aax-pw-edit-input">
                      Account password
                    </label>
                    <button
                      type="button"
                      className="aax-pw-generate"
                      onClick={generateStrongPassword}
                      title="Generate a strong password"
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="23 4 23 10 17 10" />
                        <polyline points="1 20 1 14 7 14" />
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                      </svg>
                      Generate
                    </button>
                  </div>
                  <div className="aax-pw-input-wrap">
                    <input
                      id="aax-pw-edit-input"
                      className="aax-pw-input"
                      autoFocus
                      type={editPasswordShown ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Enter a strong password"
                      value={editingValue}
                      onChange={e => setEditingValue(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveStaffEdit(); if (e.key === 'Escape') closeEditModal(); }}
                    />
                    <button
                      type="button"
                      className="aax-pw-toggle"
                      onClick={() => setEditPasswordShown(v => !v)}
                      title={editPasswordShown ? 'Hide password' : 'Show password'}
                      aria-label={editPasswordShown ? 'Hide password' : 'Show password'}
                    >
                      {editPasswordShown ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.77 19.77 0 0 1 4.22-5.22" />
                          <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a19.86 19.86 0 0 1-3.17 4.19" />
                          <path d="M14.12 14.12A3 3 0 1 1 9.88 9.88" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <div className="aax-pw-meta">
                    <div className="aax-pw-strength" data-level={passwordStrength(editingValue).level}>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <span
                          key={i}
                          className={'aax-pw-bar' + (i < passwordStrength(editingValue).level ? ' is-on' : '')}
                        />
                      ))}
                    </div>
                    <span className="aax-pw-hint">
                      {editingValue
                        ? `${passwordStrength(editingValue).label} · ${editingValue.length} chars`
                        : 'Use 12+ chars with letters, numbers, and a symbol'}
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, color: '#848E9C', marginBottom: 6 }}>
                    New Name
                  </label>
                  <input
                    className="aax-super-admin-input"
                    autoFocus
                    type="text"
                    autoComplete="off"
                    placeholder="Enter new name..."
                    value={editingValue}
                    onChange={e => setEditingValue(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveStaffEdit(); if (e.key === 'Escape') closeEditModal(); }}
                    style={{ width: '100%' }}
                  />
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  className="aax-super-admin-btn aax-super-admin-btn-small aax-super-admin-btn-secondary"
                  onClick={closeEditModal}
                >Cancel</button>
                <button
                  className="aax-super-admin-btn aax-super-admin-btn-small"
                  disabled={!editingValue.trim()}
                  onClick={saveStaffEdit}
                >✓ Save</button>
              </div>
            </div>
          </div>
        )}
      </DataContext.Provider>
    </NotificationContext.Provider>
  );
}

export default SuperAdminPanel;
