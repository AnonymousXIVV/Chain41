/* ============================================================================
 * src/api.js — FRONTEND-ONLY MOCK DATA LAYER
 * ----------------------------------------------------------------------------
 * This file is a TEMPLATE / DESIGN MOCK. There is no backend or database
 * wired up in this project. Every export below resolves with locally seeded
 * data (and lightweight `localStorage` persistence so admin edits survive a
 * page reload).
 *
 * When a real backend is added later:
 *   - Replace each function body below with a `fetch(...)` call to your API.
 *   - The function signatures and return shapes here document the contract
 *     the rest of the app (DataContext, admin panel, dashboard, modals, etc.)
 *     expects, so existing components do not need to change.
 *   - Remove the in-memory seed data (DEMO_* constants) once the backend is
 *     authoritative.
 *
 * NO network requests are made from this file. NO database is used.
 * ==========================================================================*/

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

const safeStorage = {
  get(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  },
  set(key, value) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  },
};

// Resolve immediately — kept async so call sites can `await` without churn
// when a real backend is plugged in later.
const ok = (value) => Promise.resolve(value);

// ---------------------------------------------------------------------------
// Demo seed data (used by the template until a backend is wired up)
// ---------------------------------------------------------------------------

const DEMO_CRYPTO = [
  { id: 'btc',  asset: 'Bitcoin',      ticker: 'BTC',  icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png',  price: 67250.00, change:  2.30, balance: 0.7430, addresses_json: '[]' },
  { id: 'eth',  asset: 'Ethereum',     ticker: 'ETH',  icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png',  price:  3520.18, change: -1.10, balance: 4.2100, addresses_json: '[]' },
  { id: 'usdt', asset: 'Tether',       ticker: 'USDT', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdt.png', price:     1.00, change:  0.00, balance: 12500.00, addresses_json: '[]' },
  { id: 'bnb',  asset: 'Binance Coin', ticker: 'BNB',  icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/bnb.png',  price:   612.40, change:  1.80, balance: 18.5000, addresses_json: '[]' },
  { id: 'sol',  asset: 'Solana',       ticker: 'SOL',  icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/sol.png',  price:   168.95, change:  4.20, balance: 92.0000, addresses_json: '[]' },
  { id: 'usdc', asset: 'USD Coin',     ticker: 'USDC', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdc.png', price:     1.00, change:  0.00, balance:  5400.00, addresses_json: '[]' },
];

const DEMO_BALANCES = {
  btc:  0.7430,
  eth:  4.2100,
  usdt: 12500.00,
  bnb:  18.5000,
  sol:  92.0000,
  usdc: 5400.00,
  usd:  3250.50,
};

const buildDemoCards = (userId) => ([
  {
    id: `${userId}-card-1`,
    userId,
    cardholderName: 'Card Holder',
    cardNumber: '4539112233447856',
    expiry: '08/29',
    expiryDate: '08/29',
    cvv: '321',
    type: 'platinum',
    balance: 8420.55,
    status: 'active',
    isBlocked: false,
    isFrozen: false,
    physicalCardStatus: 'visa',
    limits: { daily: 5000, monthly: 25000, contactless: 200 },
  },
  {
    id: `${userId}-card-2`,
    userId,
    cardholderName: 'Card Holder',
    cardNumber: '5325009988771122',
    expiry: '03/28',
    expiryDate: '03/28',
    cvv: '914',
    type: 'gold',
    balance: 2150.00,
    status: 'active',
    isBlocked: false,
    isFrozen: false,
    physicalCardStatus: 'mastercard',
    limits: { daily: 2500, monthly: 12000, contactless: 150 },
  },
  {
    id: `${userId}-card-3`,
    userId,
    cardholderName: 'Card Holder',
    cardNumber: '4716334455667788',
    expiry: '11/27',
    expiryDate: '11/27',
    cvv: '602',
    type: 'premium',
    balance: 480.20,
    status: 'active',
    isBlocked: false,
    isFrozen: false,
    physicalCardStatus: 'requested',
    limits: { daily: 1000, monthly: 5000, contactless: 100 },
  },
]);

const buildDemoTransactions = (userId) => {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return [
    { id: `${userId}-tx-1`, userId, asset: 'Bitcoin',      icon: DEMO_CRYPTO[0].icon, type: 'Deposit',    amount: '+0.0500 BTC', fee: '0.0001 BTC', status: 'Completed', date: new Date(now - 0 * day) },
    { id: `${userId}-tx-2`, userId, asset: 'Ethereum',     icon: DEMO_CRYPTO[1].icon, type: 'Withdrawal', amount: '-0.7500 ETH', fee: '0.0030 ETH', status: 'Pending',   date: new Date(now - 1 * day) },
    { id: `${userId}-tx-3`, userId, asset: 'Tether',       icon: DEMO_CRYPTO[2].icon, type: 'Deposit',    amount: '+1,500 USDT', fee: '0.00 USDT',  status: 'Completed', date: new Date(now - 2 * day) },
    { id: `${userId}-tx-4`, userId, asset: 'Solana',       icon: DEMO_CRYPTO[4].icon, type: 'Trade',      amount: '+12.0 SOL',   fee: '0.05 SOL',   status: 'Completed', date: new Date(now - 3 * day) },
    { id: `${userId}-tx-5`, userId, asset: 'USD Coin',     icon: DEMO_CRYPTO[5].icon, type: 'Withdrawal', amount: '-250 USDC',   fee: '1.00 USDC',  status: 'Completed', date: new Date(now - 5 * day) },
    { id: `${userId}-tx-6`, userId, asset: 'Binance Coin', icon: DEMO_CRYPTO[3].icon, type: 'Deposit',    amount: '+3.2 BNB',    fee: '0.001 BNB',  status: 'Completed', date: new Date(now - 7 * day) },
    { id: `${userId}-tx-7`, userId, asset: 'Bitcoin',      icon: DEMO_CRYPTO[0].icon, type: 'Trade',      amount: '-0.0150 BTC', fee: '0.0001 BTC', status: 'Completed', date: new Date(now - 9 * day) },
    { id: `${userId}-tx-8`, userId, asset: 'Ethereum',     icon: DEMO_CRYPTO[1].icon, type: 'Deposit',    amount: '+1.250 ETH',  fee: '0.0020 ETH', status: 'Completed', date: new Date(now - 12 * day) },
  ];
};

const DEMO_NOTIFICATIONS = [
  { id: 'notif-1', userId: 'demo-user', message: 'Welcome to Chain-IQ. Your account has been initialized.', timestamp: new Date().toISOString(), read: false },
  { id: 'notif-2', userId: 'demo-user', message: 'Your latest deposit completed successfully.',             timestamp: new Date().toISOString(), read: true  },
];

const DEMO_PLATFORM_SETTINGS = {
  platformName: 'Chain-IQ',
  platformAbbreviation: 'CIQ',
  platformYear: '2025',
  heroHeader: 'The next-gen\ncrypto wallet.\nPowered by insights.',
  heroStatement: 'Real-time market analytics, DeFi tools, and seamless cross-chain swaps in one non-custodial wallet.',
  primaryColor: '#F0B90B',
  accentColor: '#F0B90B',
  buttonColor: '#F0B90B',
  backgroundColor: '#0a0a0f',
  textColor: '#F9FAFB',
  cardBrandName: 'Chain-IQ',
  cardTypes: {
    platinum: { name: 'Platinum' },
    gold: { name: 'Gold' },
    premium: { name: 'Premium' },
    virtual: { name: 'Virtual' },
    silver: { name: 'Silver' },
  },
};

const DEMO_LEADS = [
  {
    id: 'lead-1',
    name: 'Demo Client',
    firstName: 'Demo',
    lastName: 'Client',
    email: 'demo@example.com',
    phone: '+1 555 010 0001',
    role: 'Lead',
    accountStatus: 'active',
    kycStatus: 'Verified',
    balances: DEMO_BALANCES,
    balanceHistory: [],
    clientPassword: 'password123',
    registeredDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  },
];

const DEMO_USER_SETTINGS = (userId, name = '', email = '') => ({
  userId,
  name,
  email,
  currency: 'USD',
  timezone: typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC',
  showCardBalance: true,
  onlineStatus: true,
  priceAlertEnabled: false,
  priceAlertAsset: null,
  priceAlertLastPrice: 0,
});

// ---------------------------------------------------------------------------
// Lookups (read)
// ---------------------------------------------------------------------------

export const getCryptoData = () => ok(DEMO_CRYPTO.map(c => ({ ...c })));

export const getTransactionData = (userId = '') => {
  // 1) Prefer admin-persisted transactions if present.
  const stored = safeStorage.get('chainiq_transactions_global');
  if (Array.isArray(stored) && stored.length > 0) {
    if (!userId) return ok(stored);
    const filtered = stored.filter(t => t && t.userId === userId);
    if (filtered.length > 0) return ok(filtered);
  }
  // 2) Fall back to demo transactions tagged with the requested userId.
  const seedUserId = userId || 'demo-user';
  return ok(buildDemoTransactions(seedUserId));
};

export const getCardData = (userId = '') => {
  const stored = safeStorage.get('chainiq_cards_global');
  if (Array.isArray(stored) && stored.length > 0) {
    if (!userId) return ok(stored);
    const filtered = stored.filter(c => c && c.userId === userId);
    if (filtered.length > 0) return ok(filtered);
  }
  const seedUserId = userId || 'demo-user';
  return ok(buildDemoCards(seedUserId));
};

export const getNotifications = () => ok(DEMO_NOTIFICATIONS.map(n => ({ ...n })));

export const getPlatformSettings = () => {
  const overrides = safeStorage.get('chainiq_platform_settings') || {};
  return ok({ ...DEMO_PLATFORM_SETTINGS, ...overrides });
};

export const getUserSettings = (userId) => {
  if (!userId) return Promise.reject(new Error('User ID is required for user settings.'));
  return ok(DEMO_USER_SETTINGS(userId));
};

// ---------------------------------------------------------------------------
// Leads / staff (admin-side, all local)
// ---------------------------------------------------------------------------

const readAdminLeads = () => {
  const adminData = safeStorage.get('chainiq_admin_data');
  if (adminData && Array.isArray(adminData.leads)) return adminData.leads;
  return DEMO_LEADS.map(l => ({ ...l }));
};

export const getLeads = () => ok(readAdminLeads());
export const getSimulatedUsers = () => ok(readAdminLeads());
export const getUsers = () => ok(readAdminLeads());

export const getLead = (leadId) => {
  if (!leadId) return Promise.reject(new Error('leadId is required.'));
  const leads = readAdminLeads();
  const found = leads.find(l => l && l.id === leadId);
  if (!found) {
    // Hand back a minimal lead so the UI can still render.
    return ok({ id: leadId, name: 'Lead Account', email: '', balances: DEMO_BALANCES });
  }
  // Make sure the lead always has *something* to display in the dashboard.
  const balances = found.balances && Object.keys(found.balances).length > 0
    ? found.balances
    : DEMO_BALANCES;
  return ok({
    ...found,
    name: found.name || `${found.firstName || ''} ${found.lastName || ''}`.trim() || found.email || 'Lead',
    balances,
  });
};

export const getLeadByEmail = (email) => {
  if (!email) return Promise.reject(new Error('email is required.'));
  const leads = readAdminLeads();
  const found = leads.find(l => (l.email || '').toLowerCase() === email.toLowerCase());
  return ok(found || null);
};

export const searchLeads = (query) => {
  const q = (query || '').toLowerCase();
  return ok(readAdminLeads().filter(l =>
    (l.name || '').toLowerCase().includes(q) ||
    (l.email || '').toLowerCase().includes(q)
  ));
};

// ---------------------------------------------------------------------------
// Office / Team / Staff fetchers — back the SuperAdminPanel CRM.
//
// These delegate to the real backend via adminApi.js but reshape staff rows
// into the camelCase "user" shape that data.users expects (loginLink, role
// constants, etc.). When the caller has no admin token (e.g. nobody is
// signed in yet) the helpers resolve to empty arrays so the UI can render
// its empty state instead of crashing.
// ---------------------------------------------------------------------------
import {
  listOffices as apiListOffices,
  listTeams   as apiListTeams,
  listStaff   as apiListStaff,
  getAdminToken,
} from '../adminApi';
import { ROLE, makeLoginLink } from '../shared';

const ROLE_LABEL_TO_CONST = {
  'Super Admin':    ROLE.SUPER_ADMIN,
  'Office Manager': ROLE.OFFICE_MANAGER,
  'Team Leader':    ROLE.TEAM_LEADER,
  'Agent':          ROLE.AGENT,
};

function staffToUser(s) {
  const roleConst = ROLE_LABEL_TO_CONST[s.role] || s.role;
  return {
    id:          s.id,
    name:        s.name,
    email:       s.email,
    role:        roleConst,
    officeId:    s.officeId,
    teamId:      s.teamId,
    status:      s.status,
    lastLoginAt: s.lastLoginAt,
    // Real admin passwords stay on the server; UI shows masked placeholder.
    password:    '••••••••',
    loginLink:   makeLoginLink(s.id, roleConst),
    // Online/offline is a per-browser concept — remote listing always reports false.
    isLoggedIn:  false,
  };
}

export const getStaffUsers = async () => {
  if (!getAdminToken()) return [];
  try {
    const rows = await apiListStaff();
    return rows.map(staffToUser);
  } catch (error) {
    console.error('[mockData] getStaffUsers failed', error);
    return [];
  }
};

export const getOffices = async () => {
  if (!getAdminToken()) return [];
  try {
    const rows = await apiListOffices();
    // Panels read offices as { id, name, managerId }; the extra count fields
    // are harmless and useful for badges.
    return rows.map((o) => ({
      id:          o.id,
      name:        o.name,
      managerId:   o.managerId,
      managerName: o.managerName,
      teamCount:   o.teamCount,
      agentCount:  o.agentCount,
      leadCount:   o.leadCount,
    }));
  } catch (error) {
    console.error('[mockData] getOffices failed', error);
    return [];
  }
};

export const getTeams = async () => {
  if (!getAdminToken()) return [];
  try {
    const rows = await apiListTeams();
    return rows.map((t) => ({
      id:         t.id,
      name:       t.name,
      officeId:   t.officeId,
      leaderId:   t.leaderId,
      leaderName: t.leaderName,
      maxSize:    t.maxSize,
      agentCount: t.agentCount,
      leadCount:  t.leadCount,
    }));
  } catch (error) {
    console.error('[mockData] getTeams failed', error);
    return [];
  }
};

// ---------------------------------------------------------------------------
// Auth (mock)
// ---------------------------------------------------------------------------

export const authLogin = (email, password) => {
  // Match against any locally registered users first.
  const stored = safeStorage.get('chainiq_simulated_users');
  const localUsers = Array.isArray(stored) ? stored : [];
  const localMatch = localUsers.find(
    u => (u.email || '').toLowerCase() === (email || '').toLowerCase() && u.password === password
  );
  if (localMatch) return ok(localMatch);

  // Otherwise match against demo leads.
  const lead = readAdminLeads().find(
    l => (l.email || '').toLowerCase() === (email || '').toLowerCase()
      && (l.clientPassword || 'password123') === password
  );
  if (lead) {
    return ok({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      status: lead.accountStatus || 'active',
      kycStatus: lead.kycStatus || 'Verified',
      balances: lead.balances || DEMO_BALANCES,
    });
  }

  // Permissive demo login: accept anything so the template is easy to explore.
  return ok({
    id: 'demo-user',
    name: email ? email.split('@')[0] : 'Demo User',
    email: email || 'demo@example.com',
    status: 'active',
    kycStatus: 'Verified',
    balances: DEMO_BALANCES,
  });
};

export const authRegister = (name, email, password) => ok({
  id: `local-${Date.now()}`,
  name,
  email,
  password,
  status: 'active',
  kycStatus: 'Not Submitted',
  lastLogin: new Date().toISOString(),
  balances: { btc: 0, eth: 0, usd: 0 },
  registeredDate: new Date().toISOString().split('T')[0],
});

export const changeAccountPassword = (_userId, _currentPassword, _newPassword) =>
  ok({ success: true });

// ---------------------------------------------------------------------------
// Mutations (no-op stubs — there is no backend yet)
// ---------------------------------------------------------------------------

export const updateStaffUser  = (_userId, updates) => ok({ ...updates });
export const createCard       = (cardData)         => ok({ ...cardData, id: `card-${Date.now()}` });
export const updateCard       = (cardId, updates)  => ok({ id: cardId, ...updates });
export const deleteCard       = (_cardId)          => ok({ success: true });
export const updateTransaction = (txnId, updates)  => ok({ id: txnId, ...updates });

export const updateLead       = (leadId, updates) => ok({ id: leadId, ...updates });
export const deleteLead       = (_leadId)         => ok({ success: true });

export const requestCard      = (userId, cardDetails) => ok({ id: `req-${Date.now()}`, userId, cardDetails, status: 'pending' });
export const deposit          = (userId, asset, amount, fee = '0') => ok({ id: `dep-${Date.now()}`, userId, asset, amount, fee, status: 'Completed' });
export const withdraw         = (userId, asset, amount, address, fee = '0') => ok({ id: `wd-${Date.now()}`, userId, asset, amount, address, fee, status: 'Pending' });

export const updateUserSettings = (userId, settings) => ok({ userId, ...settings });

export const bulkImportLeads  = (leads) => ok({ success: true, created: Array.isArray(leads) ? leads.length : 0 });
export const bulkAssignLeads  = (_leadIds, _agentId, _officeId, _teamId) => ok({ success: true });
// NOTE: createOfficeApi / createTeamApi / createStaffUser have been removed.
// Office/team/staff creation now goes through adminApi.js (createOffice,
// createTeam, createAgentApi) which talks to the real backend.
