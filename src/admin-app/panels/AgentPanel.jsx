import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  ROLE, LEAD_STATUSES, normalizeStage,
  getOfficeName, getTeamName, getUserName, getCountryFlag, statusClass,
  formatLeadId, EditLeadModal, KycReviewModal,
} from '../shared';
import { SearchAutocomplete } from '../components/UserChrome.jsx';

// macOS-style funnel filter button + popover for column header filters.
function FilterPopover({ label, value, options, open, onToggle, onSelect, onClose, formatLabel }) {
  const popRef = useRef(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) { setSearch(''); return; }
    const handleClick = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) onClose();
    };
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  const display = (opt) => (formatLabel ? formatLabel(opt) : (opt ?? '—'));
  const filtered = options.filter((opt) =>
    String(display(opt)).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <button
        type="button"
        className="aax-column-filter-btn"
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        aria-label={`Filter ${label}`}
        title={`Filter ${label}`}
      />
      {open && (
        <div ref={popRef} className="aax-mac-popover" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            autoFocus
            className="aax-mac-popover-search"
            placeholder={`Filter ${label.toLowerCase()}…`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="aax-mac-popover-list">
            <div
              className={`aax-mac-popover-item ${value === '' ? 'aax-selected' : ''}`}
              onClick={() => onSelect('')}
            >
              <span className="aax-mac-popover-check">{value === '' ? '✓' : ''}</span>
              <span>All</span>
            </div>
            {filtered.length === 0 ? (
              <div className="aax-mac-popover-empty">No matches</div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={String(opt)}
                  className={`aax-mac-popover-item ${value === opt ? 'aax-selected' : ''}`}
                  onClick={() => onSelect(opt)}
                >
                  <span className="aax-mac-popover-check">{value === opt ? '✓' : ''}</span>
                  <span>{display(opt)}</span>
                </div>
              ))
            )}
          </div>
          {value !== '' && (
            <>
              <div className="aax-mac-popover-divider" />
              <div className="aax-mac-popover-footer">
                <button type="button" onClick={() => onSelect('')}>Clear filter</button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

// Inline SVG icons for the lead-profile action buttons.
const PA_ICONS = {
  deposit: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" /><path d="M7 10l5 5 5-5" /><path d="M5 21h14" />
    </svg>
  ),
  withdraw: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21V9" /><path d="M7 14l5-5 5 5" /><path d="M5 3h14" />
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12h4l3 8 4-16 3 8h4" />
    </svg>
  ),
  appointment: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18" /><path d="M8 3v4" /><path d="M16 3v4" />
    </svg>
  ),
  security: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
    </svg>
  ),
  support: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 1 1-3-6.2L21 4l-1 4-3.8 0" /><path d="M8 12h.01M12 12h.01M16 12h.01" />
    </svg>
  ),
  kyc: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="12" r="2.2" /><path d="M14 10h5" /><path d="M14 14h3" /><path d="M5.5 17c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5" />
    </svg>
  ),
  login: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="M10 17l5-5-5-5" /><path d="M15 12H3" />
    </svg>
  ),
};
const PaIcon = ({ name }) => <span className="aax-pa-icon">{PA_ICONS[name]}</span>;

