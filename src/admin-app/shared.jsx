import React from 'react';

export const ROLE = {
  SUPER_ADMIN: 'Super Admin',
  OFFICE_MANAGER: 'Office Manager',
  TEAM_LEADER: 'Team Leader',
  AGENT: 'Agent',
};

export const LEAD_STATUSES = ['New','In Line','No Answer','Deposit','Failed Deposit','Didn\'t Register','Not Interested','Low Potential','NA1','NA2','NA3','Never Answer','No Potential','Wrong Person','Wrong Number','Call Back'];

export const normalizeStage = (stage) => {
  if (!stage || typeof stage !== 'string') return 'Unknown';
  const normalized = stage.trim();
  if (normalized.toLowerCase() === 'contacted') {
    // 'Contacted' is intentionally removed as a visible status in Agent Portfolio.
    return 'In Line';
  }
  return normalized;
};

export const NotificationContext = React.createContext(null);
export const DataContext = React.createContext(null);

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 30, color: '#fff', background: '#2A2E36', minHeight: '100vh' }}>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message || 'Unexpected error.'}</p>
          <p>Check console for details.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

export const makeLoginLink = (userId, role) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  if (!role || role === ROLE.SUPER_ADMIN) return `${origin}/admin/super-admin/${userId}`;
  if (role === ROLE.OFFICE_MANAGER) return `${origin}/admin/office-manager/${userId}`;
  if (role === ROLE.TEAM_LEADER) return `${origin}/admin/team-leader/${userId}`;
  if (role === ROLE.AGENT) return `${origin}/admin/agent/${userId}`;
  return `${origin}/admin/staff-login`;
};

// --- Realistic placeholder name pools (used to seed offices, teams, agents, and leads) ---
const OFFICE_CITY_NAMES = ['New York', 'London', 'Singapore', 'Dubai'];
const TEAM_NAMES = ['Apex', 'Vanguard', 'Horizon', 'Summit', 'Pioneer'];

const OFFICE_MANAGER_NAMES = [
  'Daniel Whitmore', 'Sophia Reyes', 'Marcus Holloway', 'Isabella Chen',
];

const TEAM_LEADER_NAMES = [
  'Olivia Bennett', 'Ethan Caldwell', 'Mia Thompson', 'Noah Patterson',
  'Ava Robinson', 'Liam Foster', 'Charlotte Hayes', 'James Carter',
  'Amelia Brooks', 'Benjamin Reed', 'Harper Mitchell', 'Lucas Brennan',
  'Ella Sutton', 'Henry Walsh', 'Grace Donovan', 'Jack Sullivan',
  'Lily Hartman', 'Owen Fletcher', 'Zoe Whitaker', 'Mason Crawford',
];

const AGENT_FIRST_NAMES = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Quinn', 'Avery',
  'Hayden', 'Reese', 'Skyler', 'Emerson', 'Finley', 'Harlow', 'Jamie', 'Kendall',
  'Logan', 'Parker', 'Rowan', 'Sawyer', 'Drew', 'Blair', 'Cameron', 'Devon',
];
const AGENT_LAST_NAMES = [
  'Anderson', 'Bennett', 'Carter', 'Davis', 'Evans', 'Fisher', 'Garcia', 'Hill',
  'Irwin', 'Johnson', 'King', 'Lopez', 'Morgan', 'Nelson', 'Owens', 'Parker',
  'Quinn', 'Rivera', 'Stewart', 'Turner', 'Underwood', 'Vargas', 'Walker', 'Young',
];

const LEAD_FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa',
  'Matthew', 'Margaret', 'Anthony', 'Betty', 'Mark', 'Sandra', 'Donald', 'Ashley',
  'Steven', 'Dorothy', 'Paul', 'Kimberly', 'Andrew', 'Emily', 'Joshua', 'Donna',
  'Kenneth', 'Michelle', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa',
  'Edward', 'Deborah', 'Ronald', 'Stephanie', 'Timothy', 'Rebecca', 'Jason', 'Sharon',
  'Jeffrey', 'Laura', 'Ryan', 'Cynthia', 'Jacob', 'Kathleen', 'Gary', 'Amy',
  'Nicholas', 'Shirley', 'Eric', 'Angela', 'Jonathan', 'Helen', 'Stephen', 'Anna',
  'Larry', 'Brenda', 'Justin', 'Pamela', 'Scott', 'Nicole', 'Brandon', 'Samantha',
];

