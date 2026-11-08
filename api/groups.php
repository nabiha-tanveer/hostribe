<?php

function handle_groups_routes($method, $parts) {
    $group_id = isset($parts[1]) && ctype_digit($parts[1]) ? (int) $parts[1] : null;
    $action = $parts[2] ?? '';

    if ($group_id) {
        if ($action === '' && $method === 'GET') {
            groups_get($group_id);

        } elseif ($action === '' && $method === 'PUT') {
            groups_update($group_id);

        } elseif ($action === 'leave' && $method === 'POST') {
            groups_leave($group_id);

        } elseif ($action === 'invite' && $method === 'POST') {
            require_once __DIR__ . '/invites.php';
            handle_group_invite($group_id);

        } elseif ($action === 'members' && $method === 'GET') {
            groups_members($group_id);

        } else {
            json_error('Endpoint not found', 404);
        }

    } else {
        $sub = $parts[1] ?? '';

        if ($sub === 'create' && $method === 'POST') {
            groups_create();

        } elseif ($sub === '' && $method === 'GET') {
            groups_list();

        } else {
            json_error('Endpoint not found', 404);
        }
    }
}


function groups_create() {
    $user_id = require_auth();
    $data = get_request_data();

    $group_name = is_string($data['group_name'] ?? null) ? trim($data['group_name']) : '';

    if (strlen($group_name) < 1 || strlen($group_name) > 100) {
        json_error('Group name must be between 1 and 100 characters');
    }

    $pdo = get_db_connection();

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare(
            "INSERT INTO `groups` (group_name, created_by)
             VALUES (?, ?)"
        );

        $stmt->execute([$group_name, $user_id]);

        $group_id = (int) $pdo->lastInsertId();

        $stmt = $pdo->prepare(
            "INSERT INTO group_members (group_id, user_id)
             VALUES (?, ?)"
        );

        $stmt->execute([$group_id, $user_id]);

        $pdo->commit();

        $stmt = $pdo->prepare(
            "SELECT id, group_name, created_by, created_at
             FROM `groups` WHERE id = ?"
        );

        $stmt->execute([$group_id]);

        json_response(['group' => $stmt->fetch()], 201);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not create the group. Please try again.', 500);
    }
}


function groups_list() {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT
            g.id,
            g.group_name,
            g.created_by,
            g.created_at,
            (
                SELECT COUNT(*)
                FROM group_members
                WHERE group_id = g.id AND left_at IS NULL
            ) AS member_count
        FROM `groups` g
        JOIN group_members gm ON g.id = gm.group_id
        WHERE gm.user_id = ? AND gm.left_at IS NULL
        ORDER BY g.created_at DESC
    ");

    $stmt->execute([$user_id]);

    json_response(['groups' => $stmt->fetchAll()]);
}


function groups_get($group_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id, group_name, created_by, created_at
         FROM `groups` WHERE id = ?"
    );

    $stmt->execute([$group_id]);
    $group = $stmt->fetch();

    if (!$group) {
        json_error('Group not found', 404);
    }

    $stmt = $pdo->prepare(
        "SELECT id FROM group_members
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare("
        SELECT u.id, u.username, u.email, gm.joined_at
        FROM users u
        JOIN group_members gm ON u.id = gm.user_id
        WHERE gm.group_id = ? AND gm.left_at IS NULL
        ORDER BY u.username ASC
    ");

    $stmt->execute([$group_id]);

    json_response([
        'group' => $group,
        'members' => $stmt->fetchAll()
    ]);
}


function groups_update($group_id) {
    $user_id = require_auth();
    $data = get_request_data();

    $group_name = is_string($data['group_name'] ?? null) ? trim($data['group_name']) : '';

    if (strlen($group_name) < 1 || strlen($group_name) > 100) {
        json_error('Group name must be between 1 and 100 characters');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id FROM group_members
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare(
        "UPDATE `groups` SET group_name = ? WHERE id = ?"
    );

    $stmt->execute([$group_name, $group_id]);

    json_response([
        'success' => true,
        'message' => 'Group updated successfully'
    ]);
}


function groups_members($group_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id FROM group_members
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare("
        SELECT u.id, u.username, u.email, gm.joined_at
        FROM users u
        JOIN group_members gm ON u.id = gm.user_id
        WHERE gm.group_id = ? AND gm.left_at IS NULL
        ORDER BY u.username ASC
    ");

    $stmt->execute([$group_id]);

    json_response(['members' => $stmt->fetchAll()]);
}


function groups_leave($group_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id FROM group_members
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You are not an active member of this group', 400);
    }

    require_once __DIR__ . '/balances.php';

    $balances = calculate_group_balances($group_id);
    $user_net = 0;

    foreach ($balances as $balance) {
        if ((int) $balance['user_id'] === $user_id) {
            $user_net = (float) $balance['net_balance'];
            break;
        }
    }

    if (abs($user_net) > 0.005) {
        $formatted = number_format(abs($user_net), 2);

        if ($user_net < 0) {
            json_error(
                "Cannot leave group: you owe {$formatted}. Settle up before leaving."
            );
        }

        json_error(
            "Cannot leave group: you are owed {$formatted}. Settle up before leaving."
        );
    }

    $stmt = $pdo->prepare(
        "UPDATE group_members
         SET left_at = CURRENT_TIMESTAMP
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    json_response([
        'success' => true,
        'message' => 'You have left the group'
    ]);
}
