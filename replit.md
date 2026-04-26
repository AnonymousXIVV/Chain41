# Chain-IQ Frontend

## Overview
Chain-IQ is a comprehensive web-based platform for cryptocurrency management. It features:
- A user-facing wallet/dashboard for managing crypto assets (BTC, ETH, USDT, etc.), virtual/physical crypto cards, trades, and withdrawals.
- A multi-layered administrative CRM ("Super Admin Panel") for managing leads, agents, team leaders, office managers, audit logs, and performance tracking.

## Tech Stack
- **Framework:** React 19 (Create React App)
- **Routing:** React Router v7
- **Styling:** Tailwind CSS v3 + custom CSS modules
- **State:** React Context API (DataContext, NotificationContext)
- **Icons:** FontAwesome v6
- **Other:** qrcode.react, react-datepicker, react-paginate
- **Package Manager:** npm

## Backend Status
A PHP 8.4 + SQLite backend is being built incrementally in `api/` (see `ARCHITECTURE.md` for the full design). Today the backend has:
- Front controller (`api/public/index.php`) with CORS + JSON helpers
- PDO SQLite connection (`api/src/Db.php`, FK on, WAL)
- Filesystem-driven migration runner (`api/src/Migrate.php`, CLI `api/migrate.php`)
- 10 core tables created by `api/migrations/0001_init.sql` (offices, teams, admins, users, balances, cards, transactions, kyc_documents, messages, audit_log)
- `GET /api/health` — reports schema version + per-table row counts (200 ok, 503 degraded)
- Auth foundation: `Jwt` (HS256, two audiences `client`/`admin`), `Password` (bcrypt cost 12), `Ulid` (Crockford base32), `AuditLog` (append-only)
- `POST /api/admin/login` — verifies against `admins`, rejects disabled accounts, opportunistic rehash, writes success/failure to `audit_log`, issues 8-hour admin JWT
- `Middleware/AuthGuard::requireAdmin()` / `::requireClient()` — extract bearer token across SAPIs, verify signature + audience + expiry, re-load the row from DB on every request (so disabling an account immediately invalidates outstanding tokens)
- `GET /api/admin/me` — returns the current admin (sanitized) for session rehydration on page reload
- `POST /api/client/register` — creates a `users` row + zero-balance `balances` row in one transaction, defaults `kyc_status='Not Submitted'`, returns 24-hour client JWT (201)
- `POST /api/client/login` — verifies against `users`, rejects suspended accounts, opportunistic rehash, returns 24-hour client JWT
- `GET /api/client/me` — returns the current user + their balances row for wallet session rehydration
- CLI `api/seed_admin.php <email> <password> "<name>" [role]` — create or reset an admin row

