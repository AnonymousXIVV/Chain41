<?php
declare(strict_types=1);

/**
 * DELETE /api/admin/offices/{id}
 *
 * Hard-deletes an office. Refuses if the office still has staff or teams,
 * to avoid silently orphaning records via SET NULL cascades.
 *
 * Authorization: Super Admin only.
 *
 * URL segment: {id} → $_GET['office_id']
 *
 * 200: { deleted: true, office_id }
 * 403: caller is not Super Admin
 * 404: office not found
 * 409: office still has staff or teams attached
 */

use CIQ\AuditLog;
use CIQ\Db;
use CIQ\Middleware\AuthGuard;

$actor = AuthGuard::requireAdmin();
if ($actor['role'] !== 'Super Admin') {
    ciq_error('forbidden', 'only Super Admin may delete offices', 403);
}

$officeId = trim((string)($_GET['office_id'] ?? ''));
if ($officeId === '') {
    ciq_error('bad_request', 'office id is required', 400);
}

$pdo = Db::pdo();

$stmt = $pdo->prepare('SELECT id, name FROM offices WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $officeId]);
$office = $stmt->fetch();
if (!$office) {
    ciq_error('not_found', 'office not found', 404);
}

// Refuse if any staff or teams still reference this office.
$staffCountStmt = $pdo->prepare('SELECT COUNT(*) FROM admins WHERE office_id = :oid');
$staffCountStmt->execute([':oid' => $officeId]);
$staffCount = (int)$staffCountStmt->fetchColumn();

$teamCountStmt = $pdo->prepare('SELECT COUNT(*) FROM teams WHERE office_id = :oid');
$teamCountStmt->execute([':oid' => $officeId]);
$teamCount = (int)$teamCountStmt->fetchColumn();

if ($staffCount > 0 || $teamCount > 0) {
    ciq_error(
        'conflict',
        sprintf(
            'office still has %d team(s) and %d staff member(s); reassign or delete them first',
            $teamCount,
            $staffCount
        ),
        409
    );
}

$pdo->beginTransaction();
try {
    $pdo->prepare('DELETE FROM offices WHERE id = :id')
        ->execute([':id' => $officeId]);

    AuditLog::record([
        'action'         => 'admin.office_delete',
        'actor_admin_id' => $actor['id'],
        'actor_role'     => $actor['role'],
        'before'         => ['id' => $officeId, 'name' => $office['name']],
    ]);

    $pdo->commit();
} catch (\Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

ciq_json(['deleted' => true, 'office_id' => $officeId]);
