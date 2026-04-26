<?php
declare(strict_types=1);

/**
 * GET /api/client/cards
 *
 * Returns the cards issued to this user. The schema (`cards.user_id` is
 * UNIQUE) caps this at zero or one row today; we still return an array so the
 * UI's existing card-stack rendering keeps working unchanged.
 *
 * The wire format is intentionally minimal — only what the DB actually
 * persists. Sensitive fields (PAN, CVV, expiry) are *not* in the schema and
 * are *not* returned. Display-only metadata (last-4, formatted expiry,
 * cardholder name, network brand) is synthesized client-side from `id`,
 * `type`, and `issued_at` so that nothing PCI-relevant ever crosses the wire.
 *
 * 200: { cards: [
 *         { id, type, status, issued_at, issued_by },
 *         ...
 *       ] }
 * 401: missing / invalid / expired token, or wrong audience
 * 403: account suspended / blocked
 */

use CIQ\Db;
use CIQ\Middleware\AuthGuard;

$user = AuthGuard::requireClient();
$pdo  = Db::pdo();

$stmt = $pdo->prepare(
    'SELECT id, type, status, issued_at, issued_by
       FROM cards
      WHERE user_id = :uid
      ORDER BY issued_at DESC'
);
$stmt->execute([':uid' => $user['id']]);
$rows = $stmt->fetchAll();

ciq_json([
    'cards' => $rows,
]);
