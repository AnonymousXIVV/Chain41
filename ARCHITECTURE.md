# Chain-IQ — System Architecture

**Audience:** engineers wiring the React frontends to the PHP/SQLite backend.
**Status:** target architecture (frontends in place, backend not yet wired).
**Non-negotiable rule:** the User UI and Admin UI remain **two separate React applications** at every layer (bundle, CSS, state, auth, route, API namespace). They share **only** the SQLite database, and only through the PHP gatekeeper.

---

## 1. Goals & Non-Goals

### Goals
1. The client-facing wallet looks and behaves like a modern crypto bank.
2. Every balance, card, transaction, and KYC state on the client side is set by an admin — no live blockchain, no clearing house, no third-party APIs writing into the system.
3. A single source of truth (SQLite) so an admin edit is reflected in the client UI on the next request.
4. A four-tier admin hierarchy (Super Admin → Office Manager → Team Leader → Agent) with strict data siloing.
5. Lightweight deployment — runs on commodity PHP hosting with one DB file.

### Non-Goals
- Real on-chain settlement, third-party banking integrations, or live market execution.
- A unified front-end shell. The two UIs stay independent SPAs.
- A general-purpose admin framework. The admin app is purpose-built for this CRM.

---

## 2. The Inviolable Separation Rule

The User UI and Admin UI must remain independent at all of these layers:

| Layer | Separation rule |
|---|---|
| **React bundle** | Each UI is lazy-loaded from `src/App.js`. Visiting `/` never downloads admin JS/CSS, and visiting `/admin/*` never downloads user JS/CSS. |
| **CSS** | User styles live under `src/user/` (and only its files import them). Admin styles live in `src/admin-app/admin.css` (imported only inside the admin app), every selector prefixed `aax-` and scoped under `.aax-admin-app`. No global selectors except CSS variables. |
| **State / context** | User state in `src/user/contexts/DataContext.js`. Admin state in `src/admin-app/shared.jsx`. No shared React context. |
| **Code imports** | `src/user/**` cannot import from `src/admin-app/**` and vice versa. CI/lint should enforce this (see §11). |
| **Authentication** | Two distinct JWT audiences: `aud="client"` and `aud="admin"`. A client token cannot call admin endpoints; an admin token cannot call client endpoints (admin acts on a client through admin-only endpoints). |
| **API surface** | Two URL namespaces: `/api/client/*` and `/api/admin/*`. PHP middleware rejects audience mismatches. |
| **Data path** | The two UIs may read/write the same SQLite rows, but **only** via the gatekeeper. They never share an in-memory store. |

What they **may** share:
- The single SQLite database file (this is the whole point of the design).
- React, React Router, and the Tailwind base layer (framework-level only).
- The PHP runtime and its shared utilities (DB connection, JWT, audit logger).

---

## 3. Stack

| Concern | Technology |
|---|---|
| User UI | React 19 (CRA) at `/` — `src/user/` |
| Admin UI | React 19 (CRA) at `/admin/*` — `src/admin-app/` |
| Routing | React Router v7, lazy-loaded routes in `src/App.js` |
| Backend | PHP 8.x (no framework) under `api/` |
| DB | SQLite3 via PHP PDO with prepared statements |
| Auth | JWT in `httpOnly` cookies (preferred) or `localStorage` (fallback) |
| File uploads | PHP `move_uploaded_file` into a non-public `storage/uploads/` directory; served via authenticated PHP, never directly by the web server |
| Hashing | `password_hash()` / `password_verify()` (Argon2id where available) |
| Transport | JSON over HTTPS |

---

## 4. Repository Layout (target)

