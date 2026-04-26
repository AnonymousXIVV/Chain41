<?php
declare(strict_types=1);

/**
 * POST /api/admin/login
 *
 * Body:    { "email": "...", "password": "..." }
 * 200:     { token, expires_in, admin: {...} }
 * 400:     missing/invalid body
 * 401:     unknown email or wrong password (no leak which one)
 * 403:     account disabled / suspended
 *
 * Always burns ~bcrypt time even on unknown email, so the response time
 * doesn't reveal whether an address is registered.
 */

use CIQ\AuditLog;
use CIQ\Db;
use CIQ\Jwt;
use CIQ\Password;

const CIQ_ADMIN_JWT_TTL = 8 * 3600;   // 8 hours

// Dummy bcrypt of an unguessable random string — used to keep timing flat
// when the email doesn't exist.
const CIQ_DUMMY_HASH = '$2y$12$abcdefghijklmnopqrstuuMh1Z6iC2A0jKj1G2f1yQ6x6h7H3JcG';

$body = ciq_json_body();
$email    = strtolower(trim((string)($body['email']    ?? '')));
$password =                       (string)($body['password'] ?? '');

if ($email === '' || $password === '') {
    ciq_error('bad_request', 'email and password are required', 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    ciq_error('bad_request', 'email is not valid', 400);
}

$pdo  = Db::pdo();
$stmt = $pdo->prepare(
    'SELECT id, name, email, password_hash, role, office_id, team_id, status
       FROM admins
      WHERE email = :email COLLATE NOCASE
      LIMIT 1'
);
$stmt->execute([':email' => $email]);
$admin = $stmt->fetch();

$hashToCheck = $admin['password_hash'] ?? CIQ_DUMMY_HASH;
$passwordOk  = Password::verify($password, $hashToCheck);

if (!$admin || !$passwordOk) {
    AuditLog::record([
        'action'     => 'admin.login.failed',
        'actor_role' => 'unknown',
        'after'      => ['email' => $email, 'reason' => $admin ? 'bad_password' : 'unknown_email'],
    ]);
    ciq_error('invalid_credentials', 'email or password is incorrect', 401);
}

if ($admin['status'] !== 'Active') {
    AuditLog::record([
        'action'         => 'admin.login.blocked',
        'actor_admin_id' => $admin['id'],
        'actor_role'     => $admin['role'],
        'after'          => ['status' => $admin['status']],
    ]);
    ciq_error('account_disabled', 'this account is not active', 403);
}

// Opportunistic rehash if the cost factor was bumped since the row was created.
if (Password::needsRehash($admin['password_hash'])) {
    $pdo->prepare('UPDATE admins SET password_hash = :h WHERE id = :id')
        ->execute([':h' => Password::hash($password), ':id' => $admin['id']]);
}

$now = gmdate('Y-m-d\TH:i:s\Z');
$pdo->prepare('UPDATE admins SET last_login_at = :t WHERE id = :id')
    ->execute([':t' => $now, ':id' => $admin['id']]);

$token = Jwt::sign(
    [
        'sub'       => $admin['id'],
        'role'      => $admin['role'],
        'office_id' => $admin['office_id'],
        'team_id'   => $admin['team_id'],
        'name'      => $admin['name'],
    ],
    Jwt::AUD_ADMIN,
    CIQ_ADMIN_JWT_TTL
);

AuditLog::record([
    'action'         => 'admin.login.success',
    'actor_admin_id' => $admin['id'],
    'actor_role'     => $admin['role'],
]);

unset($admin['password_hash']);
$admin['last_login_at'] = $now;

ciq_json([
    'token'      => $token,
    'token_type' => 'Bearer',
    'expires_in' => CIQ_ADMIN_JWT_TTL,
    'admin'      => $admin,
]);