const LEAD_LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas',
  'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White',
  'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young',
  'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker',
  'Cruz', 'Edwards', 'Collins', 'Reyes', 'Stewart', 'Morris', 'Morales', 'Murphy',
];

const pickName = (pool, idx) => pool[idx % pool.length];

const buildAgentName = (idx) =>
  `${pickName(AGENT_FIRST_NAMES, idx)} ${pickName(AGENT_LAST_NAMES, Math.floor(idx / AGENT_FIRST_NAMES.length) + idx)}`;

const buildLeadName = (idx) => ({
  first: pickName(LEAD_FIRST_NAMES, idx),
  last: pickName(LEAD_LAST_NAMES, Math.floor(idx / LEAD_FIRST_NAMES.length) + idx),
});

const slugifyEmail = (firstName, lastName, idx) =>
  `${firstName}.${lastName}${idx}`.toLowerCase().replace(/[^a-z0-9.]/g, '');

export const initialData = (() => {
  const offices = [];
  const teams = [];
  const users = [];
  const leads = [];

  const superAdmin = {
    id: 'super1',
    name: 'Alexander Reid',
    role: ROLE.SUPER_ADMIN,
    email: 'alexander.reid@company.com',
    password: 'super123',
    loginLink: makeLoginLink('super1', ROLE.SUPER_ADMIN),
    isLoggedIn: true,
  };
  users.push(superAdmin);

  const countries = [
    { name: 'United States', code: 'US', phone: '+1' },
    { name: 'India', code: 'IN', phone: '+91' },
    { name: 'Canada', code: 'CA', phone: '+1' },
    { name: 'United Kingdom', code: 'GB', phone: '+44' },
    { name: 'Australia', code: 'AU', phone: '+61' },
  ];

  let agentCounter = 0;

  // Helper to build a fully-fleshed lead record with realistic name + credentials.
  const buildLead = ({
    id, idx, country, registeredAt, stage,
    assignedToOffice = null, assignedToTeam = null, assignedToAgent = null,
    assignedBy = '', comment = '',
    funnel = 'Inbound', affiliate = 'Affiliate A',
    extra = {},
  }) => {
    const { first, last } = buildLeadName(idx);
    const emailSlug = slugifyEmail(first, last, idx);
    const fullName = `${first} ${last}`;
    return {
      id,
      name: fullName,
      firstName: first,
      lastName: last,
      phone: `${country.phone} 555 ${1000 + (idx % 8999)}`,
      email: `${emailSlug}@example.com`,
      country: country.name,
      countryCode: country.code,
      stage,
      comment,
      assignedToOffice,
      assignedToTeam,
      assignedToAgent,
      assignedBy,
      funnel,
      affiliate,
      lastCommentDate: registeredAt.toISOString().split('T')[0],
      registeredDate: registeredAt.toISOString().split('T')[0],
      commentHistory: [],
      isOnline: false,
      // Default password every lead can use (admins can change via the CRM Edit Lead modal).
      clientPassword: 'lead123',
      chatMessages: [],
      kycStatus: 'Not Submitted',
      kycDocuments: [],
      kycNotes: '',
      depositRecord: null,
      withdrawalRecord: null,
      activityRecord: { lastLogin: registeredAt.toISOString().split('T')[0], pageViews: 0, sessions: 0 },
      ...extra,
    };
  };

  let leaderCounter = 0;
  for (let o = 1; o <= 4; o += 1) {
    const officeId = `office-${o}`;
    const officeName = `${OFFICE_CITY_NAMES[(o - 1) % OFFICE_CITY_NAMES.length]} Office`;
    const managerId = `office-${o}-manager`;
    const managerName = OFFICE_MANAGER_NAMES[(o - 1) % OFFICE_MANAGER_NAMES.length];

    offices.push({ id: officeId, name: officeName, managerId });

    users.push({
      id: managerId,
      name: managerName,
      role: ROLE.OFFICE_MANAGER,
      officeId,
      email: `${managerName.toLowerCase().replace(/\s+/g, '.')}@company.com`,
      password: `office${o}123`,
      loginLink: makeLoginLink(managerId, ROLE.OFFICE_MANAGER),
      isLoggedIn: false,
    });

    for (let t = 0; t < 5; t += 1) {
      const teamBaseName = TEAM_NAMES[t % TEAM_NAMES.length];
      const teamId = `${officeId}-team-${teamBaseName.toLowerCase()}`;
      const leaderId = `${officeId}-leader-${teamBaseName.toLowerCase()}`;
      const teamLeaderName = TEAM_LEADER_NAMES[leaderCounter % TEAM_LEADER_NAMES.length];
      leaderCounter += 1;

      teams.push({ id: teamId, name: `Team ${teamBaseName}`, officeId, leaderId, maxSize: 8 });

      users.push({
        id: leaderId,
        name: teamLeaderName,
        role: ROLE.TEAM_LEADER,
        officeId,
        teamId,
        email: `${teamLeaderName.toLowerCase().replace(/\s+/g, '.')}@company.com`,
        password: `leader${o}${t}pass`,
        loginLink: makeLoginLink(leaderId, ROLE.TEAM_LEADER),
        isLoggedIn: false,
      });

      for (let a = 1; a <= 8; a += 1) {
        const agentId = `${teamId}-agent-${a}`;
        const agentName = buildAgentName(agentCounter);
        agentCounter += 1;

        users.push({
          id: agentId,
          name: agentName,
          role: ROLE.AGENT,
          officeId,
          teamId,
          email: `${agentName.toLowerCase().replace(/\s+/g, '.')}@company.com`,
          password: `agent${o}${t}${a}pass`,
          loginLink: makeLoginLink(agentId, ROLE.AGENT),
          isLoggedIn: false,
        });

        // Each agent gets 20 leads assigned directly to them
        for (let l = 1; l <= 20; l += 1) {
          const leadIndex = (o - 1) * 5 * 8 * 20 + t * 8 * 20 + (a - 1) * 20 + l;
          const status = LEAD_STATUSES[leadIndex % LEAD_STATUSES.length];
          const country = countries[leadIndex % countries.length];
          const registeredAt = new Date(Date.now() - ((leadIndex % 60) + 1) * 86400000);
          const lastContactedAt = new Date(registeredAt.getTime() + (((leadIndex * 3) % 15) + 1) * 86400000);

          leads.push(buildLead({
            id: `lead-agent-${leadIndex}`,
            idx: leadIndex,
            country,
            registeredAt,
            stage: status,
            assignedToOffice: officeId,
            assignedToTeam: teamId,
            assignedToAgent: agentId,
            assignedBy: teamLeaderName,
            comment: `Lead assigned to ${agentName}`,
            funnel: ['Inbound', 'Outbound', 'Referral', 'Cold Call'][leadIndex % 4],
            affiliate: ['Affiliate A', 'Affiliate B', 'Affiliate C', 'Affiliate D'][leadIndex % 4],
            extra: {
              lastCommentDate: lastContactedAt.toISOString().split('T')[0],
              commentHistory: [{ text: `Assigned to ${agentName}`, by: teamLeaderName, date: registeredAt.toISOString().split('T')[0] }],
              depositRecord: leadIndex % 5 === 0 ? { status: 'Deposit', amount: Math.floor((leadIndex * 17) % 2000) + 500, date: lastContactedAt.toISOString().split('T')[0] } : null,
              withdrawalRecord: leadIndex % 7 === 0 ? { amount: Math.floor((leadIndex * 11) % 500) + 100, date: lastContactedAt.toISOString().split('T')[0] } : null,
              activityRecord: { lastLogin: registeredAt.toISOString().split('T')[0], pageViews: Math.floor((leadIndex * 7) % 100) + 10, sessions: Math.floor((leadIndex * 3) % 20) + 1 },
            },
          }));
        }
      }

      // Each team also has 25 leads assigned at team level only (pending agent assignment)
      for (let l = 1; l <= 25; l += 1) {
        const teamLeadIdx = 10000 + (o - 1) * 5 * 25 + t * 25 + l;
        const status = LEAD_STATUSES[teamLeadIdx % LEAD_STATUSES.length];
        const country = countries[teamLeadIdx % countries.length];
        const registeredAt = new Date(Date.now() - ((teamLeadIdx % 30) + 1) * 86400000);

        leads.push(buildLead({
          id: `lead-team-${teamLeadIdx}`,
          idx: teamLeadIdx,
          country,
          registeredAt,
          stage: status,
          assignedToOffice: officeId,
          assignedToTeam: teamId,
          assignedBy: managerName,
          comment: `Pending agent assignment — Team ${teamBaseName}, ${officeName}`,
          funnel: ['Inbound', 'Outbound'][teamLeadIdx % 2],
          affiliate: ['Affiliate A', 'Affiliate B'][teamLeadIdx % 2],
        }));
      }
    }

    // Each office also has 100 leads assigned at office level only (pending team assignment)
    for (let l = 1; l <= 100; l += 1) {
      const officeLeadIdx = 20000 + (o - 1) * 100 + l;
      const status = LEAD_STATUSES[officeLeadIdx % LEAD_STATUSES.length];
      const country = countries[officeLeadIdx % countries.length];
      const registeredAt = new Date(Date.now() - ((officeLeadIdx % 45) + 1) * 86400000);

      leads.push(buildLead({
        id: `lead-office-${officeLeadIdx}`,
        idx: officeLeadIdx,
        country,
        registeredAt,
        stage: status,
        assignedToOffice: officeId,
        assignedBy: 'Super Admin',
        comment: `Pending team assignment — ${officeName}`,
        funnel: ['Inbound', 'Referral'][officeLeadIdx % 2],
        affiliate: ['Affiliate C', 'Affiliate D'][officeLeadIdx % 2],
      }));
    }
  }

  // Unassigned leads — visible only to Super Admin (the central lead pool)
  for (let l = 1; l <= 200; l += 1) {
    const poolIdx = 30000 + l;
    const country = countries[poolIdx % countries.length];
    const registeredAt = new Date(Date.now() - ((poolIdx % 20) + 1) * 86400000);

    leads.push(buildLead({
      id: `lead-pool-${poolIdx}`,
      idx: poolIdx,
      country,
      registeredAt,
      stage: 'New',
      assignedBy: 'Super Admin',
      comment: 'Unassigned — awaiting Super Admin allocation',
      funnel: ['Cold Call', 'Inbound'][poolIdx % 2],
      affiliate: ['Affiliate A', 'Affiliate B'][poolIdx % 2],
    }));
  }

  // Test login credentials (password: password123 for all)
  const testOfficeId = offices[0]?.id;
  const testTeamId = teams.find((t) => t.officeId === testOfficeId)?.id;

  users.push({
    id: 'test-super',
    name: 'Test Super Admin',
    role: ROLE.SUPER_ADMIN,
    email: 'testeadmin@example.com',
    password: 'password123',
    loginLink: makeLoginLink('test-super', ROLE.SUPER_ADMIN),
    isLoggedIn: false,
  });

  users.push({
    id: 'test-manager',
    name: 'Test Office Manager',
    role: ROLE.OFFICE_MANAGER,
    officeId: testOfficeId,
    email: 'testmanager@example.com',
    password: 'password123',
    loginLink: makeLoginLink('test-manager', ROLE.OFFICE_MANAGER),
    isLoggedIn: false,
  });

  users.push({
    id: 'test-leader',
    name: 'Test Team Leader',
    role: ROLE.TEAM_LEADER,
    officeId: testOfficeId,
    teamId: testTeamId,
    email: 'testteam@example.com',
    password: 'password123',
    loginLink: makeLoginLink('test-leader', ROLE.TEAM_LEADER),
    isLoggedIn: false,
  });

  users.push({
    id: 'test-agent',
    name: 'Test Agent',
    role: ROLE.AGENT,
    officeId: testOfficeId,
    teamId: testTeamId,
    email: 'testagent@example.com',
    password: 'password123',
    loginLink: makeLoginLink('test-agent', ROLE.AGENT),
    isLoggedIn: false,
  });

  return { users, offices, teams, leads, deletedLeads: [], sysNotifications: [] };
})();

