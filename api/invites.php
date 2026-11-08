<?php

function handle_invites_routes($method, $parts) {
    $action = $parts[1] ?? '';

    if ($action === 'pending' && $method === 'GET') {
        invites_pending();

    } elseif (
        ctype_digit($action) &&
        (int) $action > 0 &&
        ($parts[2] ?? '') === 'respond' &&
        $method === 'POST'
    ) {
        invites_respond((int) $action);

    } else {
        json_error('Endpoint not found', 404);
    }
}


function handle_group_invite($group_id) {
    $user_id = require_auth();
    $data = get_request_data();

    $email = $data['email'] ?? '';

    if (!is_string($email)) {
        json_error('Please provide a valid email address');
    }

    $email = strtolower(trim($email));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 191) {
        json_error('Please provide a valid email address');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id FROM group_members
         WHERE group_id = ? AND user_id = ? AND left_at IS NULL"
    );

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You must be an active member of this group to invite others', 403);
    }

    $stmt = $pdo->prepare("
        SELECT gm.id
        FROM group_members gm
        JOIN users u ON gm.user_id = u.id
        WHERE gm.group_id = ?
        AND u.email = ?
        AND gm.left_at IS NULL
    ");

    $stmt->execute([$group_id, $email]);

    if ($stmt->fetch()) {
        json_error('This user is already a member of this group');
    }

    $stmt = $pdo->prepare("
        SELECT id FROM group_invitations
        WHERE group_id = ?
        AND invited_email = ?
        AND status = 'pending'
    ");

    $stmt->execute([$group_id, $email]);

    if ($stmt->fetch()) {
        json_error('An invitation is already pending for this email');
    }

    $stmt = $pdo->prepare("
        INSERT INTO group_invitations
            (group_id, inviter_id, invited_email, status)
        VALUES (?, ?, ?, 'pending')
    ");

    $stmt->execute([$group_id, $user_id, $email]);

    json_response([
        'success' => true,
        'message' => "Invitation created for {$email}"
    ], 201);
}


function invites_pending() {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT email FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        json_error('User not found', 404);
    }

    $stmt = $pdo->prepare("
        SELECT
            gi.id,
            gi.group_id,
            gi.created_at,
            g.group_name,
            u.username AS inviter_name
        FROM group_invitations gi
        JOIN `groups` g ON gi.group_id = g.id
        JOIN users u ON gi.inviter_id = u.id
        WHERE gi.invited_email = ?
        AND gi.status = 'pending'
        ORDER BY gi.created_at DESC
    ");

    $stmt->execute([$user['email']]);

    json_response([
        'invitations' => $stmt->fetchAll()
    ]);
}


function invites_respond($invite_id) {
    $user_id = require_auth();
    $data = get_request_data();

    $action = $data['action'] ?? '';

    if (!is_string($action)) {
        json_error('Action must be accept or ignore');
    }

    $action = strtolower(trim($action));

    if (!in_array($action, ['accept', 'ignore'], true)) {
        json_error('Action must be accept or ignore');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT email FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        json_error('User not found', 404);
    }

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            SELECT id, group_id
            FROM group_invitations
            WHERE id = ?
            AND invited_email = ?
            AND status = 'pending'
            FOR UPDATE
        ");

        $stmt->execute([$invite_id, $user['email']]);
        $invite = $stmt->fetch();

        if (!$invite) {
            $pdo->rollBack();
            json_error('Invitation not found or already responded to', 404);
        }

        $group_id = (int) $invite['group_id'];

        if ($action === 'accept') {
            $stmt = $pdo->prepare("
                INSERT INTO group_members (group_id, user_id)
                VALUES (?, ?)
                ON DUPLICATE KEY UPDATE
                    left_at = NULL,
                    joined_at = CURRENT_TIMESTAMP
            ");

            $stmt->execute([$group_id, $user_id]);
            $status = 'accepted';

        } else {
            $status = 'ignored';
        }

        $stmt = $pdo->prepare("
            UPDATE group_invitations
            SET status = ?, responded_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");

        $stmt->execute([$status, $invite_id]);

        $pdo->commit();

        json_response([
            'success' => true,
            'action' => $action,
            'message' => $action === 'accept'
                ? 'Invitation accepted! Welcome to the group.'
                : 'Invitation dismissed',
            'group_id' => $action === 'accept' ? $group_id : null
        ]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not process the invitation. Please try again.', 500);
    }
}
