<?php
declare(strict_types=1);

/**
 * POST /api/client/register
 *
 * Body:
 *   { "name": "...", "email": "...", "password": "...",
 *     "phone": "...", "country": "..." }   // phone, country optional
 *
 * 201: { token, expires_in, user: {...} }
 * 400: missing/invalid fields
 * 409: email already in use
 *
 * Creates the `users` row AND a zero-balance `balances` row in one
 * transaction so a user can never exist without a wallet record.
 */

use CIQ\Db;
use CIQ\Jwt;
use CIQ\Password;
use CIQ\Ulid;

const CIQ_CLIENT_JWT_TTL = 24 * 3600;   // 24 hours
const CIQ_PASSWORD_MIN   = 8;

$body = ciq_json_body();
$name     = trim((string)($body['name']     ?? ''));
$email    = strtolower(trim((string)($body['email'] ?? '')));
$password =                       (string)($body['password'] ?? '');
$phone    = trim((string)($body['phone']    ?? '')) ?: null;
$country  = trim((string)($body['country']  ?? '')) ?: null;

if ($name === '' || $email === '' || $password === '') {
    ciq_error('bad_request', 'name, email, and password are required', 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    ciq_error('bad_request', 'email is not valid', 400);
}
if (mb_strlen($password) < CIQ_PASSWORD_MIN) {
    ciq_error('bad_request', 'password must be at least ' . CIQ_PASSWORD_MIN . ' characters', 400);
}
if (mb_strlen($name) > 120) {
    ciq_error('bad_request', 'name is too long', 400);
}

$pdo = Db::pdo();

$dupe = $pdo->prepare('SELECT 1 FROM users WHERE email = :email COLLATE NOCASE LIMIT 1');
$dupe->execute([':email' => $email]);
if ($dupe->fetchColumn() !== false) {
    ciq_error('email_taken', 'an account with this email already exists', 409);
}

$id   = Ulid::generate();
$hash = Password::hash($password);
$now  = gmdate('Y-m-d\TH:i:s\Z');

$pdo->beginTransaction();
try {
    $pdo->prepare(
        'INSERT INTO users (id, name, email, phone, country, password_hash,
                            kyc_status, status, agent_id, created_at, updated_at)
         VALUES (:id, :name, :email, :phone, :country, :hash,
                 "Not Submitted", "Active", NULL, :now, :now)'
    )->execute([
        ':id' => $id, ':name' => $name, ':email' => $email,
        ':phone' => $phone, ':country' => $country, ':hash' => $hash,
        ':now' => $now,
    ]);

    $pdo->prepare(
        'INSERT INTO balances (user_id, fiat_minor, fiat_currency,
                               btc_sat, eth_wei_e9, usdt_minor, card_minor, updated_at)
         VALUES (:uid, 0, "USD", 0, 0, 0, 0, :now)'
    )->execute([':uid' => $id, ':now' => $now]);

    // Seed the welcome notification atomically with the user row so the
    // bell icon has something to show on first login. Anything else we
    // ever auto-emit at signup (KYC nudge, etc.) belongs here too.
    $pdo->prepare(
        'INSERT INTO notifications (id, user_id, kind, message, read_at, created_at)
         VALUES (:nid, :uid, :kind, :msg, NULL, :now)'
    )->execute([
        ':nid'  => Ulid::generate(),
        ':uid'  => $id,
        ':kind' => 'system',
        ':msg'  => "Welcome to Chain-IQ, {$name}. Your account has been created — finish KYC to unlock deposits.",
        ':now'  => $now,
    ]);

    $pdo->commit();
} catch (\Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

// New users start at token_version = 0, baked into the very first JWT we
// hand out. No DB read needed — the INSERT above used the column default.
$token = Jwt::sign(
    [
        'sub'   => $id,
        'name'  => $name,
        'email' => $email,
        'tv'    => 0,
    ],
    Jwt::AUD_CLIENT,
    CIQ_CLIENT_JWT_TTL
);

ciq_json([
    'token'      => $token,
    'token_type' => 'Bearer',
    'expires_in' => CIQ_CLIENT_JWT_TTL,
    'user'       => [
        'id'         => $id,
        'name'       => $name,
        'email'      => $email,
        'phone'      => $phone,
        'country'    => $country,
        'kyc_status' => 'Not Submitted',
        'status'     => 'Active',
        'created_at' => $now,
    ],
], 201);
