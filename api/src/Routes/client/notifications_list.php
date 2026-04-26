<?php
declare(strict_types=1);

/**
 * GET /api/client/notifications
 *
 * Returns this user's notifications, newest first, plus a server-authoritative
 * `unread_count`. The unread number is computed in SQL (not from the array)
 * so it stays correct once we add pagination.
 *
 * 200: { notifications: [{ id, kind, message, read_at, created_at }, ...],
 *        unread_count: <int> }
 * 401: missing / invalid / expired token, or wrong audience
 * 403: account suspended / blocked
 */

use CIQ\Db;
use CIQ\Middleware\AuthGuard;

$user = AuthGuard::requireClient();
$pdo  = Db::pdo();

// Hard cap so we don't dump thousands of rows on a chatty account. UI can
// add pagination later; for now 200 is well above what any real user will
// accumulate before the read-all sweep.
$listStmt = $pdo->prepare(
    'SELECT id, kind, message, read_at, created_at
       FROM notifications
      WHERE user_id = :uid
      ORDER BY created_at DESC, id DESC
      LIMIT 200'
);
$listStmt->execute([':uid' => $user['id']]);
$rows = $listStmt->fetchAll();

$countStmt = $pdo->prepare(
    'SELECT COUNT(*)
       FROM notifications
      WHERE user_id = :uid
        AND read_at IS NULL'
);
$countStmt->execute([':uid' => $user['id']]);
$unread = (int)$countStmt->fetchColumn();

ciq_json([
    'notifications' => $rows,
    'unread_count'  => $unread,
]);
