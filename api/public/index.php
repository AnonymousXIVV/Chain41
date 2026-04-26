<?php
declare(strict_types=1);

/**
 * Single front controller. The PHP built-in server (or Apache/nginx) routes
 * every /api/* request to this file. We dispatch by URL path.
 *
 * For now only /api/health is implemented. Client + admin routes will land
 * in api/src/Routes/{client,admin}/* as we build them out.
 */

require __DIR__ . '/../src/Bootstrap.php';

// Pull just the path (drop query string).
$path   = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// CORS: allow the React dev server (and any preview origin) to call us.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if ($method === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

// --- Routing ---------------------------------------------------------------
switch (true) {
    case $method === 'GET'  && $path === '/api/health':
        require CIQ_API_ROOT . '/src/Routes/health.php';
        exit;

    case $method === 'POST' && $path === '/api/admin/login':
        require CIQ_API_ROOT . '/src/Routes/admin/login.php';
        exit;

    case $method === 'GET'  && $path === '/api/admin/me':
        require CIQ_API_ROOT . '/src/Routes/admin/me.php';
        exit;

    case $method === 'GET'  && $path === '/api/admin/users':
        require CIQ_API_ROOT . '/src/Routes/admin/users_list.php';
        exit;

    // POST /api/admin/users/{id}/balances  — balance injection ("Invisible Hand")
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/balances$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/balance_inject.php';
        exit;

    // POST /api/admin/users/{id}/cards  — card issuance (SA only, KYC-gated)
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/cards$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/card_issue.php';
        exit;

    // POST /api/admin/users/{id}/block    — block account (SA + OM)
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/block$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/user_block.php';
        exit;

    // POST /api/admin/users/{id}/unblock  — unblock account (SA only)
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/unblock$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/user_unblock.php';
        exit;

    // POST /api/admin/users/{id}/kyc/approve  — KYC approval (SA + OM)
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/kyc/approve$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/kyc_approve.php';
        exit;

    // POST /api/admin/users/{id}/kyc/reject  — KYC rejection (SA + OM)
    case $method === 'POST'
            && preg_match('#^/api/admin/users/([A-Za-z0-9]+)/kyc/reject$#', $path, $m):
        $_GET['user_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/kyc_reject.php';
        exit;

    // ---- Offices CRUD (SA only for writes) -----------------------------
    case $method === 'GET'  && $path === '/api/admin/offices':
        require CIQ_API_ROOT . '/src/Routes/admin/offices_list.php';
        exit;

    case $method === 'POST' && $path === '/api/admin/offices':
        require CIQ_API_ROOT . '/src/Routes/admin/office_create.php';
        exit;

    case $method === 'PATCH'
            && preg_match('#^/api/admin/offices/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['office_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/office_update.php';
        exit;

    case $method === 'DELETE'
            && preg_match('#^/api/admin/offices/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['office_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/office_delete.php';
        exit;

    case $method === 'POST'
            && preg_match('#^/api/admin/offices/([A-Za-z0-9]+)/manager$#', $path, $m):
        $_GET['office_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/office_assign_manager.php';
        exit;

    // ---- Teams CRUD (SA + OM-own-office) -------------------------------
    case $method === 'GET'  && $path === '/api/admin/teams':
        require CIQ_API_ROOT . '/src/Routes/admin/teams_list.php';
        exit;

    case $method === 'POST' && $path === '/api/admin/teams':
        require CIQ_API_ROOT . '/src/Routes/admin/team_create.php';
        exit;

    case $method === 'PATCH'
            && preg_match('#^/api/admin/teams/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['team_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/team_update.php';
        exit;

    case $method === 'DELETE'
            && preg_match('#^/api/admin/teams/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['team_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/team_delete.php';
        exit;

    // ---- Staff (admin accounts) CRUD -----------------------------------
    case $method === 'GET'  && $path === '/api/admin/staff':
        require CIQ_API_ROOT . '/src/Routes/admin/staff_list.php';
        exit;

    case $method === 'POST' && $path === '/api/admin/staff':
        require CIQ_API_ROOT . '/src/Routes/admin/staff_create.php';
        exit;

    case $method === 'PATCH'
            && preg_match('#^/api/admin/staff/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['staff_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/staff_update.php';
        exit;

    case $method === 'DELETE'
            && preg_match('#^/api/admin/staff/([A-Za-z0-9]+)$#', $path, $m):
        $_GET['staff_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/staff_delete.php';
        exit;

    case $method === 'POST'
            && preg_match('#^/api/admin/staff/([A-Za-z0-9]+)/block$#', $path, $m):
        $_GET['staff_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/staff_block.php';
        exit;

    case $method === 'POST'
            && preg_match('#^/api/admin/staff/([A-Za-z0-9]+)/unblock$#', $path, $m):
        $_GET['staff_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/admin/staff_unblock.php';
        exit;

    case $method === 'POST' && $path === '/api/client/register':
        require CIQ_API_ROOT . '/src/Routes/client/register.php';
        exit;

    case $method === 'POST' && $path === '/api/client/login':
        require CIQ_API_ROOT . '/src/Routes/client/login.php';
        exit;

    case $method === 'GET'  && $path === '/api/client/me':
        require CIQ_API_ROOT . '/src/Routes/client/me.php';
        exit;

    case $method === 'POST' && $path === '/api/client/logout-everywhere':
        require CIQ_API_ROOT . '/src/Routes/client/logout_everywhere.php';
        exit;

    case $method === 'GET'  && $path === '/api/client/notifications':
        require CIQ_API_ROOT . '/src/Routes/client/notifications_list.php';
        exit;

    case $method === 'POST' && $path === '/api/client/notifications/read-all':
        require CIQ_API_ROOT . '/src/Routes/client/notifications_read_all.php';
        exit;

    case $method === 'GET'  && $path === '/api/client/transactions':
        require CIQ_API_ROOT . '/src/Routes/client/transactions_list.php';
        exit;

    case $method === 'GET'  && $path === '/api/client/cards':
        require CIQ_API_ROOT . '/src/Routes/client/cards_list.php';
        exit;

    // Card lifecycle mutations. The {id} segment is captured by preg_match
    // and stuffed into $_GET so the route file can read it like any other
    // query param — keeps the front controller dumb (no real router needed
    // yet). Restricted character class avoids wildcards bleeding into
    // adjacent routes.
    case $method === 'POST'
            && preg_match('#^/api/client/cards/([A-Za-z0-9]+)/freeze$#', $path, $m):
        $_GET['card_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/client/cards_freeze.php';
        exit;

    case $method === 'POST'
            && preg_match('#^/api/client/cards/([A-Za-z0-9]+)/block$#', $path, $m):
        $_GET['card_id'] = $m[1];
        require CIQ_API_ROOT . '/src/Routes/client/cards_block.php';
        exit;

    default:
        ciq_error('not_found', "No route for $method $path", 404);
}
