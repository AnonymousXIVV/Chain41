<?php
declare(strict_types=1);

/**
 * POST /api/client/login
 *
 * Body:    { "email": "...", "password": "..." }
 * 200:     { token, expires_in, user: {...} }
 * 400:     missing/invalid body
 * 401:     unknown email or wrong password (no leak which one)
 * 403:     account suspended / blocked
 *
 * Mirrors /api/admin/login: same flat-timing dummy bcrypt on miss,
 * same opportunistic rehash, same response shape — just against the
 * `users` table and issuing a 24-hour client-audience JWT.
 */

use CIQ\Db;
use CIQ\Jwt;
use CIQ\Password;

if (!defined('CIQ_CLIENT_JWT_TTL')) {
    define('CIQ_CLIENT_JWT_TTL', 24 * 3600);
}

// Same dummy hash format used by the admin login route.
const CIQ_CLIENT_DUMMY_HASH = '$2y$12$abcdefghijklmnopqrstuuMh1Z6iC2A0jKj1G2f1yQ6x6h7H3JcG';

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
    'SELECT id, name, email, phone, country, password_hash,
            kyc_status, status, token_version, created_at
       FROM users
      WHERE email = :email COLLATE NOCASE
      LIMIT 1'
);
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

$hashToCheck = $user['password_hash'] ?? CIQ_CLIENT_DUMMY_HASH;
$passwordOk  = Password::verify($password, $hashToCheck ?? '');

if (!$user || !$passwordOk) {
    ciq_error('invalid_credentials', 'email or password is incorrect', 401);
}

if ($user['status'] !== 'Active') {
    ciq_error('account_disabled', 'this account is not active', 403);
}

if ($user['password_hash'] !== null && Password::needsRehash($user['password_hash'])) {
    $pdo->prepare('UPDATE users SET password_hash = :h, updated_at = :t WHERE id = :id')
        ->execute([
            ':h'  => Password::hash($password),
            ':t'  => gmdate('Y-m-d\TH:i:s\Z'),
            ':id' => $user['id'],
        ]);
}

$token = Jwt::sign(
    [
        'sub'   => $user['id'],
        'name'  => $user['name'],
        'email' => $user['email'],
        'tv'    => (int)$user['token_version'],
    ],
    Jwt::AUD_CLIENT,
    CIQ_CLIENT_JWT_TTL
);

unset($user['password_hash'], $user['token_version']);

ciq_json([
    'token'      => $token,
    'token_type' => 'Bearer',
    'expires_in' => CIQ_CLIENT_JWT_TTL,
    'user'       => $user,
]);