export const getOfficeName = (officeId, offices) => offices.find((o) => o.id === officeId)?.name || '-';
export const getTeamName = (teamId, teams) => teams.find((t) => t.id === teamId)?.name || '-';
export const getUserName = (userId, users) => users.find((u) => u.id === userId)?.name || '-';

export const normalizeLeadAssignment = (lead, users, teams) => {
  if (!lead) return lead;
  const normalized = { ...lead };
  const agent = normalized.assignedToAgent ? users.find((u) => u.id === normalized.assignedToAgent) : null;
  const team = normalized.assignedToTeam ? teams.find((t) => t.id === normalized.assignedToTeam) : null;

  if (agent) {
    normalized.assignedToTeam = agent.teamId || null;
    normalized.assignedToOffice = agent.officeId || null;
  } else if (team) {
    normalized.assignedToOffice = team.officeId || null;
  }

  if (normalized.assignedToTeam) {
    const teamFromLead = teams.find((t) => t.id === normalized.assignedToTeam);
    if (teamFromLead) {
      normalized.assignedToOffice = teamFromLead.officeId || normalized.assignedToOffice;
    }
  }

  return normalized;
};

export const getCountryFlag = (code, countryName) => {
  if (!code || typeof code !== 'string') {
    return <span className="aax-flag-fallback" title={countryName || 'Unknown'}>🏳️</span>;
  }
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return <span className="aax-flag-fallback" title={countryName || code}>{code}</span>;
  }
  const emoji = normalized
    .split('')
    .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
    .join('');
  const url = `https://flagcdn.com/24x18/${normalized.toLowerCase()}.png`;
  return (
    <span className="aax-country-flag-wrapper" title={countryName || normalized}>
      <span className="aax-flag-emoji" aria-label={`Flag of ${countryName || normalized}`} role="img">{emoji}</span>
      <img
        className="aax-flag-image"
        src={url}
        alt={countryName || normalized}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    </span>
  );
};
export const getTeamAgentCount = (teamId, users) => users.filter((u) => u.role === ROLE.AGENT && u.teamId === teamId).length;
export const countByRole = (users, role) => users.filter((u) => u.role === role).length;
export const countOnlineByRole = (users, role) => users.filter((u) => u.role === role && u.isLoggedIn).length;

