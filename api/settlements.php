<?php

function handle_settlements_routes($method, $parts) {
    if ($method === 'POST') {
        settlements_create();
    } else {
        json_error('Method not allowed', 405);
    }
}


function settlements_create() {
    $user_id = require_auth();
    $data = get_request_data();
    $pdo = get_db_connection();

    $group_id = (int) ($data['group_id'] ?? 0);
    $payer_id = (int) ($data['payer_id'] ?? 0);
    $payee_id = (int) ($data['payee_id'] ?? 0);
    $amount_input = $data['amount'] ?? '';
    $notes = $data['notes'] ?? '';

    if (!is_string($notes)) {
        json_error('Invalid settlement notes');
    }

    $notes = trim($notes);

    if (
        $group_id <= 0 ||
        $payer_id <= 0 ||
        $payee_id <= 0 ||
        !is_valid_amount($amount_input) ||
        strlen($notes) > 255
    ) {
        json_error('Group, payer, payee, and a valid amount are required');
    }

    if ($payer_id === $payee_id) {
        json_error('Payer and payee cannot be the same member');
    }

    $amount = (float) $amount_input;

    $stmt = $pdo->prepare("
        SELECT id
        FROM group_members
        WHERE group_id = ?
        AND user_id = ?
        AND left_at IS NULL
    ");

    $stmt->execute([$group_id, $user_id]);

    if (!$stmt->fetch()) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare("
        SELECT user_id
        FROM group_members
        WHERE group_id = ?
        AND user_id IN (?, ?)
        AND left_at IS NULL
    ");

    $stmt->execute([$group_id, $payer_id, $payee_id]);
    $members = $stmt->fetchAll(PDO::FETCH_COLUMN);

    if (count($members) !== 2) {
        json_error('Both payer and payee must be active members of this group');
    }

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            INSERT INTO settlements
                (group_id, payer_id, payee_id, amount, notes)
            VALUES (?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $group_id,
            $payer_id,
            $payee_id,
            $amount,
            $notes ?: null
        ]);

        $settlement_id = (int) $pdo->lastInsertId();

        $pdo->commit();

        json_response([
            'success' => true,
            'settlement_id' => $settlement_id,
            'message' => 'Payment settlement recorded successfully'
        ], 201);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not record the settlement. Please try again.', 500);
    }
}