```
chain-iq/
├── src/                          ← React source (current)
│   ├── App.js                    ← lazy-loads user + admin
│   ├── api.js                    ← user-side fetch wrapper (replaces mock)
│   ├── user/                     ← User UI (untouched separation)
│   └── admin-app/                ← Admin UI (untouched separation)
│       └── data/mockData.js      ← admin-side fetch wrapper (replaces mock)
├── api/                          ← PHP backend (new)
│   ├── public/                   ← web root: only this is served
│   │   └── index.php             ← single front controller / router
│   ├── src/
│   │   ├── Bootstrap.php         ← env, DB, error handling
│   │   ├── Db.php                ← PDO singleton
│   │   ├── Jwt.php               ← issue + verify, audience-aware
│   │   ├── AuditLog.php          ← write-only audit trail
│   │   ├── Middleware/
│   │   │   ├── RequireClient.php ← aud="client"
│   │   │   ├── RequireAdmin.php  ← aud="admin", optional role check
│   │   │   └── RateLimit.php
│   │   ├── Routes/
│   │   │   ├── client/           ← user-facing endpoints
│   │   │   │   ├── auth.php
│   │   │   │   ├── me.php
│   │   │   │   ├── balances.php
│   │   │   │   ├── cards.php
│   │   │   │   ├── transactions.php
│   │   │   │   ├── kyc.php
│   │   │   │   └── messages.php
│   │   │   └── admin/            ← CRM endpoints
│   │   │       ├── auth.php
│   │   │       ├── users.php
│   │   │       ├── balances.php
│   │   │       ├── cards.php
│   │   │       ├── transactions.php
│   │   │       ├── kyc.php
│   │   │       ├── leads.php
│   │   │       ├── offices.php
│   │   │       ├── teams.php
│   │   │       ├── staff.php
│   │   │       └── audit.php
│   │   └── Lib/                  ← Money, Validation, etc.
│   └── migrations/               ← versioned .sql files
├── storage/                      ← outside web root
│   ├── app.db                    ← the SQLite file
│   └── uploads/                  ← KYC docs, served by PHP only
└── ARCHITECTURE.md
```

---

## 5. API Namespacing

Two namespaces, mounted at the same PHP front controller, dispatched by URL prefix:

| Namespace | Purpose | Token audience required |
|---|---|---|
| `POST /api/client/auth/login` | client logs in | none → issues `client` |
| `GET  /api/client/me` | current client profile | `client` |
| `GET  /api/client/balances` | own balances only | `client` |
| `GET  /api/client/cards` | own card only | `client` |
| `GET  /api/client/transactions` | own ledger only | `client` |
| `POST /api/client/cards/{id}/freeze` | client-allowed actions | `client` |
| `POST /api/client/kyc` | upload KYC docs | `client` |
| `GET/POST /api/client/messages` | client ↔ assigned agent | `client` |
| `POST /api/admin/auth/login` | staff logs in | none → issues `admin` (with `role`) |
| `GET  /api/admin/users` | list/scope per role | `admin` (any role) |
| `POST /api/admin/users/{id}/balances` | inject balance + ledger row | `admin` (Super Admin or above limit) |
| `POST /api/admin/users/{id}/cards` | issue card | `admin` (Super Admin) |
| `POST /api/admin/users/{id}/kyc/approve` | approve KYC | `admin` (Super Admin) |
| `POST /api/admin/users/{id}/block` | block account | `admin` (Super Admin only — see §7) |
| `POST /api/admin/leads/import` | bulk import leads | `admin` (Super Admin) |
| `POST /api/admin/offices` / `teams` / `staff` | org CRUD | `admin` (Super Admin) |
| `GET  /api/admin/audit` | read audit log | `admin` (Super Admin) |

