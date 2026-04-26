<?php
declare(strict_types=1);

namespace CIQ\Middleware;

use CIQ\Db;
use CIQ\Jwt;

/**
 * Bearer-token guard.
 *
 *   $admin = AuthGuard::requireAdmin();    // 401 on any failure
 *   $user  = AuthGuard::requireClient();   // same, against users
 *
 * Always re-loads the row from the DB so a token cannot outlive an account
 * being disabled or deleted. Returns a sanitized profile (no password_hash).
 * The verified JWT payload is exposed under the 'token' key for downstream
 * code that needs claims like jti / office_id.
 */
final class AuthGuard
{
    /** @return array<string,mixed> */
    public static function requireAdmin(): array
    {
        $payload = self::verifiedPayload(Jwt::AUD_ADMIN);

        $stmt = Db::pdo()->prepare(
            'SELECT id, name, email, role, office_id, team_id, status,
                    last_login_at, created_at
               FROM admins
              WHERE id = :id
              LIMIT 1'
        );
        $stmt->execute([':id' => $payload['sub']]);
        $admin = $stmt->fetch();

        if (!$admin) {
            ciq_error('unauthorized', 'account no longer exists', 401);
        }
        if ($admin['status'] !== 'Active') {
            ciq_error('account_disabled', 'this account is not active', 403);
        }

        $admin['token'] = self::tokenMeta($payload);
        return $admin;
    }

    /** @return array<string,mixed> */
    public static function requireClient(): array
    {
        $payload = self::verifiedPayload(Jwt::AUD_CLIENT);

        $stmt = Db::pdo()->prepare(
            'SELECT id, name, email, phone, country, kyc_status, status,
                    agent_id, token_version, created_at, updated_at
               FROM users
              WHERE id = :id
              LIMIT 1'
        );
        $stmt->execute([':id' => $payload['sub']]);
        $user = $stmt->fetch();

        if (!$user) {
            ciq_error('unauthorized', 'account no longer exists', 401);
        }
        if ($user['status'] !== 'Active') {
            ciq_error('account_disabled', 'this account is not active', 403);
        }

        // Per-user token version check (server-side revocation). Tokens issued
        // before migration 0002 carry no `tv` claim and are treated as 0, so
        // they keep working until the user first clicks "Sign out everywhere"
        // — at which point the row's token_version goes to 1 and the old
        // tokens (still claiming tv=0) start failing here.
        $tokenTv = (int)($payload['tv'] ?? 0);
        $userTv  = (int)$user['token_version'];
        if ($tokenTv !== $userTv) {
            ciq_error('unauthorized', 'session has been revoked', 401);
        }

        // token_version is an internal field; don't surface it to handlers.
        unset($user['token_version']);

        $user['token'] = self::tokenMeta($payload);
        return $user;
    }

    // ------------------------------------------------------------------ shared

    /**
     * Pull the bearer, verify it for the given audience, return the payload.
     * Bails with 401 on any failure so callers don't have to.
     *
     * @return array<string,mixed>
     */
    private static function verifiedPayload(string $audience): array
    {
        $token = self::extractBearer();
        if ($token === null) {
            ciq_error('unauthorized', 'missing or malformed Authorization header', 401);
        }

        try {
            $payload = Jwt::verify($token, $audience);
        } catch (\Throwable $e) {
            ciq_error('unauthorized', 'invalid token: ' . $e->getMessage(), 401);
        }

        $sub = $payload['sub'] ?? null;
        if (!is_string($sub) || $sub === '') {
            ciq_error('unauthorized', 'token missing subject', 401);
        }
        return $payload;
    }

    /**
     * @param  array<string,mixed> $payload
     * @return array<string,mixed>
     */
    private static function tokenMeta(array $payload): array
    {
        return [
            'aud' => $payload['aud'],
            'iat' => $payload['iat'],
            'exp' => $payload['exp'],
            'jti' => $payload['jti'] ?? null,
        ];
    }

    /**
     * Pulls the bearer token out of the request. Tries every header name
     * PHP might surface depending on SAPI (built-in server, FPM, mod_php,
     * Apache rewrite). Returns null if no usable token is present.
     */
    private static function extractBearer(): ?string
    {
        $candidates = [
            $_SERVER['HTTP_AUTHORIZATION']          ?? null,
            $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null,
        ];

        if (function_exists('getallheaders')) {
            foreach (getallheaders() as $k => $v) {
                if (strcasecmp($k, 'Authorization') === 0) {
                    $candidates[] = $v;
                }
            }
        }

        foreach ($candidates as $header) {
            if (!is_string($header) || $header === '') {
                continue;
            }
            if (preg_match('/^\s*Bearer\s+(\S+)\s*$/i', $header, $m)) {
                return $m[1];
            }
        }
        return null;
    }
}
