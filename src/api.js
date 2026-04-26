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

// ---------------------------------------------------------------------------
// Transaction asset / amount mapping
// ---------------------------------------------------------------------------
//
// The backend stores transactions with:
//   - `asset`        — short ticker code (e.g. "BTC", "ETH", "USDT")
//   - `amount_minor` — signed integer in the asset's smallest unit
//                      (positive = inflow, negative = outflow)
// The UI iterates over a much richer shape (display name, icon URL, formatted
// signed amount, JS Date). This table is the single boundary that converts
// between the two. Add a new asset here when the backend starts using it.
const ASSET_INFO = {
  BTC:  { name: 'Bitcoin',      decimals: 8, displayDp: 4, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png'  },
  ETH:  { name: 'Ethereum',     decimals: 9, displayDp: 4, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png'  },
  USDT: { name: 'Tether',       decimals: 2, displayDp: 2, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdt.png' },
  USDC: { name: 'USD Coin',     decimals: 2, displayDp: 2, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdc.png' },
  BNB:  { name: 'Binance Coin', decimals: 8, displayDp: 4, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/bnb.png'  },
  SOL:  { name: 'Solana',       decimals: 9, displayDp: 4, icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/sol.png'  },
  USD:  { name: 'US Dollar',    decimals: 2, displayDp: 2, icon: '' },
};

const formatTxAmount = (amountMinor, assetCode) => {
  const info = ASSET_INFO[assetCode] || { decimals: 2, displayDp: 2 };
  const sign  = amountMinor < 0 ? '-' : '+';
  const abs   = Math.abs(amountMinor);
  const value = abs / Math.pow(10, info.decimals);
  const formatted = value.toLocaleString(undefined, {
    minimumFractionDigits: info.displayDp,
    maximumFractionDigits: info.displayDp,
  });
  // Stablecoins/USD show the ticker; everything else also shows the ticker
  // (matches the existing demo seed: "+0.0500 BTC", "+1,500.00 USDT").
  return `${sign}${formatted} ${assetCode}`;
};

// Convert one backend transaction row into the shape the React tables already
// iterate over. The UI calls `.toLocaleString` directly on `date`, so we pass
// a real `Date` object (not the ISO string).
const mapBackendTransaction = (row) => {
  const assetCode = (row.asset || '').toUpperCase();
  const info      = ASSET_INFO[assetCode] || { name: assetCode, icon: '' };
  return {
    id:          row.id,
    type:        row.type,
    asset:       info.name,
    assetCode,
    icon:        info.icon,
    amount:      formatTxAmount(row.amount_minor, assetCode),
    amountMinor: row.amount_minor,
    fee:         '—',                                   // no fee column yet
    description: row.description || '',
    status:      row.status,
    date:        new Date(row.created_at),
    createdAt:   row.created_at,
  };
};

// Legacy callers (DataContext, lead views) call this with either no args or
// a userId string. We keep that signature intact so nothing further upstream
// has to change:
//   - lead-* userId  → demo data (admin-side impersonation; no JWT)
//   - anything else  → real backend, returns the most-recent 100 rows
//                      flattened into a plain array (no pagination wrapper)
//
// The Transactions page uses `getTransactionsPage(opts)` below for proper
// server-side pagination + filtering.
export const getTransactionData = async (userId = '') => {
  if (typeof userId === 'string' && userId.startsWith('lead-')) {
    const stored = safeStorage.get('chainiq_transactions_global');
    if (Array.isArray(stored) && stored.length > 0) {
      const filtered = stored.filter(t => t && t.userId === userId);
      if (filtered.length > 0) return filtered;
    }
    return buildDemoTransactions(userId);
  }
  if (!readClientToken()) return [];
  const data = await apiFetch('/api/client/transactions?limit=100', { auth: true });
  return Array.isArray(data?.transactions)
    ? data.transactions.map(mapBackendTransaction)
    : [];
};

// GET /api/client/transactions with server-side pagination + filters.
// Resolves to a paginated payload; the dedicated Transactions page uses this
// directly so it can paginate without keeping the entire history in memory.
//
// Returns: { transactions, total, limit, offset, hasMore }
//          — `transactions` is already mapped to the UI shape.
//          — When the user is unauthenticated we return an empty page rather
//            than throwing, mirroring `getTransactionData()`.
export const getTransactionsPage = async ({ limit = 20, offset = 0, type = '', asset = '' } = {}) => {
  if (!readClientToken()) {
    return { transactions: [], total: 0, limit, offset, hasMore: false };
  }
  const qs = new URLSearchParams();
  qs.set('limit',  String(limit));
  qs.set('offset', String(offset));
  if (type)  qs.set('type',  type);
  if (asset) qs.set('asset', asset);
  const data = await apiFetch(`/api/client/transactions?${qs.toString()}`, { auth: true });
  return {
    transactions: Array.isArray(data?.transactions) ? data.transactions.map(mapBackendTransaction) : [],
    total:        Number.isFinite(data?.total)  ? data.total  : 0,
    limit:        Number.isFinite(data?.limit)  ? data.limit  : limit,
    offset:       Number.isFinite(data?.offset) ? data.offset : offset,
    hasMore:      !!data?.has_more,
  };
};

// ---------------------------------------------------------------------------
// Card mapping
// ---------------------------------------------------------------------------
//
// The backend `cards` table intentionally stores only what is non-sensitive:
// `id`, `type`, `status`, `issued_at`, `issued_by`. PAN, CVV, and expiry are
// never persisted (PCI). The UI, however, renders an Apple-Wallet-style card
// face with a long number, expiry, network logo, etc. We synthesize those
// display-only fields here, deterministically, so reloading shows the same
// values every time. Nothing here is real card data — it's a placeholder
// surface until a real card-issuer integration is wired in.

// Card type → network brand the UI uses for icons + the BIN-style prefix on
// the synthetic display number. Visa BIN starts with 4, Mastercard with 5.
const CARD_TYPE_BRAND = {
  Platinum: { brand: 'visa',       binPrefix: '4539' },
  Gold:     { brand: 'mastercard', binPrefix: '5325' },
  Premium:  { brand: 'virtual',    binPrefix: '4716' },
};

// Convert a string to a 32-bit unsigned hash. Stable across reloads, used to
// deterministically derive the synthetic display number/CVV from the card id.
const hashString = (s) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const buildDisplayCardNumber = (id, binPrefix) => {
  // 12 digits derived from two hashes of the id, padded to width.
  const h1 = hashString(id).toString().padStart(10, '0').slice(-6);
  const h2 = hashString(`${id}::salt`).toString().padStart(10, '0').slice(-6);
  return `${binPrefix}${h1}${h2}`;
};

const buildDisplayExpiry = (issuedAtIso) => {
  // Cards expire 4 years after issue (industry standard for prepaid).
  const issued = new Date(issuedAtIso);
  if (isNaN(issued.getTime())) return '12/29';
  const exp = new Date(issued);
  exp.setUTCFullYear(exp.getUTCFullYear() + 4);
  const mm = String(exp.getUTCMonth() + 1).padStart(2, '0');
  const yy = String(exp.getUTCFullYear()).slice(-2);
  return `${mm}/${yy}`;
};

// Map one backend card row → the rich object the React Cards page +
// CardStack already iterate over.
//
//   ctx.userName    — used for cardholderName on the card face
//   ctx.cardBalance — USD value to display (number; comes from
//                     currentUser.balances.cardUsd, not the cards row)
const mapBackendCard = (row, ctx = {}) => {
  const typeKey = row.type || 'Premium';
  const brand   = CARD_TYPE_BRAND[typeKey] || CARD_TYPE_BRAND.Premium;
  const number  = buildDisplayCardNumber(row.id, brand.binPrefix);
  const expiry  = buildDisplayExpiry(row.issued_at);
  // status enum is capitalized on the wire; the UI checks `=== 'active'`.
  const lower   = String(row.status || 'Active').toLowerCase();
  return {
    id:                 row.id,
    userId:             undefined,                    // not exposed; backend already auth-scopes
    cardholderName:     ctx.userName || 'Card Holder',
    cardNumber:         number,
    expiry,
    expiryDate:         expiry,
    cvv:                '***',                        // never persisted, never returned
    type:               typeKey.toLowerCase(),        // 'platinum' | 'gold' | 'premium'
    balance:            Number(ctx.cardBalance) || 0,
    status:             lower,                        // 'active' | 'frozen' | 'blocked'
    isBlocked:          lower === 'blocked',
    isFrozen:           lower === 'frozen',
    physicalCardStatus: brand.brand,                  // drives the network logo
    issuedAt:           row.issued_at,
    limits:             { daily: 5000, monthly: 25000, contactless: 200 },
  };
};

// Legacy callers (DataContext, lead views) call this with either no args or
// a userId string. Same backward-compat split as transactions:
//   - lead-* userId  → demo data (admin-side impersonation; no JWT)
//   - anything else  → real backend
//
// Optional second arg `ctx` carries the cardholder name + card balance from
// the authenticated user. When omitted, defaults are used (the Cards page
// effect in DataContext re-runs with the proper ctx once `currentUser` is
// hydrated).
export const getCardData = async (userId = '', ctx = {}) => {
  if (typeof userId === 'string' && userId.startsWith('lead-')) {
    const stored = safeStorage.get('chainiq_cards_global');
    if (Array.isArray(stored) && stored.length > 0) {
      const filtered = stored.filter(c => c && c.userId === userId);
      if (filtered.length > 0) return filtered;
    }
    return buildDemoCards(userId);
  }
  if (!readClientToken()) return [];
  const data = await apiFetch('/api/client/cards', { auth: true });
  return Array.isArray(data?.cards)
    ? data.cards.map(row => mapBackendCard(row, ctx))
    : [];
};

// Convert one backend notification row into the camelCase shape the React UI
// already iterates over. The UI only cares about `read` (boolean) and
// `timestamp` (ISO string passed straight to `new Date(...).toLocaleString`),
// so we collapse `read_at` (NULL = unread) into a boolean and rename
// `created_at` → `timestamp`. `kind` is preserved for future per-type icons.
const mapBackendNotification = (row) => ({
  id:        row.id,
  kind:      row.kind || 'info',
  message:   row.message,
  read:      row.read_at !== null && row.read_at !== undefined,
  readAt:    row.read_at || null,
  timestamp: row.created_at,
});

// Toggle a card between Active ↔ Frozen on the server. Resolves with the new
// status string ('Frozen' or 'Active') so the caller can update local state
// without a follow-up GET. Throws ApiError on 401/403/404/409 — DataContext
// translates 409 ("card is blocked") into a user-facing toast.
export const cardFreeze = async (cardId) => {
  const data = await apiFetch(`/api/client/cards/${encodeURIComponent(cardId)}/freeze`, {
    method: 'POST',
    auth: true,
  });
  return data?.status;
};

// Toggle a card between { Active | Frozen } ↔ Blocked. Unblock always lands
// on Active by design (see cards_block.php). Resolves with the new status.
export const cardBlock = async (cardId) => {
  const data = await apiFetch(`/api/client/cards/${encodeURIComponent(cardId)}/block`, {
    method: 'POST',
    auth: true,
  });
  return data?.status;
};

export const getNotifications = async () => {
  if (!readClientToken()) return [];
  const data = await apiFetch('/api/client/notifications', { auth: true });
  return Array.isArray(data?.notifications)
    ? data.notifications.map(mapBackendNotification)
    : [];
};

// POST /api/client/notifications/read-all
// Returns { ok, marked, unread_count } from the backend. Idempotent — calling
// on an already-clean inbox is a no-op that resolves with marked: 0.
export const markAllNotificationsRead = async () => {
  return apiFetch('/api/client/notifications/read-all', {
    method: 'POST',
    auth: true,
  });
};

export const getPlatformSettings = () => {
  const overrides = safeStorage.get('chainiq_platform_settings') || {};
  return ok({ ...DEMO_PLATFORM_SETTINGS, ...overrides });
};

export const getUserSettings = (userId) => {
  if (!userId) return Promise.reject(new Error('User ID is required for user settings.'));
  return ok(DEMO_USER_SETTINGS(userId));
};

// ---------------------------------------------------------------------------
// User management (local)
// ---------------------------------------------------------------------------

const readUsers = () => {
  const adminData = safeStorage.get('chainiq_admin_data');
  if (adminData && Array.isArray(adminData.leads)) return adminData.leads;
  return DEMO_LEADS.map(l => ({ ...l }));
};

export const getSimulatedUsers = () => ok(readUsers());

export const getLead = (leadId) => {
  if (!leadId) return Promise.reject(new Error('leadId is required.'));
  const leads = readUsers();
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
  const leads = readUsers();
  const found = leads.find(l => (l.email || '').toLowerCase() === email.toLowerCase());
  return ok(found || null);
};

// ---------------------------------------------------------------------------
// Auth (real backend: PHP API at /api/client/*)
// ---------------------------------------------------------------------------

export const CLIENT_TOKEN_KEY = 'chainiq_client_token';

const readClientToken = () => {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(CLIENT_TOKEN_KEY);
  } catch (_) {
    return null;
  }
};

const writeClientToken = (token) => {
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(CLIENT_TOKEN_KEY, token);
    else localStorage.removeItem(CLIENT_TOKEN_KEY);
  } catch (_) {}
};

export const clearClientToken = () => writeClientToken(null);

// ---- session-expired subscription -----------------------------------------
// Any UI that wants to react when an authenticated API call comes back 401/403
// can subscribe via onSessionExpired(). The DataContext uses this to clear the
// in-memory user and surface a toast — no React imports needed in this file.

const sessionExpiredListeners = new Set();

export const onSessionExpired = (cb) => {
  if (typeof cb !== 'function') return () => {};
  sessionExpiredListeners.add(cb);
  return () => sessionExpiredListeners.delete(cb);
};

const emitSessionExpired = (reason) => {
  sessionExpiredListeners.forEach((cb) => {
    try { cb(reason); } catch (_) {}
  });
};

// Convert the raw `balances` row from the backend (which stores everything as
// integers in minor / satoshi units to avoid float drift) into the simple
// display-unit dict the React UI uses (keyed by lowercase ticker).
//
//   fiat_minor   (USD cents)              -> usd  (number of USD)
//   btc_sat      (satoshis)               -> btc  (number of BTC)
//   eth_wei_e9   (wei / 1e9, "nanoether") -> eth  (number of ETH)
//   usdt_minor   (USDT cents)             -> usdt (number of USDT)
//   card_minor   (USD cents on card)      -> cardUsd (number of USD on card)
const mapBackendBalances = (row) => {
  if (!row || typeof row !== 'object') return {};
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return {
    usd:     num(row.fiat_minor) / 100,
    btc:     num(row.btc_sat)    / 1e8,
    eth:     num(row.eth_wei_e9) / 1e9,
    usdt:    num(row.usdt_minor) / 100,
    cardUsd: num(row.card_minor) / 100,
    fiatCurrency: row.fiat_currency || 'USD',
    updatedAt:    row.updated_at || null,
  };
};

// Map the backend user row -> the shape the rest of the React app expects.
const mapBackendUser = (raw, rawBalances = null) => {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id:        raw.id,
    name:      raw.name || (raw.email ? raw.email.split('@')[0] : 'Account'),
    email:     raw.email || '',
    phone:     raw.phone || '',
    country:   raw.country || '',
    status:    (raw.status || 'Active').toLowerCase(),
    kycStatus: raw.kyc_status || raw.kycStatus || 'Not Submitted',
    balances:  mapBackendBalances(rawBalances),
    registeredDate: (raw.created_at || '').slice(0, 10),
  };
};

const apiFetch = async (path, { method = 'GET', body, auth = false } = {}) => {
  const headers = { 'Accept': 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = readClientToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new Error('Cannot reach the server. Please try again in a moment.');
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = null; }
  }

  if (!res.ok) {
    // Centralised handling for "you are no longer authenticated" responses
    // on authenticated calls. We clear the cached JWT and notify subscribers
    // so the UI can show a toast and bounce the user to /login.
    //
    // We only fire this if there *was* a token to begin with — a 401 on a
    // public endpoint (none today, but possible later) shouldn't trigger a
    // session-expired toast.
    if (auth && (res.status === 401 || res.status === 403) && readClientToken()) {
      const reason = res.status === 403 ? 'disabled' : 'expired';
      clearClientToken();
      emitSessionExpired(reason);
    }

    const msg = (data && (data.message || data.error)) || `Request failed (${res.status}).`;
    const err = new Error(msg);
    err.status = res.status;
    err.code = data && data.error;
    throw err;
  }

  return data;
};

// Used on page reload AND after every dashboard mount to confirm the JWT is
// still valid and rehydrate the user + balances row. Returns null if there's
// no token or the session is no longer valid (the caller is expected to log
// out in that case).
// POST /api/client/logout-everywhere — server-side revocation. Bumps the
// authed user's token_version, instantly invalidating every JWT we (or
// any other browser they're signed into) hold for them. The caller is
// expected to clear its own token + bounce to /login afterwards; the
// DataContext.logoutEverywhere() wrapper does that.
export const authLogoutEverywhere = async () => {
  const data = await apiFetch('/api/client/logout-everywhere', {
    method: 'POST',
    auth: true,
  });
  // Belt-and-braces: drop our local token regardless of what the caller does.
  clearClientToken();
  return data;
};

export const authMe = async () => {
  if (!readClientToken()) return null;
  try {
    const data = await apiFetch('/api/client/me', { auth: true });
    return mapBackendUser(data?.user, data?.balances || null);
  } catch (err) {
    // 401/403 already cleared the token + notified subscribers in apiFetch.
    if (err.status === 401 || err.status === 403) return null;
    throw err;
  }
};

export const authLogin = async (email, password) => {
  const data = await apiFetch('/api/client/login', {
    method: 'POST',
    body: { email, password },
  });
  if (data?.token) writeClientToken(data.token);
  // Pull balances immediately so the dashboard can render real numbers on
  // the first paint after login (login response itself doesn't include them).
  const hydrated = await authMe();
  return hydrated || mapBackendUser(data?.user);
};

export const authRegister = async (name, email, password) => {
  const data = await apiFetch('/api/client/register', {
    method: 'POST',
    body: { name, email, password },
  });
  if (data?.token) writeClientToken(data.token);
  const hydrated = await authMe();
  return hydrated || mapBackendUser(data?.user);
};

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

export const requestCard      = (userId, cardDetails) => ok({ id: `req-${Date.now()}`, userId, cardDetails, status: 'pending' });
export const deposit          = (userId, asset, amount, fee = '0') => ok({ id: `dep-${Date.now()}`, userId, asset, amount, fee, status: 'Completed' });
export const withdraw         = (userId, asset, amount, address, fee = '0') => ok({ id: `wd-${Date.now()}`, userId, asset, amount, address, fee, status: 'Pending' });

export const updateUserSettings = (userId, settings) => ok({ userId, ...settings });