**Why split namespaces?** Even if the JWT is leaked, the namespace + audience check ensures a client token can never call an admin endpoint, period. It also makes route ownership obvious (each file is one role's surface).

---

## 6. Authentication Model

### Token shape (claims)
```json
{
  "sub": "u_4711",            // user or admin id
  "aud": "client",            // or "admin"
  "role": "Super Admin",      // only for admin tokens
  "office_id": "of_2",        // only for admin tokens
  "team_id":  "tm_8",         // only for admin tokens (null for SA/OM)
  "iat": 1700000000,
  "exp": 1700003600,
  "jti": "…"                  // for revocation
}
```

### Storage
- **Preferred:** `httpOnly`, `Secure`, `SameSite=Lax` cookies, one per audience name (`ciq_client_jwt`, `ciq_admin_jwt`). Same browser can hold both simultaneously without leaking either to the other UI.
- **Fallback (dev):** `localStorage`, with the React app reading the right key per UI.

### Verification
Every PHP route is wrapped by middleware that:
1. Reads the cookie for the namespace it serves (client routes read `ciq_client_jwt`, admin routes read `ciq_admin_jwt`).
2. Validates signature, expiry, audience.
3. Loads the user/admin row, ensures `status='Active'`.
4. Attaches identity to the request context.

A failure returns **401** (not 403) to make tokenless probing cheap to detect in logs.

---

## 7. Authorization Matrix

Roles: `SUPER_ADMIN`, `OFFICE_MANAGER`, `TEAM_LEADER`, `AGENT`.

| Action | SA | OM | TL | Agent |
|---|---|---|---|---|
| Create office / team / staff | ✓ | — | — | — |
| Move agent between teams | ✓ | ✓ (own office) | — | — |
| Import leads | ✓ | — | — | — |
| Assign leads to TL | ✓ | ✓ (own office) | — | — |
| Assign leads to Agent | ✓ | ✓ | ✓ (own team) | — |
| View leads | ✓ (all) | ✓ (own office) | ✓ (own team) | ✓ (own `agent_id` only) |
| Update lead notes / status | ✓ | ✓ | ✓ | ✓ (own only) |
| Inject balance | ✓ | ✓ (≤ limit) | — | — |
| Issue / revoke card | ✓ | — | — | — |
| Approve KYC | ✓ | ✓ | — | — |
| Block / Suspend client | ✓ | ✓ | — | — |
| **Reverse Block / Revoke** | ✓ | — | — | — |
| Read audit log | ✓ | — | — | — |
| Read agent ↔ client chat | ✓ | ✓ | ✓ (own team) | ✓ (own only) |

The matrix is enforced **in PHP**, not in React. The admin UI hides forbidden controls for UX, but never relies on hiding for security.

---

## 8. Data Model (SQLite)

Conventions: `id TEXT PRIMARY KEY` (ULID-like string), `created_at`/`updated_at` as ISO-8601 strings, foreign keys ON, money stored as `INTEGER` minor units (cents/satoshis) — never floats.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE offices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  office_id TEXT NOT NULL REFERENCES offices(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (office_id, name)
);

CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Super Admin','Office Manager','Team Leader','Agent')),
  office_id TEXT REFERENCES offices(id) ON DELETE SET NULL,
  team_id   TEXT REFERENCES teams(id)   ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Suspended','Disabled')),
  last_login_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE users (                         -- the "clients"
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  country TEXT,
  password_hash TEXT,                         -- nullable until first activation
  kyc_status TEXT NOT NULL DEFAULT 'Not Submitted'
            CHECK (kyc_status IN ('Not Submitted','Under Review','Failed','Approved')),
  status TEXT NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active','Suspended','Blocked')),
  agent_id TEXT REFERENCES admins(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_users_agent ON users(agent_id);
CREATE INDEX idx_users_kyc   ON users(kyc_status);

CREATE TABLE balances (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  fiat_minor    INTEGER NOT NULL DEFAULT 0,    -- cents
  fiat_currency TEXT    NOT NULL DEFAULT 'USD',
  btc_sat       INTEGER NOT NULL DEFAULT 0,
  eth_wei_e9    INTEGER NOT NULL DEFAULT 0,    -- gwei to fit in INTEGER
  usdt_minor    INTEGER NOT NULL DEFAULT 0,
  card_minor    INTEGER NOT NULL DEFAULT 0,
  updated_at    TEXT NOT NULL
);

CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, -- one-card rule
  type TEXT NOT NULL CHECK (type IN ('Premium','Gold','Platinum')),
  pin_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active','Frozen','Blocked')),
  issued_by TEXT NOT NULL REFERENCES admins(id),
  issued_at TEXT NOT NULL
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                          -- 'Deposit','Withdraw','Card Top-Up','Trade','Adjustment'
  asset TEXT NOT NULL,                         -- 'USD','BTC','ETH','USDT','CARD'
  amount_minor INTEGER NOT NULL,               -- signed
  description TEXT,
  status TEXT NOT NULL DEFAULT 'Completed'
        CHECK (status IN ('Pending','Completed','Failed','Reversed')),
  created_by TEXT REFERENCES admins(id),       -- which admin injected
  created_at TEXT NOT NULL
);
CREATE INDEX idx_tx_user_time ON transactions(user_id, created_at DESC);

CREATE TABLE kyc_documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                          -- 'ID_FRONT','ID_BACK','SELFIE','POA'
  storage_path TEXT NOT NULL,                  -- path inside storage/uploads/
  uploaded_at TEXT NOT NULL,
  reviewed_by TEXT REFERENCES admins(id),
  reviewed_at TEXT,
  decision TEXT CHECK (decision IN ('Approved','Failed'))
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id TEXT REFERENCES admins(id),
  sender TEXT NOT NULL CHECK (sender IN ('client','agent')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_msg_user_time ON messages(user_id, created_at);

CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  actor_admin_id TEXT REFERENCES admins(id),
  actor_role TEXT,
  target_user_id TEXT,
  target_admin_id TEXT,
  action TEXT NOT NULL,                        -- 'BALANCE_INJECT','CARD_ISSUE','KYC_APPROVE','BLOCK',...
  before_json TEXT,
  after_json  TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_audit_time ON audit_log(created_at DESC);
```

**Why these choices**
- `cards.user_id UNIQUE` is the database enforcing the one-card rule, not application code.
- Money in INTEGER minor units removes floating-point error.
- `agent_id` directly on `users` is what makes the silo query trivial: `WHERE agent_id = :me`.
- `audit_log` is append-only; no `UPDATE` or `DELETE` policy in code.

---

## 9. Critical Workflows

### 9.1 Admin injects a balance (the "Invisible Hand")
```
Admin UI         →  POST /api/admin/users/{id}/balances     (admin JWT)
PHP middleware   →  verify aud=admin, role allowed, target user exists
PHP handler      →  BEGIN
                    UPDATE balances SET fiat_minor = fiat_minor + :delta WHERE user_id=:id;
                    INSERT INTO transactions(...) VALUES(...);  -- the "story" row
                    INSERT INTO audit_log(...) VALUES(...);
                    COMMIT
                 →  return new balance + new tx
User UI (next request) → GET /api/client/balances → sees new value
                       → GET /api/client/transactions → sees the new ledger row
```
The balance and the transaction are written in **one SQL transaction**. There is no path that updates the balance without also writing the ledger and audit rows.

### 9.2 Card issuance (KYC-gated, one-card rule)
```
1. Client uploads docs   → POST /api/client/kyc        (client JWT)
2. SA/OM reviews          → POST /api/admin/users/{id}/kyc/approve
3. Client requests card   → POST /api/client/cards/apply  (returns 409 if kyc_status != 'Approved')
4. SA issues               → POST /api/admin/users/{id}/cards
                              INSERT INTO cards(...)  -- UNIQUE constraint fails if a card already exists
                              audit row
5. Upgrade flow           → POST /api/admin/users/{id}/cards/upgrade
                              DELETE existing card row, INSERT new tier  (single tx)
```

### 9.3 Lead siloing
Every admin-side list query is parameterized by the caller's role:
```
SA   → SELECT ... FROM users
OM   → SELECT ... FROM users WHERE agent_id IN (SELECT id FROM admins WHERE office_id = :me_office)
TL   → SELECT ... FROM users WHERE agent_id IN (SELECT id FROM admins WHERE team_id   = :me_team)
Agent→ SELECT ... FROM users WHERE agent_id = :me
```
This is implemented as a single `scopedUsersQuery($actor)` helper in PHP so no admin endpoint can forget to apply it.

### 9.4 Reversing a Block (Super Admin only)
The `block` and `unblock` endpoints are split:
- `POST /api/admin/users/{id}/block` accepts SA + OM.
- `POST /api/admin/users/{id}/unblock` accepts **only SA**.
The frontend hides the unblock button for non-SA, but the PHP check is the source of truth.

---

## 10. Audit & Logging

- Every write endpoint in `/api/admin/*` calls `AuditLog::record($actor, $action, $before, $after, $target)` inside the same DB transaction as the write. If the audit insert fails, the whole transaction rolls back.
- `before_json` / `after_json` capture only the fields that changed (not whole rows) to keep the table small.
- `GET /api/admin/audit` is paginated, filterable by actor, target, action, date range. Super Admin only.
- Client-side actions (login, password change, freeze own card) are also recorded with `actor_admin_id = NULL` and `target_user_id = self`.

---

## 11. Wiring Approach (without merging the UIs)

The point of this section: how do we go from "two SPAs with mock data" to "two SPAs talking to a shared backend" **without** ever blurring the line between them?

### Phase 0 — Lock the boundary (no functional change)
- Add an ESLint rule (or `dependency-cruiser`) that fails the build if any file in `src/user/**` imports from `src/admin-app/**` or vice versa.
- Document the two scopes in `replit.md` so future agents don't accidentally cross the line.

### Phase 1 — Stand up the PHP gatekeeper
- Create `api/` exactly as in §4. No business logic yet.
- Front controller dispatches `/api/client/*` → `Routes/client/*`, `/api/admin/*` → `Routes/admin/*`.
- Implement `Db.php`, `Jwt.php`, both middlewares, `AuditLog.php`.
- Apply migration `0001_init.sql` (the schema from §8) into `storage/app.db`.
- Add a single health endpoint `GET /api/health` that returns `{ ok: true, schema_version }`.
- Configure the workflow / proxy so `/api/*` from the React dev server reaches PHP.

### Phase 2 — Replace the user mock layer
- `src/api.js` keeps its **public function signatures** (the user UI already uses them) but replaces the bodies with `fetch('/api/client/...')` calls.
- Add `src/user/auth.js` for the client login flow (POST `/api/client/auth/login`, store cookie, redirect).
- The user UI sees no other change.

### Phase 3 — Replace the admin mock layer
- `src/admin-app/data/mockData.js` keeps its **public function signatures** (the admin UI already uses them) but replaces the bodies with `fetch('/api/admin/...')` calls.
- Add `src/admin-app/auth.js` for the staff login flow (POST `/api/admin/auth/login`, store cookie, redirect to role landing).
- The admin UI sees no other change.

### Phase 4 — Wire the workflows
- For each workflow in §9, build the endpoint, write a PHP-level test (`tests/` with raw `curl` or a tiny test runner), then connect the React form/handler.

### Phase 5 — Hardening
- Move JWT into `httpOnly` cookies (was localStorage in dev).
- Turn on CSRF tokens for cookie-based POSTs.
- Add `RateLimit` middleware on auth + KYC upload routes.
- Snapshot the audit table to an off-DB log (file or syslog) on a daily cron.

### What this approach **does not** do
- It does not introduce a shared React layout, a shared header, or a shared "switch UI" link — that would couple the two apps.
- It does not put admin endpoints inside `/api/client/*` "for convenience" — namespaces stay split.
- It does not let admin tokens read client endpoints. If an admin needs to see what a client sees, the admin endpoint returns the same payload shape; impersonation is never a token swap.

---

## 12. Configuration & Secrets

| Name | Where | Purpose |
|---|---|---|
| `JWT_SECRET` | env / `.env` outside web root | HS256 signing |
| `JWT_TTL_CLIENT` | env (default 3600s) | client token lifetime |
| `JWT_TTL_ADMIN`  | env (default 1800s) | admin token lifetime |
| `DB_PATH` | env (default `storage/app.db`) | SQLite file path |
| `UPLOAD_DIR` | env (default `storage/uploads`) | KYC docs |
| `ALLOWED_ORIGIN` | env | CORS for the React dev server |

Secrets are never read from `localStorage` and never embedded in the React bundle.

---

## 13. Deployment

- Static React build (`build/`) served by any static host (or by PHP's front controller as a fallback).
- PHP under `api/public/` served by Apache/nginx + PHP-FPM, or by `php -S` for dev.
- `storage/` mounted as a writable volume **outside** the web root.
- HTTPS terminates at the proxy; the app assumes `Secure` cookies.
- Rolling SQLite backups: `sqlite3 app.db ".backup 'backup-YYYYMMDD.db'"` on cron.

---

## 14. Glossary

- **Managed Simulation** — the design pattern where the client UI shows financial data that is entirely produced by admin actions, not by external systems.
- **Invisible Hand** — the Super Admin role; the only actor that can fully shape what a client sees.
- **Silo** — the row-level scoping that ensures an Agent can only see clients where `agent_id = self`.
- **Story row** — a `transactions` row written alongside a balance change so the client UI can explain the new balance.
- **Audience (JWT)** — `client` or `admin`; selects which API namespace a token is allowed to call.
