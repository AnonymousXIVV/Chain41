<?php
declare(strict_types=1);

/**
 * DELETE /api/admin/teams/{id}
 *
 * Hard-deletes a team. Refuses if any staff are still attached to keep the
 * cascade from silently nulling references.
 *
 * Authorization:
 *   Super Admin   — any team
 *   Office Mgr    — only teams in own office
 *   Team Leader   — 403
 *   Agent         — 403
 *
 * URL segment: {id} → $_GET['team_id']
 *
 * 200: { deleted: true, team_id }
 * 409 if staff still reference the team.
 */

use CIQ\AuditLog;
use CIQ\Db;
use CIQ\Middleware\AuthGuard;

$actor = AuthGuard::requireAdmin();
$role  = $actor['role'];
$callerOffice = $actor['office_id'] ?? null;

if (!in_array($role, ['Super Admin', 'Office Manager'], true)) {
    ciq_error('forbidden', 'only Super Admin and Office Manager may delete teams', 403);
}
if ($role === 'Office Manager' && $callerOffice === null) {
    ciq_error('forbidden', 'Office Manager account has no office assigned', 403);
}

$teamId = trim((string)($_GET['team_id'] ?? ''));
if ($teamId === '') {
    ciq_error('bad_request', 'team id is required', 400);
}

$pdo = Db::pdo();

$stmt = $pdo->prepare(
    'SELECT id, office_id, name FROM teams WHERE id = :id LIMIT 1'
);
$stmt->execute([':id' => $teamId]);
$team = $stmt->fetch();
if (!$team) {
    ciq_error('not_found', 'team not found', 404);
}

if ($role === 'Office Manager' && $team['office_id'] !== $callerOffice) {
    ciq_error('forbidden', 'cannot delete teams in another office', 403);
}

$staffCountStmt = $pdo->prepare('SELECT COUNT(*) FROM admins WHERE team_id = :tid');
$staffCountStmt->execute([':tid' => $teamId]);
$staffCount = (int)$staffCountStmt->fetchColumn();

if ($staffCount > 0) {
    ciq_error(
        'conflict',
        sprintf('team still has %d staff member(s); reassign or remove them first', $staffCount),
        409
    );
}

$pdo->beginTransaction();
try {
    $pdo->prepare('DELETE FROM teams WHERE id = :id')
        ->execute([':id' => $teamId]);

    AuditLog::record([
        'action'         => 'admin.team_delete',
        'actor_admin_id' => $actor['id'],
        'actor_role'     => $role,
        'before'         => [
            'id'        => $teamId,
            'name'      => $team['name'],
            'office_id' => $team['office_id'],
        ],
    ]);

    $pdo->commit();
} catch (\Throwable $e) {
    $pdo->rollBack();
    throw $e;
}

ciq_json(['deleted' => true, 'team_id' => $teamId]);