function AgentPanel({ data, currentUser, setData, setUserLoginState, showNotification }) {
  const navigate = useNavigate();
  const location = useLocation();
  const myLeads = data.leads.filter((lead) => lead.assignedToAgent === currentUser.id);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [filterCountry, setFilterCountry] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFunnel, setFilterFunnel] = useState('');
  const [filterAffiliate, setFilterAffiliate] = useState('');
  const [filterLastComment, setFilterLastComment] = useState('');
  const [filterRegistered, setFilterRegistered] = useState('');
  const [activeFilterDropdown, setActiveFilterDropdown] = useState('');
  const [sortColumn, setSortColumn] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [activeTab, setActiveTab] = useState('leads');
  const returnTo = location.state?.returnTo || sessionStorage.getItem(`agentReturnTo:${currentUser.id}`);
  const returnLabel = location.state?.returnLabel || 'Back to Team Leader';

  useEffect(() => {
    if (location.state?.returnTo) {
      sessionStorage.setItem(`agentReturnTo:${currentUser.id}`, location.state.returnTo);
      sessionStorage.setItem(`agentReturnLabel:${currentUser.id}`, location.state.returnLabel || 'Back to Team Leader');
    }
  }, [location.state?.returnTo, location.state?.returnLabel, currentUser.id]);

  // Load filters from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('agentFilters');
    if (saved) {
      const filters = JSON.parse(saved);
      setFilterCountry(filters.country || '');
      setFilterStatus(filters.status || '');
      setFilterFunnel(filters.funnel || '');
      setFilterAffiliate(filters.affiliate || '');
      setFilterLastComment(filters.lastComment || '');
      setFilterRegistered(filters.registered || '');
      setSortColumn(filters.sortColumn || '');
      setSortDirection(filters.sortDirection || 'asc');
    }
  }, []);

  const handleFilterChange = (column, value) => {
    if (column === 'country') setFilterCountry(value);
    if (column === 'status') setFilterStatus(value);
    if (column === 'funnel') setFilterFunnel(value);
    if (column === 'affiliate') setFilterAffiliate(value);
    if (column === 'lastComment') setFilterLastComment(value);
    if (column === 'registered') setFilterRegistered(value);
    setActiveFilterDropdown('');
  };

  const handleClearAll = () => {
    setFilterCountry('');
    setFilterStatus('');
    setFilterFunnel('');
    setFilterAffiliate('');
    setFilterLastComment('');
    setFilterRegistered('');
    setSortColumn('');
    setSortDirection('asc');
    setSearch('');
    setPage(1);
  };

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const countries = Array.from(new Set(myLeads.map((lead) => lead.country || '').filter(Boolean))).sort();
  const statuses = Array.from(new Set(myLeads.map((lead) => normalizeStage(lead.stage || '')).filter(Boolean))).sort();
  const funnels = Array.from(new Set(myLeads.map((lead) => lead.funnel || '').filter(Boolean))).sort();
  const affiliates = Array.from(new Set(myLeads.map((lead) => lead.affiliate || '').filter(Boolean))).sort();
  const lastComments = Array.from(new Set(myLeads.map((lead) => lead.lastCommentDate || '').filter(Boolean))).sort();
  const registeredDates = Array.from(new Set(myLeads.map((lead) => lead.registeredDate || '').filter(Boolean))).sort();

  const filteredLeads = myLeads.filter((lead) => {
    const lower = search.toLowerCase();
    const stage = normalizeStage(lead.stage || '');

    if (filterCountry && lead.country !== filterCountry) return false;
    if (filterStatus && stage !== filterStatus) return false;
    if (filterFunnel && (lead.funnel || '') !== filterFunnel) return false;
    if (filterAffiliate && (lead.affiliate || '') !== filterAffiliate) return false;
    if (filterLastComment && (lead.lastCommentDate || '') !== filterLastComment) return false;
    if (filterRegistered && (lead.registeredDate || '') !== filterRegistered) return false;

    return (
      lead.id.toLowerCase().includes(lower) ||
      lead.firstName.toLowerCase().includes(lower) ||
      lead.lastName.toLowerCase().includes(lower) ||
      lead.phone.toLowerCase().includes(lower) ||
      lead.email.toLowerCase().includes(lower) ||
      lead.country.toLowerCase().includes(lower) ||
      (lead.funnel || '').toLowerCase().includes(lower) ||
      (lead.affiliate || '').toLowerCase().includes(lower) ||
      stage.toLowerCase().includes(lower)
    );
  });

  const sortedLeads = [...filteredLeads].sort((a, b) => {
    if (!sortColumn) return 0;
    let aVal, bVal;
    switch (sortColumn) {
      case 'firstName': aVal = a.firstName; bVal = b.firstName; break;
      case 'lastName': aVal = a.lastName; bVal = b.lastName; break;
      case 'country': aVal = a.country; bVal = b.country; break;
      case 'status': aVal = normalizeStage(a.stage); bVal = normalizeStage(b.stage); break;
      case 'funnel': aVal = a.funnel || ''; bVal = b.funnel || ''; break;
      case 'affiliate': aVal = a.affiliate || ''; bVal = b.affiliate || ''; break;
      case 'lastComment': aVal = a.lastCommentDate || ''; bVal = b.lastCommentDate || ''; break;
      case 'registered': aVal = a.registeredDate || ''; bVal = b.registeredDate || ''; break;
      default: return 0;
    }
    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const pendingAppointments = myLeads
    .flatMap((lead) => (lead.appointments || []).map((appt) => ({
      ...appt,
      leadName: `${lead.firstName} ${lead.lastName}`,
      leadId: lead.id,
    })))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const totalPages = Math.max(1, Math.ceil(sortedLeads.length / pageSize));
  useEffect(() => {
    setPage(1);
  }, [search, pageSize, myLeads.length]);

  const pagedLeads = sortedLeads.slice((page - 1) * pageSize, page * pageSize);

  if (!currentUser) {
    return (
      <div className="aax-card">
        <h2>Agent Portfolio</h2>
        <p>No agent data found. Please select or login as an Agent.</p>
      </div>
    );
  }

  return (
    <div className="aax-card aax-agent-portfolio">
      <div className="aax-agent-hero">
        <div>
          <h2>Agent Portfolio</h2>
          <p>{currentUser.name} - {getTeamName(currentUser.teamId, data.teams)} / {getOfficeName(currentUser.officeId, data.offices)}</p>
        </div>
        <div className="aax-agent-hero-actions">
          {returnTo && (
            <button className="aax-small-btn" onClick={() => navigate(returnTo)}>
              ← {sessionStorage.getItem(`agentReturnLabel:${currentUser.id}`) || returnLabel}
            </button>
          )}
          <div className="aax-agent-status-chip">{currentUser.isLoggedIn ? 'Online' : 'Offline'}</div>
        </div>
      </div>

      <div className="aax-agent-tab-row" style={{ marginBottom: 14 }}>
        {['leads', 'notifications', 'deposits'].map((tab) => (
          <button
            key={tab}
            className={`aax-small-btn ${activeTab === tab ? 'aax-active-tab' : ''}`}
            onClick={() => setActiveTab(tab)}
            aria-label={`Switch to ${tab}`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {pendingAppointments.length > 0 && (
        <div className="aax-card" style={{ background: '#363B44', marginBottom: 12 }}>
          <h3>Pending Appointments</h3>
          <ul className="aax-pending-appointments-list">
            {pendingAppointments.slice(0, 8).map((appt) => (
              <li key={`${appt.id}-${appt.leadId}`}>
                <strong>{appt.date} {appt.time}</strong> - {appt.title || 'Untitled'} for {appt.leadName}
              </li>
            ))}
          </ul>
          {pendingAppointments.length > 8 && <small>{pendingAppointments.length} upcoming appointments total</small>}
        </div>
      )}

      {activeTab === 'leads' && (
        <>
          <div className="agent-tools-row" style={{ marginBottom: 12 }}>
            <SearchAutocomplete
              className="aax-input"
              placeholder="Search leads..."
              value={search}
              onChange={(v) => setSearch(v)}
              style={{ flex: 1, minWidth: 200 }}
              buildSuggestions={(q) => {
                const ql = q.toLowerCase();
                return myLeads
                  .filter(l => {
                    const full = `${l.firstName || ''} ${l.lastName || ''}`.toLowerCase();
                    return (
                      full.includes(ql) ||
                      String(l.id || '').toLowerCase().includes(ql) ||
                      (l.email || '').toLowerCase().includes(ql) ||
                      (l.phone || '').toLowerCase().includes(ql) ||
                      (l.country || '').toLowerCase().includes(ql) ||
                      (l.funnel || '').toLowerCase().includes(ql) ||
                      (l.affiliate || '').toLowerCase().includes(ql) ||
                      (l.stage || '').toLowerCase().includes(ql)
                    );
                  })
                  .slice(0, 8)
                  .map(l => ({
                    key: l.id,
                    value: `${l.firstName || ''} ${l.lastName || ''}`.trim() || l.email || l.phone || String(l.id || ''),
                    label: `${l.firstName || ''} ${l.lastName || ''}`.trim() || '(no name)',
                    meta: [l.country, l.stage].filter(Boolean).join(' · '),
                  }));
              }}
            />
            <label>
              Page size:
              <select className="small-select" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
                {[25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <button className="aax-small-btn" onClick={handleClearAll}>Clear All Filters</button>
          </div>

          <div className="aax-lead-table-wrapper">
            <table className="aax-table aax-lead-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th onClick={() => handleSort('firstName')} className="aax-sortable">
                    First {sortColumn === 'firstName' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                  </th>
                  <th onClick={() => handleSort('lastName')} className="aax-sortable">
                    Last {sortColumn === 'lastName' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                  </th>
                  <th>Online</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th className={`aax-filter-column ${filterCountry ? 'aax-filtered' : ''}`}>
                    Country
                    <FilterPopover
                      label="Country"
                      value={filterCountry}
                      options={countries}
                      open={activeFilterDropdown === 'country'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'country' ? '' : 'country')}
                      onSelect={(v) => handleFilterChange('country', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                  <th className={`aax-filter-column ${filterStatus ? 'aax-filtered' : ''}`}>
                    Status
                    <FilterPopover
                      label="Status"
                      value={filterStatus}
                      options={statuses}
                      open={activeFilterDropdown === 'status'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'status' ? '' : 'status')}
                      onSelect={(v) => handleFilterChange('status', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                  <th className={`aax-filter-column ${filterFunnel ? 'aax-filtered' : ''}`}>
                    Funnel
                    <FilterPopover
                      label="Funnel"
                      value={filterFunnel}
                      options={funnels}
                      open={activeFilterDropdown === 'funnel'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'funnel' ? '' : 'funnel')}
                      onSelect={(v) => handleFilterChange('funnel', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                  <th className={`aax-filter-column ${filterAffiliate ? 'aax-filtered' : ''}`}>
                    Affiliate
                    <FilterPopover
                      label="Affiliate"
                      value={filterAffiliate}
                      options={affiliates}
                      open={activeFilterDropdown === 'affiliate'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'affiliate' ? '' : 'affiliate')}
                      onSelect={(v) => handleFilterChange('affiliate', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                  <th className={`aax-filter-column ${filterLastComment ? 'aax-filtered' : ''}`}>
                    Last Comment
                    <FilterPopover
                      label="Last comment"
                      value={filterLastComment}
                      options={lastComments}
                      open={activeFilterDropdown === 'lastComment'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'lastComment' ? '' : 'lastComment')}
                      onSelect={(v) => handleFilterChange('lastComment', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                  <th className={`aax-filter-column ${filterRegistered ? 'aax-filtered' : ''}`}>
                    Registered
                    <FilterPopover
                      label="Registered"
                      value={filterRegistered}
                      options={registeredDates}
                      open={activeFilterDropdown === 'registered'}
                      onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'registered' ? '' : 'registered')}
                      onSelect={(v) => handleFilterChange('registered', v)}
                      onClose={() => setActiveFilterDropdown('')}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedLeads.map((lead) => (
                  <tr key={lead.id} onClick={() => navigate(`/admin/agent/${currentUser.id}/lead/${lead.id}`, { state: { returnTo, returnLabel: sessionStorage.getItem(`agentReturnLabel:${currentUser.id}`) || returnLabel } })}>
                    <td>{formatLeadId(lead.id)}</td>
                    <td>{lead.firstName}</td>
                    <td>{lead.lastName}</td>
                    <td>
                      <span className={`aax-online-dot ${lead.isOnline ? 'aax-online' : 'aax-offline'}`} title={lead.isOnline ? 'Online' : 'Offline'}></span>
                    </td>
                    <td>{lead.phone}</td>
                    <td>{lead.email}</td>
                    <td>{getCountryFlag(lead.countryCode, lead.country)}</td>
                    <td><span className={`aax-status-chip ${statusClass(normalizeStage(lead.stage))}`}>{normalizeStage(lead.stage)}</span></td>
                    <td>{lead.funnel || '-'}</td>
                    <td>{lead.affiliate || '-'}</td>
                    <td>{lead.lastCommentDate || '-'}</td>
                    <td>{lead.registeredDate || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredLeads.length === 0 && <div className="aax-empty-state">No assigned leads</div>}
          </div>

          <div className="aax-table-controls" style={{ marginTop: 12 }}>
            <span>Showing {pagedLeads.length} of {sortedLeads.length} leads</span>
            <button className="aax-small-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}/{totalPages}</span>
            <button className="aax-small-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}

      {activeTab === 'notifications' && (
        <div className="aax-card">
          <h3>Notifications</h3>
          <ul>
            {myLeads.length > 0 ? myLeads.map((lead) => (
              <li key={lead.id}>{`Lead ${lead.name} status is ${normalizeStage(lead.stage)}, last comment ${lead.lastCommentDate}`}</li>
            )) : <li>No notifications yet.</li>}
          </ul>
        </div>
      )}

      {activeTab === 'deposits' && (() => {
        const depositLeads = myLeads.filter((lead) => lead.depositRecord && ['Deposit', 'Failed Deposit'].includes(lead.depositRecord.status));
        return (
          <div className="aax-card">
            <h3>Deposits</h3>
            {depositLeads.length === 0 ? (
              <p>There are no deposit records yet. This panel is reserved for CRM deposit tracking.</p>
            ) : (
              <div className="deposit-list">
                <table className="aax-table">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Status</th>
                      <th>Amount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depositLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>{lead.firstName} {lead.lastName}</td>
                        <td>{lead.depositRecord.status}</td>
                        <td>{Number(lead.depositRecord.amount).toFixed(2)}</td>
                        <td>{lead.depositRecord.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

    </div>
  );
}

function AgentLeadDetail({ data, updateLead, showNotification }) {
  const { userId, leadId } = useParams();
  const currentUser = data.users.find(u => u.id === userId);
  const navigate = useNavigate();
  const location = useLocation();
  const agentLeads = data.leads.filter((l) => l.assignedToAgent === userId);
  // Look up the lead from the full lead set so Super Admin / impersonation
  // flows can open any lead's profile, even one not assigned to this agent.
  const lead = data.leads.find((l) => l.id === leadId);
  const [status, setStatus] = useState(normalizeStage(lead?.stage || 'New'));
  const [comment, setComment] = useState(lead?.comment || '');
  const [passwordInput, setPasswordInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const chatKey = 'support_chat_lead-agent-1';
  const [clientChat, setClientChat] = useState(() => {
    const saved = localStorage.getItem(chatKey);
    const msgs = saved ? JSON.parse(saved) : (lead?.chatMessages || []);
    return msgs.map(msg => ({
      ...msg,
      name: msg.name || (msg.sender === 'agent' ? currentUser.name : `${lead.firstName} ${lead.lastName}`)
    }));
  });
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [appointmentTitle, setAppointmentTitle] = useState('');
  const [appointmentNotes, setAppointmentNotes] = useState('');
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositStatus, setDepositStatus] = useState('');
  const [prevStatus, setPrevStatus] = useState('');
  const [showClientPassword, setShowClientPassword] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showEditLeadModal, setShowEditLeadModal] = useState(false);
  const [showKycReviewModal, setShowKycReviewModal] = useState(false);
  const chatEndRef = useRef(null);
  const agentReturnTo = location.state?.returnTo || sessionStorage.getItem(`agentReturnTo:${userId}`);
  const agentReturnLabel = location.state?.returnLabel || sessionStorage.getItem(`agentReturnLabel:${userId}`) || 'Back to Team Leader';

  useEffect(() => {
    if (location.state?.returnTo) {
      sessionStorage.setItem(`agentReturnTo:${userId}`, location.state.returnTo);
      sessionStorage.setItem(`agentReturnLabel:${userId}`, location.state.returnLabel || 'Back to Team Leader');
    }
  }, [location.state?.returnTo, location.state?.returnLabel, userId]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [clientChat, showChatModal]);

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === chatKey && e.newValue) {
        try {
          const newMessages = JSON.parse(e.newValue).map(msg => ({
            ...msg,
            name: msg.name || (msg.sender === 'agent' ? currentUser.name : `${lead.firstName} ${lead.lastName}`)
          }));
          setClientChat(newMessages);
        } catch (err) {
          console.error('Failed to parse storage chat:', err);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [chatKey, currentUser.name, lead.firstName, lead.lastName]);

  const handleSetLeadPassword = () => {
    if (!lead || !passwordInput.trim()) return;
    updateLead(lead.id, { clientPassword: passwordInput.trim() });
    setPasswordInput('');
    showNotification(`Lead password updated for ${lead.firstName} ${lead.lastName}`);
  };

  useEffect(() => {
    if (lead) {
      setStatus(normalizeStage(lead.stage || 'New'));
      setComment(lead.comment || '');
    }
  }, [lead?.id, lead?.stage, lead?.comment]);

  const handleSendClientMessage = () => {
    if (!lead || !chatInput.trim()) return;
    const message = { id: `${Date.now()}`, sender: 'agent', text: chatInput.trim(), timestamp: new Date().toISOString(), name: currentUser.name };
    const nextChat = [...clientChat, message];
    setClientChat(nextChat);
    localStorage.setItem(chatKey, JSON.stringify(nextChat));
    updateLead(lead.id, { chatMessages: nextChat });
    setChatInput('');
  };

  if (!lead) {
    return (
      <div className="aax-card">
        <h2>Lead Not Found</h2>
        <p>This lead either does not exist or is not assigned to this agent.</p>
        <button className="aax-small-btn" onClick={() => navigate(`/admin/agent/${userId}`, { state: { returnTo: agentReturnTo, returnLabel: agentReturnLabel } })}>Back to leads</button>
      </div>
    );
  }

  const currentIndex = agentLeads.findIndex((l) => l.id === lead.id);
  const prevLead = agentLeads[currentIndex - 1] || null;
  const nextLead = agentLeads[currentIndex + 1] || null;

  const handleStatusChange = (newStatus) => {
    if (newStatus === status) return;
    setPrevStatus(status);
    setStatus(newStatus);
    if (newStatus === 'Deposit' || newStatus === 'Failed Deposit') {
      setDepositStatus(newStatus);
      setDepositAmount('');
      setShowDepositModal(true);
    }
  };

  const handleConfirmDeposit = () => {
    const amount = Number(depositAmount);
    if (!lead || isNaN(amount) || amount <= 0) {
      showNotification('Please enter a valid deposit amount.');
      return;
    }

    const depositEntry = {
      status: depositStatus,
      amount,
      date: new Date().toISOString().slice(0, 10),
    };

    updateLead(lead.id, {
      stage: depositStatus,
      depositRecord: depositEntry,
      lastCommentDate: new Date().toISOString().slice(0, 10),
    });

    setShowDepositModal(false);
    setDepositAmount('');
    setPrevStatus('');

    showNotification(`Deposit ${depositStatus === 'Deposit' ? 'confirmed' : 'marked as failed'}: ${amount}`);
  };

  const actorName = currentUser?.name || 'Unknown';
  const isSuperAdmin = currentUser?.role === ROLE.SUPER_ADMIN;

  const handleAddComment = () => {
    if (!comment.trim()) return;
    const newEntry = { text: comment.trim(), by: actorName, date: new Date().toISOString().slice(0, 10) };
    const nextHistory = [...(lead.commentHistory || []), newEntry].slice(-100);
    updateLead(lead.id, { commentHistory: nextHistory, lastCommentDate: new Date().toISOString().slice(0, 10), _actorName: actorName, _actorId: currentUser?.id });
    showNotification('Comment posted successfully.');
    setComment('');
  };

  const handleDeleteComment = (idx) => {
    if (!isSuperAdmin) return;
    if (!window.confirm('Delete this comment?')) return;
    const next = [...(lead.commentHistory || [])];
    // commentHistory rendered reversed; convert displayed idx to source idx
    const sourceIdx = next.length - 1 - idx;
    next.splice(sourceIdx, 1);
    updateLead(lead.id, { commentHistory: next, _actorName: actorName, _actorId: currentUser?.id });
    showNotification('Comment removed.');
  };

  const handleDeleteStatusEntry = (idx) => {
    if (!isSuperAdmin) return;
    if (!window.confirm('Delete this status-change entry?')) return;
    const src = (lead.statusHistory || []).slice();
    const sourceIdx = src.length - 1 - idx;
    src.splice(sourceIdx, 1);
    updateLead(lead.id, { statusHistory: src, _actorName: actorName, _actorId: currentUser?.id });
    showNotification('Status entry removed.');
  };

  const handleAddAppointment = () => {
    if (!appointmentDate || !appointmentTime || !appointmentTitle.trim()) {
      showNotification('Date, time, and title are required to create appointment.');
      return;
    }
    const newAppointment = {
      id: `${Date.now()}`,
      date: appointmentDate,
      time: appointmentTime,
      title: appointmentTitle.trim(),
      notes: appointmentNotes.trim() || 'No additional notes',
      createdBy: `Agent ${userId === 'agent1' ? '1' : userId === 'agent2' ? '2' : '1'}`,
    };
    const nextAppointments = [...(lead.appointments || []), newAppointment].slice(-50);
    updateLead(lead.id, { appointments: nextAppointments });
    showNotification('Appointment scheduled successfully.');
    setAppointmentDate('');
    setAppointmentTime('');
    setAppointmentTitle('');
    setAppointmentNotes('');
    setShowAppointmentModal(false);
  };

  const commentHistory = (lead.commentHistory || []).filter(
    (c) => c && c.text && !/^assigned to\b/i.test(String(c.text).trim())
  );
  const statusHistory = lead.statusHistory || [];
  const assignedByDisplay = (lead.assignedBy || '').split('→').pop().trim() || '-';
  const stageColorMap = { Deposit: '#45d2a0', 'In Line': '#0A84FF', New: '#67ce8f', 'No Answer': '#f59e0b', 'Failed Deposit': '#ff6464', 'Not Interested': '#f7a0a8' };
  const stageColor = (s) => stageColorMap[s] || '#848E9C';

  return (
    <div className="aax-card aax-agent-profile-full">
      <div className="aax-panel-header">
        <div className="aax-nav-left">
          <button className="aax-small-btn" onClick={() => navigate(`/admin/agent/${userId}`, { state: { returnTo: agentReturnTo, returnLabel: agentReturnLabel } })}>← Back to leads</button>
          {agentReturnTo && (
            <button className="aax-small-btn" onClick={() => navigate(agentReturnTo)}>
              ← {agentReturnLabel}
            </button>
          )}
        </div>
        <div className="aax-nav-right">
          <button className="aax-small-btn" onClick={() => prevLead && navigate(`/admin/agent/${userId}/lead/${prevLead.id}`, { state: { returnTo: agentReturnTo, returnLabel: agentReturnLabel } })} disabled={!prevLead}>◀ Prev</button>
          <button className="aax-small-btn" onClick={() => nextLead && navigate(`/admin/agent/${userId}/lead/${nextLead.id}`, { state: { returnTo: agentReturnTo, returnLabel: agentReturnLabel } })} disabled={!nextLead}>Next ▶</button>
        </div>
      </div>
      <div className="aax-section-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: lead.isOnline ? '#0ECB81' : '#848E9C', display: 'inline-block' }} />
            <span style={{ color: lead.isOnline ? '#0ECB81' : '#848E9C', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {lead.isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <h2 style={{ margin: 0 }}>Lead Profile: {lead.firstName} {lead.lastName}</h2>
        </div>
        <div style={{ flex: '0 0 auto', marginLeft: 'auto' }}>
          <button
            className="aax-small-btn aax-action-btn aax-login-btn"
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => {
              if (!lead || !lead.id) return;
              try { sessionStorage.setItem('chainiq_impersonate_lead', JSON.stringify(lead)); } catch (_) {}
              window.location.href = `${window.location.origin}/login?impersonateLeadId=${encodeURIComponent(lead.id)}`;
            }}
          >
            Enter Lead Account
          </button>
        </div>
        <div className="aax-profile-action-buttons">
          <button type="button" className="aax-action-btn aax-deposit-btn" onClick={() => setShowDepositModal(true)} title="View deposit history"><PaIcon name="deposit" />Deposits</button>
          <button type="button" className="aax-action-btn aax-withdraw-btn" onClick={() => setShowWithdrawModal(true)} title="View withdrawal history"><PaIcon name="withdraw" />Withdrawals</button>
          <button type="button" className="aax-action-btn aax-activity-btn" onClick={() => setShowActivityModal(true)} title="View client activity"><PaIcon name="activity" />Activity</button>
          <button type="button" className="aax-action-btn aax-appointment-btn" onClick={() => setShowAppointmentModal(true)} title="Schedule appointment"><PaIcon name="appointment" />Appointments</button>
          <button type="button" className="aax-action-btn aax-security-btn" onClick={() => setShowSecurityModal(true)} title="Lead security settings"><PaIcon name="security" />Lead Security</button>
          <button type="button" className="aax-action-btn aax-support-btn" onClick={() => setShowChatModal(true)} title="Open support chat"><PaIcon name="support" />Lead Support</button>
          <button type="button" className="aax-action-btn aax-kyc-btn" onClick={() => setShowKycReviewModal(true)} title="Review submitted KYC documents"><PaIcon name="kyc" />KYC Review</button>
        </div>
      </div>

      <div className="aax-detail-grid aax-detail-grid-three">
        <div className="aax-detail-column">
          <div className="aax-detail-row"><span className="aax-label">ID</span><span className="aax-value">{formatLeadId(lead.id)}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Name</span><span className="aax-value">{lead.firstName} {lead.lastName}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Phone</span><span className="aax-value">{lead.phone} <button type="button" className="aax-copy-icon" onClick={() => { navigator.clipboard.writeText(lead.phone); showNotification('Phone copied to clipboard'); }} aria-label="Copy phone"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM19 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H19C20.1 23 21 22.1 21 21V7C21 5.9 20.1 5 19 5ZM19 21H8V7H19V21Z"/></svg></button></span></div>
          <div className="aax-detail-row"><span className="aax-label">Email</span><span className="aax-value">{lead.email} <button type="button" className="aax-copy-icon" onClick={() => { navigator.clipboard.writeText(lead.email); showNotification('Email copied to clipboard'); }} aria-label="Copy email"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM19 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H19C20.1 23 21 22.1 21 21V7C21 5.9 20.1 5 19 5ZM19 21H8V7H19V21Z"/></svg></button></span></div>
          <div className="aax-detail-row"><span className="aax-label">Country</span><span className="aax-value aax-country-value">{getCountryFlag(lead.countryCode, lead.country)}<span className="aax-country-name">{lead.country || '—'}</span></span></div>
        </div>
        <div className="aax-detail-column">
          <div className="aax-detail-row"><span className="aax-label">Office</span><span className="aax-value">{getOfficeName(lead.assignedToOffice, data.offices)}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Team</span><span className="aax-value">{getTeamName(lead.assignedToTeam, data.teams)}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Assigned To</span><span className="aax-value">{getUserName(lead.assignedToAgent, data.users)}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Assigned By</span><span className="aax-value" style={{ color: '#F0B90B', fontWeight: 600 }}>{assignedByDisplay}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Funnel</span><span className="aax-value">{lead.funnel || '-'}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Affiliate</span><span className="aax-value">{lead.affiliate || '-'}</span></div>
        </div>
        <div className="aax-detail-column">
          <div className="aax-detail-row"><span className="aax-label">Status</span><span className={`aax-status-chip ${statusClass(status)}`}>{status}</span></div>
          <div className="aax-field-group aax-status-dropdown-right">
            <label>Select Status</label>
            <select value={status} onChange={(e) => handleStatusChange(e.target.value)}>
              {LEAD_STATUSES.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <button
              type="button"
              className="aax-post-comment-btn"
              style={{ marginTop: 8, alignSelf: 'flex-start' }}
              onClick={() => {
                if (status === lead.stage) {
                  showNotification('Status unchanged.');
                  return;
                }
                updateLead(lead.id, { stage: status, _actorName: actorName, _actorId: currentUser?.id });
                showNotification('Status saved to workflow.');
              }}
            >Save Status</button>
          </div>
          <div className="aax-detail-row"><span className="aax-label">Last Comment</span><span className="aax-value">{lead.lastCommentDate || '-'}</span></div>
          <div className="aax-detail-row"><span className="aax-label">Registered</span><span className="aax-value">{lead.registeredDate || '-'}</span></div>
        </div>
      </div>

      <div className="aax-profile-grid">
        <div className="aax-profile-column aax-comment-column">
          <div className="aax-comment-card">
            <h3>Comment</h3>
            <div className="aax-comment-input-area">
              <textarea rows={10} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a note about this lead..." />
              <div className="aax-comment-input-actions">
                <button className="aax-post-comment-btn" onClick={handleAddComment} disabled={!comment.trim()}>Save</button>
              </div>
            </div>
          </div>

          <div className="aax-comment-history-card">
            <h3>Comment History</h3>
            {commentHistory.length === 0 ? (
              <p>No comments yet. Please add client interaction notes.</p>
            ) : (
              <div className="aax-comment-history-container">
                <ul className="aax-comment-history-list">
                  {[...commentHistory].reverse().map((entry, idx) => (
                    <li key={entry.date + '-' + idx} className="aax-comment-history-item">
                      <div className="aax-comment-meta">
                        <span className="aax-comment-author">{entry.by || 'Unknown'}</span>
                        <span className="aax-comment-date">
                          {entry.date}
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment((lead.commentHistory || []).indexOf(entry))}
                              style={{ marginLeft: 8, background: 'transparent', border: '1px solid #ff646440', color: '#ff6464', fontSize: 10, padding: '2px 6px', borderRadius: 4, cursor: 'pointer' }}
                              title="Delete comment (super admin)"
                            >✕</button>
                          )}
                        </span>
                      </div>
                      <div className="aax-comment-text">{entry.text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="aax-status-workflow-column">
          <div className="aax-status-workflow-card">
            <h3>Status Workflow</h3>
            <div className="aax-status-timeline">
              {statusHistory.length === 0 ? (
                <div className="aax-status-timeline-empty">No status changes recorded yet. Update the status to start tracking the workflow.</div>
              ) : (
                statusHistory.map((entry, idx) => (
                  <div key={idx} className="aax-status-timeline-row">
                    <div className="aax-status-timeline-arrow">
                      <span className="aax-status-pill" style={{ color: stageColor(entry.from), border: `1px solid ${stageColor(entry.from)}`, padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: 'transparent' }}>{entry.from}</span>
                      <span className="aax-status-pill-arrow">→</span>
                      <span className="aax-status-pill" style={{ color: stageColor(entry.to), border: `1px solid ${stageColor(entry.to)}`, padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: 'transparent' }}>{entry.to}</span>
                    </div>
                    <div className="aax-status-timeline-meta">
                      <span>By <span className="aax-by">{entry.byName || 'Unknown'}</span></span>
                      <span>{entry.at ? new Date(entry.at).toLocaleString() : ''}</span>
                    </div>
                    {isSuperAdmin && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="button" className="aax-delete-entry-btn" onClick={() => handleDeleteStatusEntry(idx)}>✕ Delete entry</button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {showAppointmentModal && (
        <div className="aax-modal-overlay" onClick={() => setShowAppointmentModal(false)}>
          <div className="aax-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="aax-modal-header">
              <h3>Schedule Appointment for {lead.firstName} {lead.lastName}</h3>
              <button className="aax-small-btn" onClick={() => setShowAppointmentModal(false)}>Close</button>
            </div>
            <div className="aax-field-group">
              <label>Title</label>
              <input className="aax-input" type="text" value={appointmentTitle} placeholder="e.g., Proposal meeting" onChange={(e) => setAppointmentTitle(e.target.value)} />
            </div>
            <div className="aax-field-group">
              <label>Date</label>
              <input className="aax-input" type="date" value={appointmentDate} onChange={(e) => setAppointmentDate(e.target.value)} />
            </div>
            <div className="aax-field-group">
              <label>Time</label>
              <input className="aax-input" type="time" value={appointmentTime} onChange={(e) => setAppointmentTime(e.target.value)} />
            </div>
            <div className="aax-field-group">
              <label>Notes</label>
              <textarea className="aax-input" rows={4} value={appointmentNotes} placeholder="Optional notes" onChange={(e) => setAppointmentNotes(e.target.value)} />
            </div>
            <div className="aax-comment-input-actions" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="aax-post-comment-btn" onClick={handleAddAppointment} disabled={!appointmentDate || !appointmentTime || !appointmentTitle.trim()}>Save Appointment</button>
            </div>
          </div>
        </div>
      )}

      {showSecurityModal && (
        <div className="aax-modal-overlay" onClick={() => setShowSecurityModal(false)}>
          <div className="aax-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="aax-modal-header">
              <h3>Lead Security — {lead.firstName} {lead.lastName}</h3>
              <button className="aax-small-btn" onClick={() => setShowSecurityModal(false)}>Close</button>
            </div>
            <div className="aax-field-group" style={{ marginBottom: 12 }}>
              <label>Current Password</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  className="aax-input"
                  type={showClientPassword ? 'text' : 'password'}
                  value={lead.clientPassword || ''}
                  readOnly
                  placeholder="Not set"
                  style={{ flex: 1 }}
                />
                <button
                  className="aax-small-btn"
                  type="button"
                  onClick={() => setShowClientPassword((prev) => !prev)}
                >
                  {showClientPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className="aax-field-group" style={{ marginBottom: 12 }}>
              <label>New Password</label>
              <input className="aax-input" type="password" value={passwordInput} placeholder="Enter new password" onChange={(e) => setPasswordInput(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="aax-row" style={{ gap: 8, marginBottom: 12 }}>
              <button className="aax-small-btn" onClick={handleSetLeadPassword} disabled={!passwordInput.trim()}>Save Password</button>
            </div>
          </div>
        </div>
      )}

      {showChatModal && (
        <div className="aax-modal-overlay" onClick={() => setShowChatModal(false)}>
          <div className="aax-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="aax-modal-header">
              <h3>Support Chat with {lead.firstName}</h3>
              <button className="aax-small-btn" onClick={() => setShowChatModal(false)}>Close</button>
            </div>
            <div className="aax-chat-window">
              <div className="aax-chat-header">
                <span>{lead.firstName} {lead.lastName}</span>
                <span className={`aax-online-dot ${lead.isOnline ? 'aax-online' : 'aax-offline'}`} />
              </div>
              <div className="aax-chat-box">
                {clientChat.length === 0 && <div className="aax-chat-empty">No messages yet. Start the chat below.</div>}
                {clientChat.map((msg) => (
                  <div key={msg.id} className={`aax-chat-message ${msg.sender === 'agent' ? 'aax-chat-agent' : 'aax-chat-client'}`}>
                    <div className="aax-chat-bubble">
                      <div className="chat-sender">{msg.name || (msg.sender === 'agent' ? currentUser.name : `${lead.firstName} ${lead.lastName}`)}</div>
                      <span>{msg.text}</span>
                      <small>{msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : msg.date}</small>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div className="aax-chat-input-row">
                <input type="text" className="aax-input" placeholder="Type a message" value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                <button className="aax-small-btn" onClick={handleSendClientMessage} disabled={!chatInput.trim()}>Send</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDepositModal && (
        <div className="aax-modal-overlay" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>
          <div className="aax-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="aax-modal-header">
              <h3>{depositStatus === 'Failed Deposit' ? 'Failed Deposit Amount' : 'Deposit Amount'} for {lead.firstName} {lead.lastName}</h3>
              <button className="aax-small-btn" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>Close</button>
            </div>
            <div className="aax-field-group">
              <label>Amount</label>
              <input
                className="aax-input"
                type="number"
                min="0"
                step="0.01"
                value={depositAmount}
                placeholder="e.g. 1200.00"
                onChange={(e) => setDepositAmount(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
              <button className="aax-small-btn" onClick={() => { setShowDepositModal(false); setStatus(prevStatus || status); }}>Cancel</button>
              <button className="aax-small-btn" onClick={handleConfirmDeposit} disabled={!depositAmount || Number(depositAmount) <= 0}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit History Modal */}
      {showDepositModal && !depositStatus && (
        <div className="aax-modal-overlay" onClick={() => setShowDepositModal(false)}>
          <div className="aax-modal-content aax-large-modal">
            <div className="aax-modal-header">
              <h3>💰 Deposit History - {lead.firstName} {lead.lastName}</h3>
              <button className="aax-close-btn" onClick={() => setShowDepositModal(false)}>×</button>
            </div>
            <div className="aax-modal-body">
              <div className="aax-history-container">
                <div className="aax-history-header">
                  <div className="aax-history-stats">
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">{lead.depositRecord ? 1 : 0}</div>
                      <div className="aax-history-stat-label">Total Deposits</div>
                    </div>
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">${lead.depositRecord ? Number(lead.depositRecord.amount).toFixed(0) : '0'}</div>
                      <div className="aax-history-stat-label">Total Amount</div>
                    </div>
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">{lead.depositRecord ? '100%' : '0%'}</div>
                      <div className="aax-history-stat-label">Success Rate</div>
                    </div>
                  </div>
                  <div className="aax-export-section">
                    <button className="aax-export-btn" onClick={() => {
                      const data = lead.depositRecord ? [lead.depositRecord] : [];
                      const csv = 'Date,Amount,Status\n' + data.map(d => `${d.date},${d.amount},${d.status}`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `deposit-history-${lead.firstName}-${lead.lastName}.csv`;
                      a.click();
                      showNotification('Deposit history exported successfully');
                    }}>
                      📊 Export CSV
                    </button>
                  </div>
                </div>

                {lead.depositRecord ? (
                  <div className="aax-history-item">
                    <div className="aax-history-item-header">
                      <div>
                        <div className="aax-history-amount aax-positive">+${Number(lead.depositRecord.amount).toFixed(2)}</div>
                        <div className="aax-history-date">Deposited on {new Date(lead.depositRecord.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</div>
                        <div className="aax-history-status">{lead.depositRecord.status}</div>
                      </div>
                    </div>
                    <div className="aax-history-details">
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Transaction ID</div>
                        <div className="aax-history-detail-value">DEP-{lead.id.split('-')[1]}-{Date.now().toString().slice(-6)}</div>
                      </div>
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Payment Method</div>
                        <div className="aax-history-detail-value">Bank Transfer</div>
                      </div>
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Processing Time</div>
                        <div className="aax-history-detail-value">2-3 business days</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="aax-empty-state">
                    <div className="aax-empty-state-icon">💰</div>
                    <div className="aax-empty-state-title">No Deposit History</div>
                    <div className="aax-empty-state-description">This client hasn't made any deposits yet. Deposits will appear here once completed.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Withdrawal History Modal */}
      {showWithdrawModal && (
        <div className="aax-modal-overlay" onClick={() => setShowWithdrawModal(false)}>
          <div className="aax-modal-content aax-large-modal">
            <div className="aax-modal-header">
              <h3>💸 Withdrawal History - {lead.firstName} {lead.lastName}</h3>
              <button className="aax-close-btn" onClick={() => setShowWithdrawModal(false)}>×</button>
            </div>
            <div className="aax-modal-body">
              <div className="aax-history-container">
                <div className="aax-history-header">
                  <div className="aax-history-stats">
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">{lead.withdrawalRecord ? 1 : 0}</div>
                      <div className="aax-history-stat-label">Total Withdrawals</div>
                    </div>
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">${lead.withdrawalRecord ? Number(lead.withdrawalRecord.amount).toFixed(0) : '0'}</div>
                      <div className="aax-history-stat-label">Total Amount</div>
                    </div>
                    <div className="aax-history-stat-card">
                      <div className="aax-history-stat-value">{lead.withdrawalRecord ? '1.2 days' : 'N/A'}</div>
                      <div className="aax-history-stat-label">Avg Processing</div>
                    </div>
                  </div>
                  <div className="aax-export-section">
                    <button className="aax-export-btn" onClick={() => {
                      const data = lead.withdrawalRecord ? [lead.withdrawalRecord] : [];
                      const csv = 'Date,Amount,Status\n' + data.map(d => `${d.date},${d.amount},Completed`).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `withdrawal-history-${lead.firstName}-${lead.lastName}.csv`;
                      a.click();
                      showNotification('Withdrawal history exported successfully');
                    }}>
                      📊 Export CSV
                    </button>
                  </div>
                </div>

                {lead.withdrawalRecord ? (
                  <div className="aax-history-item">
                    <div className="aax-history-item-header">
                      <div>
                        <div className="aax-history-amount aax-negative">-${Number(lead.withdrawalRecord.amount).toFixed(2)}</div>
                        <div className="aax-history-date">Withdrawn on {new Date(lead.withdrawalRecord.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}</div>
                        <div className="aax-history-status">Completed</div>
                      </div>
                    </div>
                    <div className="aax-history-details">
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Transaction ID</div>
                        <div className="aax-history-detail-value">WD-{lead.id.split('-')[1]}-{Date.now().toString().slice(-6)}</div>
                      </div>
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Withdrawal Method</div>
                        <div className="aax-history-detail-value">Bank Transfer</div>
                      </div>
                      <div className="aax-history-detail">
                        <div className="aax-history-detail-label">Processing Time</div>
                        <div className="aax-history-detail-value">1-2 business days</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="aax-empty-state">
                    <div className="aax-empty-state-icon">💸</div>
                    <div className="aax-empty-state-title">No Withdrawal History</div>
                    <div className="aax-empty-state-description">This client hasn't made any withdrawals yet. Withdrawal requests will appear here once processed.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Activity Modal */}
      {showActivityModal && (
        <div className="aax-modal-overlay" onClick={() => setShowActivityModal(false)}>
          <div className="aax-modal-content aax-extra-large-modal">
            <div className="aax-modal-header">
              <h3>📊 Lead Activity - {lead.firstName} {lead.lastName}</h3>
              <button className="aax-close-btn" onClick={() => setShowActivityModal(false)}>×</button>
            </div>
            <div className="aax-modal-body">
              <div className="aax-activity-container">
                <div className="aax-activity-overview">
                  <div className="aax-activity-card">
                    <div className="aax-activity-icon">👁️</div>
                    <div className="aax-activity-value">{lead.activityRecord?.pageViews || 0}</div>
                    <div className="aax-activity-label">Page Views</div>
                  </div>
                  <div className="aax-activity-card">
                    <div className="aax-activity-icon">🔄</div>
                    <div className="aax-activity-value">{lead.activityRecord?.sessions || 0}</div>
                    <div className="aax-activity-label">Sessions</div>
                  </div>
                  <div className="aax-activity-card">
                    <div className="aax-activity-icon">📅</div>
                    <div className="aax-activity-value">
                      {lead.activityRecord?.lastLogin ?
                        Math.floor((new Date() - new Date(lead.activityRecord.lastLogin)) / (1000 * 60 * 60 * 24)) : 0
                      }
                    </div>
                    <div className="aax-activity-label">Days Since Login</div>
                  </div>
                  <div className="aax-activity-card">
                    <div className="aax-activity-icon">⚡</div>
                    <div className="aax-activity-value">
                      {lead.activityRecord?.pageViews && lead.activityRecord?.sessions ?
                        Math.round(lead.activityRecord.pageViews / lead.activityRecord.sessions) : 0
                      }
                    </div>
                    <div className="aax-activity-label">Avg Pages/Session</div>
                  </div>
                </div>

                <div className="aax-activity-chart">
                  <h4>Activity Timeline</h4>
                  <div className="aax-activity-timeline">
                    {lead.activityRecord ? (
                      <>
                        <div className="aax-timeline-item">
                          <div className="aax-timeline-icon">🔑</div>
                          <div className="aax-timeline-content">
                            <div className="aax-timeline-title">Last Login</div>
                            <div className="aax-timeline-description">Lead last accessed their account</div>
                            <div className="aax-timeline-time">{new Date(lead.activityRecord.lastLogin).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</div>
                          </div>
                        </div>
                        <div className="aax-timeline-item">
                          <div className="aax-timeline-icon">📊</div>
                          <div className="aax-timeline-content">
                            <div className="aax-timeline-title">Session Activity</div>
                            <div className="aax-timeline-description">{lead.activityRecord.sessions} sessions recorded</div>
                            <div className="aax-timeline-time">Total page views: {lead.activityRecord.pageViews}</div>
                          </div>
                        </div>
                        <div className="aax-timeline-item">
                          <div className="aax-timeline-icon">🎯</div>
                          <div className="aax-timeline-content">
                            <div className="aax-timeline-title">Engagement Metrics</div>
                            <div className="aax-timeline-description">Lead engagement and platform usage</div>
                            <div className="aax-timeline-time">Average {Math.round(lead.activityRecord.pageViews / lead.activityRecord.sessions) || 0} pages per session</div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="aax-timeline-item">
                        <div className="aax-timeline-icon">📝</div>
                        <div className="aax-timeline-content">
                          <div className="aax-timeline-title">No Activity Recorded</div>
                          <div className="aax-timeline-description">Activity data will appear here once the client starts using the platform</div>
                          <div className="aax-timeline-time">Monitoring started: {new Date().toLocaleDateString()}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="aax-export-section">
                  <button className="aax-export-btn" onClick={() => {
                    const data = lead.activityRecord ? [{
                      lastLogin: lead.activityRecord.lastLogin,
                      pageViews: lead.activityRecord.pageViews,
                      sessions: lead.activityRecord.sessions
                    }] : [];
                    const csv = 'Last Login,Page Views,Sessions\n' + data.map(d => `${d.lastLogin},${d.pageViews},${d.sessions}`).join('\n');
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `activity-report-${lead.firstName}-${lead.lastName}.csv`;
                    a.click();
                    showNotification('Activity report exported successfully');
                  }}>
                    📊 Export Report
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEditLeadModal && (
        <EditLeadModal
          lead={lead}
          onClose={() => setShowEditLeadModal(false)}
          onSave={(updates) => {
            updateLead(lead.id, { ...updates, _actorName: actorName, _actorId: currentUser?.id });
            setShowEditLeadModal(false);
            showNotification(`Profile updated for ${updates.firstName || lead.firstName} ${updates.lastName || lead.lastName}`);
          }}
        />
      )}

      {showKycReviewModal && (
        <KycReviewModal
          lead={lead}
          onClose={() => setShowKycReviewModal(false)}
          onUpdate={(updates) => {
            updateLead(lead.id, { ...updates, _actorName: actorName, _actorId: currentUser?.id });
          }}
          showNotification={showNotification}
        />
      )}
    </div>
  );
}

export { AgentLeadDetail };
export default AgentPanel;