export const formatLeadId = (id) => {
  if (!id || typeof id !== 'string') return '#00000';
  const match = id.match(/(\d+)/);
  const num = match ? Number(match[1]) : NaN;
  if (Number.isNaN(num)) return '#00000';
  return `#${String(num).padStart(5, '0')}`;
};

export const statusClass = (stage) => {
  const key = stage
    ?.toLowerCase()
    ?.replace(/[^a-z0-9]+/g, '-')
    ?.replace(/^-+|-+$/g, '') || 'unknown';
  return `aax-status-${key}`;
};


// --- Edit Lead modal: lets super admin / staff edit core lead fields. ---
function leadPasswordStrength(pw) {
  if (!pw) return { level: 0, label: 'Empty' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
  return { level: score, label: labels[score] };
}

function generateLeadPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*';
  const pool = upper + lower + digits + symbols;
  const pick = (s) => s[Math.floor(Math.random() * s.length)];
  let pwd = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
  for (let i = 0; i < 10; i += 1) pwd += pick(pool);
  return pwd.split('').sort(() => Math.random() - 0.5).join('');
}

export function EditLeadModal({ lead, onClose, onSave }) {
  const [firstName, setFirstName] = React.useState(lead?.firstName || '');
  const [lastName, setLastName] = React.useState(lead?.lastName || '');
  const [email, setEmail] = React.useState(lead?.email || '');
  const [phone, setPhone] = React.useState(lead?.phone || '');
  const [country, setCountry] = React.useState(lead?.country || '');
  const [countryCode, setCountryCode] = React.useState(lead?.countryCode || '');
  const [clientPassword, setClientPassword] = React.useState(lead?.clientPassword || '');
  const [showPwd, setShowPwd] = React.useState(false);

  if (!lead) return null;

  const pwStrength = leadPasswordStrength(clientPassword);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedFirst || !trimmedLast || !trimmedEmail) {
      window.alert('First name, last name and email are required.');
      return;
    }
    onSave({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      name: `${trimmedFirst} ${trimmedLast}`,
      email: trimmedEmail,
      phone: phone.trim(),
      country: country.trim(),
      countryCode: countryCode.trim().toUpperCase(),
      clientPassword: clientPassword,
    });
  };

  const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 9999, overflowY: 'auto', padding: '24px 16px', WebkitOverflowScrolling: 'touch' };
  const card = { background: '#363B44', border: '1px solid #444A55', borderRadius: 12, padding: 24, width: '100%', maxWidth: 520, maxHeight: 'calc(100vh - 48px)', overflowY: 'auto', color: '#EAECEF', boxShadow: '0 24px 64px rgba(0,0,0,0.6)', boxSizing: 'border-box', margin: 'auto' };
  const labelStyle = { display: 'block', fontSize: 12, color: '#848E9C', marginBottom: 6, marginTop: 12 };
  const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #444A55', background: '#363B44', color: '#EAECEF', fontSize: 14, boxSizing: 'border-box' };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={card} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Edit Lead Profile</h2>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#848E9C', fontSize: 22, cursor: 'pointer' }}>×</button>
        </div>
        <p style={{ margin: '0 0 8px 0', color: '#848E9C', fontSize: 13 }}>Changes here propagate everywhere this lead is shown.</p>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>First Name</label>
              <input style={inputStyle} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div>
              <label style={labelStyle}>Last Name</label>
              <input style={inputStyle} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
          </div>
          <label style={labelStyle}>Email</label>
          <input type="email" style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label style={labelStyle}>Phone</label>
          <input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 1234567" />
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Country</label>
              <input style={inputStyle} value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Code</label>
              <input style={inputStyle} value={countryCode} onChange={(e) => setCountryCode(e.target.value)} placeholder="US" maxLength={3} />
            </div>
          </div>
          <div className="aax-pw-field" style={{ marginTop: 16 }}>
            <div className="aax-pw-field-head">
              <label className="aax-pw-field-label" htmlFor="aax-lead-pw-input">
                Account password
              </label>
              <button
                type="button"
                className="aax-pw-generate"
                onClick={() => { setClientPassword(generateLeadPassword()); setShowPwd(true); }}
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
                id="aax-lead-pw-input"
                className="aax-pw-input"
                type={showPwd ? 'text' : 'password'}
                value={clientPassword}
                onChange={(e) => setClientPassword(e.target.value)}
                placeholder="Set / change account password"
                autoComplete="new-password"
              />
              <button
                type="button"
                className="aax-pw-toggle"
                onClick={() => setShowPwd(s => !s)}
                title={showPwd ? 'Hide password' : 'Show password'}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
              >
                {showPwd ? (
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
              <div className="aax-pw-strength" data-level={pwStrength.level}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={'aax-pw-bar' + (i < pwStrength.level ? ' is-on' : '')}
                  />
                ))}
              </div>
              <span className="aax-pw-hint">
                {clientPassword
                  ? `${pwStrength.label} · ${clientPassword.length} chars`
                  : 'Use 12+ chars with letters, numbers, and a symbol'}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 22 }}>
            <button type="button" onClick={onClose} style={{ padding: '10px 18px', borderRadius: 8, border: '1px solid #444A55', background: 'transparent', color: '#EAECEF', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '10px 22px', borderRadius: 8, border: 'none', background: '#F0B90B', color: '#2A2E36', fontWeight: 700, cursor: 'pointer' }}>Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- KYC Review modal: review documents the lead has uploaded, approve/reject. ---
