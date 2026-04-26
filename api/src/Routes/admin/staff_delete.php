<?php
declare(strict_types=1);

/**
 * DELETE /api/admin/staff/{id}
 *
 * Soft-deletes a staff account by setting status='Disabled'. Hard delete
 * would orphan audit/cards rows that reference the admin id; "Disabled" is
 * the canonical terminal state from the schema CHECK constraint.
 *
 * Disabled accounts cannot log in (AuthGuard refuses status != 'Active') and
 * never come back. To temporarily lock someone out, use staff_block instead.
 *
 * Authorization: Super Admin only.
 *
 * URL segment: {id} → $_GET['staff_id']
 *
 * 200: { staff: { id, name, role, status: 'Disabled' } }
 * 409 if already Disabled.
 */

use CIQ\AuditLog;
use CIQ\Db;
use CIQ\Middleware\AuthGuard;

$actor = AuthGuard::requireAdmin();
if ($actor['role'] !== 'Super Admin') {
    ciq_error('forbidden', 'only Super Admin may disable staff accounts', 403);
}

$staffId = trim((string)($_GET['staff_id'] ?? ''));
if ($staffId === '') {
    ciq_error('bad_request', 'staff id is required', 400);
}
if ($staffId === $actor['id']) {
    ciq_error('forbidden', 'cannot disable your own account', 403);
}

$pdo = Db::pdo();

$stmt = $pdo->prepare(
    'SELECT id, name, role, status FROM admins WHERE id = :id LIMIT 1'
);
$stmt->execute([':id' => $staffId]);
$target = $stmt->fetch();
if (!$target) {
    ciq_error('not_found', 'staff not found', 404);
}

if ($target['role'] === 'Super Admin') {
    ciq_error('forbidden', 'cannot disable a Super Admin', 403);
}

if ($target['status'] === 'Disabled') {
    ciq_error('conflict', 'staff is already Disabled', 409);
}

$pdo->beginTransaction();
try {
    $pdo->prepare("UPDATE admins SET status = 'Disabled' WHERE id = :id")
        ->execute([':id' => $staffId]);

    AuditLog::record([
        'action'          => 'admin.staff_delete',
        'actor_admin_id'  => $actor['id'],
        'actor_role'      => $actor['role'],
        'target_admin_id' => $staffId,
        'before'          => ['status' => $target['status']],
        'after'           => ['status' => 'Disabled'],
    ]);

    $pdo->commit();
} catch (\Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

ciq_json([
    'staff' => [
        'id'     => $staffId,
        'name'   => $target['name'],
        'role'   => $target['role'],
        'status' => 'Disabled',
    ],
]);