The React UIs are being wired to the backend one feature at a time. As of April 2026:
- **User auth is live** — `src/api.js` calls `POST /api/client/login`, `POST /api/client/register`, and `GET /api/client/me` for real. The JWT is stored in `localStorage` under `chainiq_client_token`. On page reload `DataContext` calls `authMe()` to revalidate the session against the backend (so disabling the user immediately invalidates outstanding tokens).
- **Dashboard hydration is live** — `Dashboard.js` calls `refreshSession()` on every mount, which re-fetches `GET /api/client/me` and merges the latest `name`, `kycStatus`, and `balances` into `currentUser`. `mapBackendBalances()` in `src/api.js` converts the backend's integer storage units (`btc_sat`, `eth_wei_e9`, `usdt_minor`, `fiat_minor`, `card_minor`) to the display-unit dict the UI expects (`btc`, `eth`, `usdt`, `usd`, `cardUsd`). Login + register also call `/me` immediately so the first paint after sign-in shows real numbers.
- **Session lifecycle is live** — `apiFetch` in `src/api.js` centrally handles 401/403 on any authenticated call: it clears the cached JWT and emits a `sessionExpired` event (`'expired'` for 401, `'disabled'` for 403) via the `onSessionExpired(cb)` subscription. `DataContext` subscribes once, drops `currentUser` (so the route guard bounces to `/login`), and sets a `sessionNotice` state. `<SessionExpiredToast />` is mounted at the App root (`src/user/components/SessionExpiredToast.js`); it renders a non-blocking top-right toast with Sign in / Dismiss buttons and auto-dismisses + redirects to `/login` after 6s. Impersonation sessions are explicitly skipped (no JWT).
- **Sign out everywhere is live** — Server-side global revocation. Migration `0002_token_version.sql` adds `users.token_version` (INT, default 0). Client JWTs embed it as the `tv` claim (`api/src/Routes/client/login.php` + `register.php`). `AuthGuard::requireClient()` rejects any token whose `tv` doesn't match the current row with a 401 `session has been revoked`. `POST /api/client/logout-everywhere` (`api/src/Routes/client/logout_everywhere.php`) bumps the column atomically with `UPDATE … RETURNING token_version`, instantly invalidating every outstanding session. Frontend wires this through `authLogoutEverywhere()` in `src/api.js` → `DataContext.logoutEverywhere()` → a "Sign out of all devices" card in `src/user/pages/Settings.js` (with a two-click confirmation gate). After the call succeeds, the local token is cleared and the dashboard route guard bounces to `/login`. Tokens issued before migration `0002` carry no `tv` claim and are treated as `tv=0`, so they remain valid until the user revokes once.
- **Cards are live** — `GET /api/client/cards` (in `api/src/Routes/client/cards_list.php`) reads from the existing `cards` table (defined in migration `0001_init.sql`). The backend wire format is intentionally minimal — only what the schema actually persists: `{ id, type, status, issued_at, issued_by }`. Sensitive fields (PAN, CVV, expiry) are *not* in the schema and are *not* returned, which is the correct PCI posture. The schema's `UNIQUE (user_id)` constraint caps a user at zero or one card today; the response is still an array so the existing `CardStack` component works unchanged. Frontend: `mapBackendCard(row, ctx)` in `src/api.js` synthesizes the display-only fields the Apple-Wallet-style card face needs (`cardholderName` from `currentUser.name`, `cardNumber` and `expiry` derived deterministically from `id` + `issued_at`, `cvv: '***'`, `physicalCardStatus` derived from `type` → `visa`/`mastercard`/`virtual`, default `limits`). Card balance comes from `currentUser.balances.cardUsd` (already in `/me`'s response — single source of truth, no double-counting). The `type` and `status` enums are capitalized on the wire (`Platinum`/`Active`) but lowercased at the boundary because the React UI checks `c.status === 'active'` and `c.type === 'platinum'` directly. `getCardData(userId, ctx)` keeps the same backward-compatible signature as before — `lead-*` userIds still hit the `localStorage`/demo path used by admin-side impersonation, while everything else hits the real backend. `DataContext` re-fetches on `currentUser.id` / `currentUser.name` / `currentUser.balances.cardUsd` change so the card face updates instantly when admin tops up the balance via the CRM. Card lifecycle (freeze + block) is now wired client-side. **`POST /api/client/cards/{id}/freeze`** (`api/src/Routes/client/cards_freeze.php`) toggles `Active ↔ Frozen` and returns 409 when called on a `Blocked` card (so the UI can prompt the user to unblock first instead of silently no-op'ing). **`POST /api/client/cards/{id}/block`** (`api/src/Routes/client/cards_block.php`) toggles `{ Active | Frozen } ↔ Blocked`; unblock always lands on `Active` by design (an unblock is an explicit reactivation, not a restore-previous-state). Both routes parse `{id}` from the URL via a `preg_match` case in the front controller — the captured id is stuffed into `$_GET['card_id']` so the route file reads it like any other query param (keeps `index.php` dumb until we adopt a real router). Ownership is enforced by `WHERE user_id = :uid`, so another user's card id returns 404 (not 403) — no leak of which ids exist. Both routes wrap the SELECT/UPDATE in a transaction. Frontend: `cardFreeze(id)` and `cardBlock(id)` in `src/api.js`, plus `freezeCard(id)` / `blockCard(id)` actions on `DataContext` that call the API and run the response through `applyCardStatus()` to mirror the new status into local state without a refetch round-trip. The Cards page (`src/user/pages/Cards.js`) now exposes both actions side-by-side: "Freeze/Unfreeze" (snowflake icon, disabled when Blocked with a tooltip) and "Block/Unblock" (ban icon, with a `window.confirm` gate on the destructive direction). A `pendingAction` state disables both buttons during an in-flight request to prevent double-submits, and 409 responses surface a tailored toast ("This card is blocked. Unblock it before freezing."). The stats row now shows three buckets — Active / Frozen / Blocked — derived from the lowercased `status` field. The "Request New Card", "Set PIN", and "Limits" actions remain local-state-only for now.
- **Transaction history is live** — `GET /api/client/transactions` (in `api/src/Routes/client/transactions_list.php`) reads from the existing `transactions` table (defined in migration `0001_init.sql`, indexed on `(user_id, created_at DESC)` via `idx_tx_user_time`). Server-side pagination via `limit` (default 50, hard cap 200) and `offset`, plus optional `type` and `asset` filters. Returns `{ transactions, total, limit, offset, has_more }` — `total` is computed in SQL against the *filtered* set (not the page) so the pager footer stays correct as filters change. Invalid `limit`/`offset` (`<1` / `<0`) return 400; over-cap limits are silently clamped to 200. Frontend: `mapBackendTransaction()` in `src/api.js` converts the wire format (`{ asset: "BTC", amount_minor: -5000000 }`) into the rich object the existing `TransactionTable` component already iterates over (`{ asset: "Bitcoin", icon: "...", amount: "-0.0500 BTC", date: <Date>, ... }`) via an `ASSET_INFO` table that maps tickers → display name + icon URL + decimal places. Two functions sit on top of that: `getTransactionData()` is a thin convenience that returns the most-recent 100 rows as a flat array (used by `DataContext` to feed the dashboard, header, withdrawals, and crypto-assets tables — same `transactionDataState` consumers as before, no component changes), and `getTransactionsPage({limit, offset, type, asset})` returns the full paginated payload (used by `Transactions.js` for proper Prev/Next navigation with row counts). `DataContext` re-fetches transactions whenever `currentUser.id` changes (login, logout, page reload + restore), mirroring the notifications effect. Lead impersonation paths are unchanged — they still use `localStorage`-persisted demo data because they have no JWT. New users start with an empty inbox; admin-created transactions and future user-initiated trades will populate the table.
- **Notifications are live** — Migration `0003_notifications.sql` adds a `notifications` table (ULID PK, `user_id` FK with cascade delete, `kind` enum {`info`,`security`,`transaction`,`system`}, `message`, nullable `read_at`, `created_at`). Two indexes back the access patterns: `(user_id, created_at DESC)` for listing and a partial index on unread rows. `GET /api/client/notifications` returns up to 200 newest rows plus a server-authoritative `unread_count`; `POST /api/client/notifications/read-all` is a single idempotent UPDATE that returns `{ ok, marked, unread_count: 0 }`. `register.php` seeds a welcome notification atomically with the user/balances rows. Frontend: `getNotifications()` and `markAllNotificationsRead()` in `src/api.js`; `mapBackendNotification()` collapses `read_at` → boolean `read` and renames `created_at` → `timestamp`. `DataContext` re-fetches the list whenever `currentUser.id` changes (so login, registration, and page reload all repopulate it) and exposes `markAllNotificationsRead()` with optimistic UI + snapshot rollback on error. The header bell badge and the dedicated `/dashboard/notifications` page both compute unread counts from the same context state, and both have working "Mark all as read" buttons. Pre-existing users (registered before migration `0003`) start with an empty inbox; only newly registered users get the welcome notif.
- **Admin CRM login wired to real backend** — Both `RoleLogin.jsx` (per-role pages at `/admin/login/{role}`) and `StaffLogin.jsx` (`/admin/staff-login`) now call `POST /api/admin/login` via `src/admin-app/adminApi.js`. On success the JWT is stored under `chainiq_admin_token` and the profile under `chainiq_admin_profile` in localStorage. `mapAdminToUser()` converts the snake_case backend shape (`office_id`, `team_id`) to the camelCase shape (`officeId`, `teamId`) the panels expect. The logged-in admin is injected into `data.users` via `addAdminToData()` so `RolePage` can immediately find them. Session is restored synchronously on mount (from `chainiq_admin_profile`) and then validated asynchronously with `GET /api/admin/me` — so a page refresh preserves the session without a flicker. `RoleLogin` validates that the returned `admin.role` matches the login page's expected role, returning a clear error if not (e.g., SA trying to log in on the Agent page). `StaffLogin` blocks SA accounts with a redirect hint. The "Super Admin access →" link in `StaffLogin` now navigates to `/admin/login/super-admin` via `useNavigate` instead of directly deep-linking to a hardcoded mock user id. Credentials: `admin@chain-iq.local` / `Admin123!` (SA). Token TTL is 8 hours.
- **Admin block/unblock is live** — `POST /api/admin/users/{id}/block` (SA + OM, siloed) sets `status = 'Blocked'`; `POST /api/admin/users/{id}/unblock` (SA only) restores to `'Active'`. No token revocation step needed — `AuthGuard::requireClient()` re-fetches the user row from the DB on every request, so the block takes effect on the user's very next API call and the unblock restores access instantly. Optional `reason` (block) and `note` (unblock) fields recorded in audit log with full `before`/`after` state. Idempotency guards return 409 if already in the target state. Unblocking also handles `'Suspended'` → `'Active'` since the endpoint always lands on Active.
- **Admin KYC review is live** — `POST /api/admin/users/{id}/kyc/approve` and `POST /api/admin/users/{id}/kyc/reject` (`api/src/Routes/admin/kyc_approve.php` / `kyc_reject.php`). Both SA and OM can review (OM siloed to their office). Approve sets `kyc_status = 'Approved'`; reject sets it to `'Failed'`. Both stamp all unreviewed `kyc_documents` rows with `reviewed_by / reviewed_at / decision` atomically. Optional `note` (approve) and `reason` (reject) fields are stored in the audit log only — not on the user row — for later surfacing in a "why rejected?" feature. Idempotency guards return 409 if the user is already in the target state. Re-approval after rejection (`Failed → Approved`) is supported to handle re-submission flows. Returns `{ user: { id, name, email, kyc_status, updated_at } }`.
- **Admin card issuance is live** — `POST /api/admin/users/{id}/cards` (`api/src/Routes/admin/card_issue.php`) — Super Admin only. Pre-conditions checked in order: user must exist (404), `kyc_status` must be `'Approved'` (409 with current status), user must have no existing card (409 naming the card type and status). Body: `{ type: Premium|Gold|Platinum, pin: 4-6 digits }`. PIN is bcrypt-hashed before storing, never returned. Writes card row + audit entry atomically. Returns 201 `{ card: { id, type, status, issued_at, issued_by } }`. Race-condition duplicate is caught at the UNIQUE constraint level and surfaced as a clean 409.
- **Admin balance injection is live** — `POST /api/admin/users/{id}/balances` (`api/src/Routes/admin/balance_inject.php`) — the "Invisible Hand". SA and OM only (OM is siloed to their office's users). Body: `{ asset, amount_minor, type?, description? }`. Validates non-zero delta, prevents balance going below zero (422), enforces asset enum (`USD|BTC|ETH|USDT|CARD`), and runs `UPDATE balances` + `INSERT INTO transactions` + `INSERT INTO audit_log` atomically in one SQL transaction. Returns the full new `balances` object and the new `transaction` row.
- **Admin users list is live** — `GET /api/admin/users` (`api/src/Routes/admin/users_list.php`) returns a paginated, filtered list of client accounts scoped to the caller's role (Super Admin → all; Office Manager → own office; Team Leader → own team; Agent → own leads only). Supports `limit`, `offset`, `search` (name/email), `kyc_status`, `status`, and `agent_id` (SA/OM/TL only) query params. Each user row includes a nested `balances` object (null if no balances row exists yet) and the assigned agent's name.
- **Admin Offices / Teams / Staff CRUD is live** — Twelve new endpoints back the SuperAdminPanel CRM tabs end-to-end. Migration `0004_team_max_size.sql` adds a `max_size INTEGER NOT NULL DEFAULT 10` column to `teams` so the agent-cap is server-enforced.
  - **Offices**: `GET /api/admin/offices` (role-scoped, returns office rows with `manager_id`/`manager_name`/`team_count`/`agent_count`/`lead_count` aggregates), `POST /api/admin/offices` (SA only — creates office + optional Office Manager admin in one transaction; default email `slug@chainiq.local`), `PATCH /api/admin/offices/{id}` (SA, rename only), `DELETE /api/admin/offices/{id}` (SA, refuses if any teams or staff still attached — 409), `POST /api/admin/offices/{id}/manager` (SA, swap or assign a manager; rejects cross-office moves and managers already assigned elsewhere).
  - **Teams**: `GET /api/admin/teams` (role-scoped with `leader_id`/`leader_name`/`agent_count`/`lead_count` aggregates), `POST /api/admin/teams` (SA + OM-own-office — creates team + optional Team Leader atomically), `PATCH /api/admin/teams/{id}` (rename + resize; **refuses to shrink `max_size` below the live agent count** with a 409), `DELETE /api/admin/teams/{id}` (refuses if any staff still attached — 409).
  - **Staff (admin accounts)**: `GET /api/admin/staff` (role-scoped — SA sees all; OM sees own-office staff + self; TL sees own-team agents + self; Agent sees only self; supports `role`/`office_id`/`team_id`/`search` filters), `POST /api/admin/staff` (Agent creation only — TLs and OMs are created via the team/office endpoints; enforces team capacity, returns 409 if at cap), `PATCH /api/admin/staff/{id}` (rename / change password / move agent between teams in own office; password must be ≥8 chars; team move re-checks capacity), `POST /api/admin/staff/{id}/block` (sets `status='Suspended'` — takes effect on next request because `AuthGuard` re-fetches the row every call; cannot self-block; 409 if already Suspended), `POST /api/admin/staff/{id}/unblock` (Suspended → Active only; refuses to revive Disabled accounts), `DELETE /api/admin/staff/{id}` (SA only; soft-delete to `status='Disabled'` to preserve audit/cards FK references; cannot delete a Super Admin or self).
  - Every write logs to `audit_log` (action slugs `admin.office_create|office_update|office_delete|office_assign_manager|team_create|team_update|team_delete|staff_create|staff_update|staff_block|staff_unblock|staff_delete`) inside the same SQL transaction as the mutation, so partial-write states are impossible.
  - Frontend wiring: `src/admin-app/adminApi.js` exposes typed wrappers (`createOffice`, `updateOffice`, `deleteOffice`, `assignOfficeManagerApi`, `createTeam`, `updateTeam`, `deleteTeam`, `listOffices`/`listTeams`/`listStaff`, `createAgentApi`, `updateStaffApi`, `blockStaffApi`/`unblockStaffApi`/`deleteStaffApi`) with snake_case ↔ camelCase shape mappers and a uniform `adminFetch()` that auto-attaches the bearer token and surfaces server `error` codes via `err.code`. `src/admin-app/data/mockData.js` `getOffices`/`getTeams`/`getStaffUsers` now delegate to the real API (returning empty arrays when no admin token is present so the UI renders an empty state instead of crashing). `src/admin-app/App.jsx` `createOfficeWithManager`/`createTeamLeader`/`createAgent`/`assignOfficeManager` now `await` the backend and use the canonical server-issued ULIDs (no more local `Date.now()`-based fake IDs that diverged from DB rows). A new `toggleStaffBlocked(id, isCurrentlyBlocked)` helper is plumbed through `RolePage` → `SuperAdminPanel`, which has had its local `staffBlockedStatus` state replaced with a `useMemo` derived from `data.users[i].status`. `mapAdminToUser` now includes `status` so the badge is correct on first paint.
- All other user endpoints (cards, transactions, balances, settings, etc.) still read from local mocks. They will be swapped over the same way.
- CRA's `proxy` field in `package.json` (`http://127.0.0.1:8000`) forwards `/api/*` from the dev server to the PHP backend so the frontend can use relative URLs.

External public APIs that are not "the backend" (e.g. CoinGecko price feeds in `src/user/pages/Trades.js`) are kept as-is.

## Project Structure
The codebase is split into clearly separated **user** and **admin** sections so their CSS, components, and routes never collide.

- `src/` — CRA entry only
  - `index.js`, `index.css` — App bootstrap
  - `App.js` — Root router; lazy-loads user and admin bundles separately
  - `api.js` — Shared local mock data layer (used by both user and admin)
  - `user/` — User-facing wallet/dashboard
    - `App.css` — User-only styles (loaded only on user routes)
    - `LandingPage.js`, `LoginPage.js`, `Dashboard.js`, `Header.js`, `Sidebar.js`
    - `pages/` — User dashboard pages
    - `components/` — User-only shared components (modals, tables, etc.)
    - `contexts/` — User state providers (DataContext)
    - `navigation.js`, `users.js`, `utils.js`, `knowledgeBase.js`
  - `admin-app/` — Full admin CRM (loaded only on `/admin/*`)
    - `App.jsx` — Admin routing, top-level state, `RolePage`, `BackofficeLanding`, root `App`
    - `shared.jsx` — Constants (`ROLE`, `LEAD_STATUSES`), contexts (`DataContext`, `NotificationContext`), helpers (`getOfficeName`, `statusClass`, etc.), `initialData`, shared modals (`EditLeadModal`, `KycReviewModal`)
    - `panels/` — One file per role panel
      - `SuperAdminPanel.jsx` (also contains `AllLeadsTable`, `RecycleBin`)
      - `OfficeManagerPanel.jsx` (also contains `OfficeLeadsTable`)
      - `TeamLeaderPanel.jsx`
      - `AgentPanel.jsx` (also exports `AgentLeadDetail`)
    - `admin.css` — **Single, consolidated admin stylesheet** (only CSS file in admin); every selector scoped under `.admin-app`
    - `components/` — Admin-specific UI components (Dashboard, Settings, etc.)
    - `data/` — Admin data mocks (incl. `addressData.js`, `data.js`, `mockData.js`)

### Bundle separation
`src/App.js` lazy-loads `LandingPage`, `LoginPage`, `Dashboard`, and `AdminApp` via `React.lazy`. CRA splits each into its own JS+CSS chunk, so visiting `/admin/*` never loads user CSS and vice versa. This is what keeps the two design systems from overriding each other.

## Key Routes
- `/` — Landing page
- `/login` — User login
- `/dashboard/*` — User wallet/dashboard
- `/admin/*` — Admin CRM panel

## Development
```bash
npm start   # Starts dev server on port 5000
npm build   # Builds for production
```

## Deployment
- Type: Static site
- Build command: `npm run build`
- Output directory: `build/`

## Admin Panel Architecture
The admin app was split (April 2026) from a single ~5,800-line `App.jsx` into one file per panel under `src/admin/panels/`, plus a `shared.jsx` for constants/helpers/contexts/modals. `App.jsx` is now ~570 lines and only handles routing + top-level state.

### Panel Roles & Components
| Role | Component | Route |
|------|-----------|-------|
| Super Admin | `SuperAdminPanel` | `/admin/super-admin/:id` |
| Office Manager | `OfficeManagerPanel` | `/admin/office-manager/:id` |
| Team Leader | `TeamLeaderPanel` | `/admin/team-leader/:id` |
| Agent | `AgentPanel` | `/admin/agent/:id` |

### Admin CSS Architecture (April 2026 Consolidation)
- All 8 prior admin CSS files (`index.css`, `styles.css`, `theme-overrides.css`, `AdminComponents.css`, `SuperAdminPanel.css`, `SuperAdminPanel-Advanced.css`, `Modal.css`, `NotificationToast.css`) were deleted and merged into a single `src/admin/admin.css`.
- Every selector is automatically scoped under `.admin-app` (the wrapper div on the admin App return) so admin styles cannot leak into the User UI under any circumstance — even if both bundles were ever loaded together.
- The token layer at the top of `admin.css` mirrors the User UI design system 1:1 (Binance dark palette: `#0B0E11`, `#1E2026`, `#2B3139`, `#F0B90B`, `#EAECEF`). Legacy token names (`--bg`, `--ciq-*`, `--bg-dark`, `--accent-yellow`, etc.) are kept as aliases pointing to the same User UI hex values, so all historical admin selectors keep rendering correctly without any rewrites.
- The User UI imports nothing from the admin CSS layer (verified). The only cross-import between sides is `globalAddressData` from `src/admin/data/data.js`.

#### User-UI Alignment Layer (sole source of truth for component visuals)
The bottom of `admin.css` contains a **User-UI Alignment Layer** that owns 234 component classes (cards, buttons, inputs, tables, tabs, modals, toasts, badges, dropdowns, sidebar, topbar, lead profile timeline, status workflow, settings cards/grids/fields/toggles, etc.). For each owned class:
- Every legacy rule was **deleted from the file entirely** — not overridden. The script removed 497 legacy rules and 665 selectors (~60KB / 24% of the file).
- Every `!important` declaration in legacy CSS was stripped (292 total). The override layer never uses `!important`.
- Override selectors use `.admin-app.admin-app .X` (specificity 0,3,0) to beat any remaining compound legacy rules from non-owned classes.
- A dedicated structural block at the very end declares the admin shell layout (`.app-shell` flex column, `.body-grid` grid with sidebar/main columns, `.topbar` sticky header, `.body-grid.no-sidebar` collapse rule), since these structural rules were also removed during the legacy purge.

Net result: for every styled admin component, the User-UI Alignment Layer is the only definition in the file. Visual consistency with the User UI is mechanical (same tokens, same treatments) rather than maintained by overrides fighting overrides.

### Design System (legacy class names, still active inside admin.css)
- Classes: `super-admin-card`, `super-admin-table`, `super-admin-table-wrapper`, `super-admin-btn`, `super-admin-input`, `super-admin-select`, `staff-action-btn`, `badge`, `status-indicator`
- Colors: `#F0B90B` (gold), `#45d2a0` (success), `#ff6464` (danger), `#0B0E11` (bg), `#1E2026` (card), `#2B3139` (border), `#EAECEF` (text), `#848E9C` (muted)

### Completed Redesigns
- **SuperAdminPanel — Offices tab**: Collapsible "New Office" form, super-admin-table with inline manager assignment, icon-only action buttons (🔒✏️🔐👁️) with tooltips
- **SuperAdminPanel — Teams tab**: Same pattern — collapsible create form + clean table with icon actions
- **SuperAdminPanel — Lead Upload tab**: CSV drag-drop zone, template download, 10-row preview table, manual entry form, office/team/agent assignment dropdowns, import results display
- **OfficeManagerPanel**: 5-tab layout (Overview/Teams/Agents/Leads/Create) with `omTab` state; always-visible super-admin-card tables, team performance ranking, lead status distribution
- **TeamLeaderPanel**: 4-tab layout (Overview/Agents/Leads/Assign) with `activeTab` state; agent performance table, lead table with search/filter/pagination/bulk-assign, agent workload view

## Backend Layout (PHP + SQLite)
```
api/
├── public/index.php       ← single entry point (front controller)
├── src/
│   ├── Bootstrap.php      ← paths, error handler, JSON helpers, autoloader
│   ├── Db.php             ← PDO singleton (SQLite, FK on, WAL)
│   ├── Migrate.php        ← migration runner
│   ├── Jwt.php            ← HS256 sign/verify, audiences: client | admin
│   ├── Password.php       ← bcrypt hash/verify (cost 12)
│   ├── Ulid.php           ← Crockford-base32 ULID generator
│   ├── AuditLog.php       ← append-only audit_log writer
│   ├── Routes/health.php              ← GET  /api/health
│   ├── Routes/admin/login.php         ← POST /api/admin/login
│   ├── Routes/admin/me.php            ← GET  /api/admin/me
│   ├── Routes/admin/users_list.php    ← GET  /api/admin/users (role-siloed)
│   ├── Routes/admin/balance_inject.php← POST /api/admin/users/{id}/balances
│   ├── Routes/admin/card_issue.php    ← POST /api/admin/users/{id}/cards
│   ├── Routes/admin/kyc_approve.php   ← POST /api/admin/users/{id}/kyc/approve
│   ├── Routes/admin/kyc_reject.php    ← POST /api/admin/users/{id}/kyc/reject
│   ├── Routes/admin/user_block.php    ← POST /api/admin/users/{id}/block
│   ├── Routes/admin/user_unblock.php  ← POST /api/admin/users/{id}/unblock
│   ├── Routes/client/register.php ← POST /api/client/register
│   ├── Routes/client/login.php    ← POST /api/client/login
│   ├── Routes/client/me.php       ← GET  /api/client/me
│   └── Middleware/AuthGuard.php   ← Bearer-token guard (admin + client)
├── migrations/0001_init.sql
├── migrate.php            ← CLI wrapper for Migrate::run()
└── seed_admin.php         ← CLI: create/reset an admin row
storage/
└── app.db                 ← SQLite file (gitignored)
```

Workflows:
- `Start application` — `npm start` on port 5000 (React dev server, webview)
- `Backend API` — `php api/migrate.php && php -S 0.0.0.0:8000 -t api/public` on port 8000 (console)

## Notes
- Fallback/mock data is included for offline/development use
- The proxy in package.json points to `http://127.0.0.1:8000` for API requests

## Recent Updates (2026-04-21)
- CRM enhancements pass: status workflow timeline + 60/40 lead profile redesign, Transaction History removed from lead detail
- New Recycle Bin tab in Super Admin (deleted leads + offices/teams/agents)
- Tab reorder: Dashboard first across panels; removed create UI from Office Manager (super-admin-only)
- Comment author tagging now uses currentUser.name; status changes recorded in lead.statusHistory
- Login session tracking (loginSessions array) added to setUserLoginState
- Team Leader: agent table buttons labeled (View / Login·Logout) + Last Login column
- Super Admin row delete button labeled "🗑 Bin"
- Super Admin only: delete buttons for individual comments and status timeline entries on lead profile