export function KycReviewModal({ lead, onClose, onUpdate, showNotification }) {
  const [status, setStatus] = React.useState(lead?.kycStatus || 'Not Submitted');
  const [notes, setNotes] = React.useState(lead?.kycNotes || '');

  const documents = React.useMemo(() => {
    const fromLead = Array.isArray(lead?.kycDocuments) ? lead.kycDocuments : [];
    try {
      const raw = lead?.id ? localStorage.getItem(`chainiq_kyc_${lead.id}`) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.kycDocuments)) {
          const merged = [...fromLead];
          parsed.kycDocuments.forEach(d => { if (!merged.find(x => x.id === d.id)) merged.push(d); });
          return merged;
        }
      }
    } catch (_) {}
    return fromLead;
  }, [lead?.id, lead?.kycDocuments]);

  React.useEffect(() => {
    try {
      const raw = lead?.id ? localStorage.getItem(`chainiq_kyc_${lead.id}`) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.kycStatus && parsed.kycStatus !== lead.kycStatus) {
          setStatus(parsed.kycStatus);
        }
      }
    } catch (_) {}
  }, [lead?.id]);

  if (!lead) return null;

  const handleSave = () => {
    onUpdate({ kycStatus: status, kycNotes: notes });
    showNotification(`KYC status for ${lead.firstName} ${lead.lastName} set to ${status}.`);
    onClose();
  };

  const handleDownload = (doc) => {
    try {
      const a = document.createElement('a');
      a.href = doc.dataUrl;
      a.download = doc.name || `kyc-document-${Date.now()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Failed to download document:', err);
      showNotification('Could not download document.');
    }
  };

  const handleRemoveDoc = (docId) => {
    if (!window.confirm('Remove this document from the lead?')) return;
    const next = documents.filter(d => d.id !== docId);
    onUpdate({ kycDocuments: next });
  };

  const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 };
  const card = { background: '#363B44', border: '1px solid #444A55', borderRadius: 12, padding: 28, width: '100%', maxWidth: 720, maxHeight: '90vh', overflowY: 'auto', color: '#EAECEF' };
  const docRow = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#363B44', border: '1px solid #444A55', borderRadius: 8, marginBottom: 8 };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={card} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>KYC Review · {lead.firstName} {lead.lastName}</h2>
          <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#848E9C', fontSize: 22, cursor: 'pointer' }}>×</button>
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 13, color: '#848E9C', marginBottom: 6 }}>Submitted documents ({documents.length})</div>
          {documents.length === 0 ? (
            <div style={{ padding: 18, background: '#2A2E36', border: '1px dashed #444A55', borderRadius: 8, color: '#848E9C', textAlign: 'center', fontSize: 13 }}>
              No documents uploaded by this lead yet.
            </div>
          ) : (
            documents.map(doc => {
              const isImage = (doc.type || '').startsWith('image/');
              return (
                <div key={doc.id} style={docRow}>
                  <div style={{ width: 56, height: 56, borderRadius: 6, background: '#2A2E36', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                    {isImage
                      ? <img src={doc.dataUrl} alt={doc.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span style={{ fontSize: 22 }}>📄</span>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</div>
                    <div style={{ fontSize: 12, color: '#848E9C' }}>{doc.docType || 'Document'} · {doc.type || 'unknown'} · uploaded {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : ''}</div>
                  </div>
                  <button type="button" onClick={() => handleDownload(doc)} style={{ padding: '6px 12px', borderRadius: 6, background: '#F0B90B', color: '#2A2E36', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: 12 }}>Download</button>
                  <button type="button" onClick={() => handleRemoveDoc(doc.id)} style={{ padding: '6px 10px', borderRadius: 6, background: 'transparent', color: '#f6465d', border: '1px solid #f6465d', cursor: 'pointer', fontSize: 12 }}>Remove</button>
                </div>
              );
            })
          )}
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 12, color: '#848E9C', marginBottom: 6 }}>KYC Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #444A55', background: '#363B44', color: '#EAECEF' }}>
            <option value="Not Submitted">Not Submitted</option>
            <option value="Under Review">Under Review</option>
            <option value="Pending">Pending Review</option>
            <option value="Verified">Verified</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
        <div style={{ marginTop: 12 }}>
          <label style={{ display: 'block', fontSize: 12, color: '#848E9C', marginBottom: 6 }}>Admin notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #444A55', background: '#363B44', color: '#EAECEF', resize: 'vertical' }} placeholder="Notes about KYC decision (optional)" />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
          <button type="button" onClick={onClose} style={{ padding: '10px 18px', borderRadius: 8, border: '1px solid #444A55', background: 'transparent', color: '#EAECEF', cursor: 'pointer' }}>Close</button>
          <button type="button" onClick={handleSave} style={{ padding: '10px 22px', borderRadius: 8, border: 'none', background: '#F0B90B', color: '#2A2E36', fontWeight: 700, cursor: 'pointer' }}>Save Decision</button>
        </div>
      </div>
    </div>
  );
}
