
<?php

function handle_expenses_routes($method, $parts) {
    $route = $parts[1] ?? '';

    if ($route === 'group' && isset($parts[2]) && ctype_digit($parts[2])) {
        if ($method !== 'GET') {
            json_error('Method not allowed', 405);
        }

        expenses_list_by_group((int) $parts[2]);
        return;
    }

    if (ctype_digit($route)) {
        $expense_id = (int) $route;

        if ($method === 'GET') {
            expenses_get($expense_id);
        } elseif ($method === 'PUT') {
            expenses_update($expense_id);
        } elseif ($method === 'DELETE') {
            expenses_delete($expense_id);
        } else {
            json_error('Method not allowed', 405);
        }

        return;
    }

    if ($route === '' && $method === 'POST') {
        expenses_create();
        return;
    }

    json_error('Endpoint not found', 404);
}


function is_group_member($pdo, $group_id, $user_id) {
    $stmt = $pdo->prepare("
        SELECT id
        FROM group_members
        WHERE group_id = ?
        AND user_id = ?
        AND left_at IS NULL
    ");

    $stmt->execute([$group_id, $user_id]);

    return (bool) $stmt->fetch();
}


function expenses_list_by_group($group_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    if (!is_group_member($pdo, $group_id, $user_id)) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare("
        SELECT
            e.id,
            e.group_id,
            e.paid_by,
            e.description,
            e.amount,
            e.expense_date,
            e.split_type,
            u.username AS payer_name
        FROM expenses e
        JOIN users u ON e.paid_by = u.id
        WHERE e.group_id = ?
        ORDER BY e.expense_date DESC, e.id DESC
    ");

    $stmt->execute([$group_id]);
    $expenses = $stmt->fetchAll();

    if (!empty($expenses)) {
        $expense_ids = array_column($expenses, 'id');
        $placeholders = implode(',', array_fill(0, count($expense_ids), '?'));

        $stmt = $pdo->prepare("
            SELECT
                es.expense_id,
                es.user_id,
                es.amount,
                u.username
            FROM expense_splits es
            JOIN users u ON es.user_id = u.id
            WHERE es.expense_id IN ($placeholders)
            ORDER BY u.username ASC
        ");

        $stmt->execute($expense_ids);
        $splits = $stmt->fetchAll();

        $splits_by_expense = [];

        foreach ($splits as $split) {
            $splits_by_expense[$split['expense_id']][] = [
                'user_id' => (int) $split['user_id'],
                'username' => $split['username'],
                'amount' => (float) $split['amount']
            ];
        }

        foreach ($expenses as &$expense) {
            $expense['id'] = (int) $expense['id'];
            $expense['group_id'] = (int) $expense['group_id'];
            $expense['paid_by'] = (int) $expense['paid_by'];
            $expense['amount'] = (float) $expense['amount'];
            $expense['splits'] = $splits_by_expense[$expense['id']] ?? [];
        }

        unset($expense);
    }

    json_response(['expenses' => $expenses]);
}


function expenses_get($expense_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT
            e.id,
            e.group_id,
            e.paid_by,
            e.description,
            e.amount,
            e.expense_date,
            e.split_type,
            u.username AS payer_name
        FROM expenses e
        JOIN users u ON e.paid_by = u.id
        WHERE e.id = ?
    ");

    $stmt->execute([$expense_id]);
    $expense = $stmt->fetch();

    if (!$expense) {
        json_error('Expense not found', 404);
    }

    if (!is_group_member($pdo, $expense['group_id'], $user_id)) {
        json_error('You are not an active member of this group', 403);
    }

    $stmt = $pdo->prepare("
        SELECT
            es.user_id,
            es.amount,
            u.username
        FROM expense_splits es
        JOIN users u ON es.user_id = u.id
        WHERE es.expense_id = ?
        ORDER BY u.username ASC
    ");

    $stmt->execute([$expense_id]);
    $splits = $stmt->fetchAll();

    $expense['id'] = (int) $expense['id'];
    $expense['group_id'] = (int) $expense['group_id'];
    $expense['paid_by'] = (int) $expense['paid_by'];
    $expense['amount'] = (float) $expense['amount'];

    foreach ($splits as &$split) {
        $split['user_id'] = (int) $split['user_id'];
        $split['amount'] = (float) $split['amount'];
    }

    unset($split);

    $expense['splits'] = $splits;

    json_response(['expense' => $expense]);
}


function expenses_create() {
    $user_id = require_auth();
    $data = get_request_data();
    $pdo = get_db_connection();

    $group_id = (int) ($data['group_id'] ?? 0);
    $description = $data['description'] ?? '';
    $amount_input = $data['amount'] ?? '';
    $paid_by = (int) ($data['paid_by'] ?? $user_id);
    $expense_date = $data['expense_date'] ?? date('Y-m-d');
    $split_type = strtoupper(trim(is_string($data['split_type'] ?? 'EQUAL') ? ($data['split_type'] ?? 'EQUAL') : ''));
    $raw_splits = $data['splits'] ?? [];

    if (!is_string($description) || !is_string($expense_date)) {
        json_error('Invalid description or expense date');
    }

    $description = trim($description);
    $expense_date = trim($expense_date);

    if (!in_array($split_type, ['EQUAL', 'EXACT'], true)) {
        json_error('Invalid split type');
    }

    if (
        $group_id <= 0 ||
        $description === '' ||
        strlen($description) > 255 ||
        !is_valid_amount($amount_input) ||
        !is_valid_date($expense_date)
    ) {
        json_error('Enter a valid group, description, amount, and date');
    }

    if (!is_group_member($pdo, $group_id, $user_id)) {
        json_error('You are not an active member of this group', 403);
    }

    if (!is_group_member($pdo, $group_id, $paid_by)) {
        json_error('Payer must be an active member of this group');
    }

    $amount = (float) $amount_input;

    $splits = process_and_validate_splits(
        $split_type,
        $amount,
        $raw_splits,
        $group_id
    );

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            INSERT INTO expenses
                (group_id, paid_by, description, amount, expense_date, split_type)
            VALUES (?, ?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $group_id,
            $paid_by,
            $description,
            $amount,
            $expense_date,
            $split_type
        ]);

        $expense_id = (int) $pdo->lastInsertId();

        $stmt = $pdo->prepare("
            INSERT INTO expense_splits
                (expense_id, group_id, user_id, amount)
            VALUES (?, ?, ?, ?)
        ");

        foreach ($splits as $split) {
            $stmt->execute([
                $expense_id,
                $group_id,
                $split['user_id'],
                $split['amount']
            ]);
        }

        $pdo->commit();

        json_response([
            'success' => true,
            'expense_id' => $expense_id,
            'message' => 'Expense added successfully'
        ], 201);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not save the expense. Please try again.', 500);
    }
}


function expenses_update($expense_id) {
    $user_id = require_auth();
    $data = get_request_data();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT
            id, group_id, description, amount,
            paid_by, expense_date, split_type
        FROM expenses
        WHERE id = ?
    ");

    $stmt->execute([$expense_id]);
    $expense = $stmt->fetch();

    if (!$expense) {
        json_error('Expense not found', 404);
    }

    $group_id = (int) $expense['group_id'];

    if (!is_group_member($pdo, $group_id, $user_id)) {
        json_error('You are not an active member of this group', 403);
    }

    $description = $data['description'] ?? $expense['description'];
    $amount_input = $data['amount'] ?? $expense['amount'];
    $paid_by = (int) ($data['paid_by'] ?? $expense['paid_by']);
    $expense_date = $data['expense_date'] ?? $expense['expense_date'];
    $split_type_input = $data['split_type'] ?? $expense['split_type'];
    $raw_splits = $data['splits'] ?? null;

    if (!is_string($description) || !is_string($expense_date) || !is_string($split_type_input)) {
        json_error('Invalid expense data');
    }

    $description = trim($description);
    $expense_date = trim($expense_date);
    $split_type = strtoupper(trim($split_type_input));

    if (!in_array($split_type, ['EQUAL', 'EXACT'], true)) {
        json_error('Invalid split type');
    }

    if (
        $description === '' ||
        strlen($description) > 255 ||
        !is_valid_amount($amount_input) ||
        !is_valid_date($expense_date)
    ) {
        json_error('Enter a valid description, amount, and date');
    }

    if (!is_group_member($pdo, $group_id, $paid_by)) {
        json_error('Payer must be an active member of this group');
    }

    if ($raw_splits === null) {
        $stmt = $pdo->prepare("
            SELECT user_id, amount
            FROM expense_splits
            WHERE expense_id = ?
        ");

        $stmt->execute([$expense_id]);
        $raw_splits = $stmt->fetchAll();
    }

    $amount = (float) $amount_input;

    $splits = process_and_validate_splits(
        $split_type,
        $amount,
        $raw_splits,
        $group_id
    );

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            UPDATE expenses
            SET description = ?,
                amount = ?,
                paid_by = ?,
                expense_date = ?,
                split_type = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $description,
            $amount,
            $paid_by,
            $expense_date,
            $split_type,
            $expense_id
        ]);

        $stmt = $pdo->prepare("
            DELETE FROM expense_splits
            WHERE expense_id = ?
        ");

        $stmt->execute([$expense_id]);

        $stmt = $pdo->prepare("
            INSERT INTO expense_splits
                (expense_id, group_id, user_id, amount)
            VALUES (?, ?, ?, ?)
        ");

        foreach ($splits as $split) {
            $stmt->execute([
                $expense_id,
                $group_id,
                $split['user_id'],
                $split['amount']
            ]);
        }

        $pdo->commit();

        json_response([
            'success' => true,
            'message' => 'Expense updated successfully'
        ]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not update the expense. Please try again.', 500);
    }
}


function expenses_delete($expense_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT group_id
        FROM expenses
        WHERE id = ?
    ");

    $stmt->execute([$expense_id]);
    $expense = $stmt->fetch();

    if (!$expense) {
        json_error('Expense not found', 404);
    }

    $group_id = (int) $expense['group_id'];

    if (!is_group_member($pdo, $group_id, $user_id)) {
        json_error('You are not an active member of this group', 403);
    }

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            DELETE FROM expenses
            WHERE id = ?
        ");

        $stmt->execute([$expense_id]);

        $pdo->commit();

        json_response([
            'success' => true,
            'message' => 'Expense deleted successfully'
        ]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());
        json_error('Could not delete the expense. Please try again.', 500);
    }
}


function process_and_validate_splits($split_type, $total_amount, $raw_splits, $group_id) {
    if (!is_array($raw_splits) || empty($raw_splits)) {
        json_error('At least one member must be selected for expense split');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT user_id
        FROM group_members
        WHERE group_id = ?
        AND left_at IS NULL
    ");

    $stmt->execute([$group_id]);

    $valid_members = array_map(
        'intval',
        array_column($stmt->fetchAll(), 'user_id')
    );

    $final_splits = [];

    if ($split_type === 'EQUAL') {
        $member_ids = [];

        foreach ($raw_splits as $item) {
            if (is_array($item)) {
                $member_id = filter_var(
                    $item['user_id'] ?? null,
                    FILTER_VALIDATE_INT
                );
            } else {
                $member_id = filter_var($item, FILTER_VALIDATE_INT);
            }

            if (
                $member_id !== false &&
                $member_id > 0 &&
                in_array($member_id, $valid_members, true)
            ) {
                $member_ids[] = $member_id;
            }
        }

        $member_ids = array_values(array_unique($member_ids));
        $count = count($member_ids);

        if ($count === 0) {
            json_error('Please select at least one valid group member');
        }

        $base_share = floor(($total_amount / $count) * 100) / 100;
        $remainder = round($total_amount - ($base_share * $count), 2);

        foreach ($member_ids as $index => $member_id) {
            $share = $base_share;

            if ($index === 0) {
                $share = round($share + $remainder, 2);
            }

            if ($share <= 0) {
                json_error('Expense amount is too small to split between selected members');
            }

            $final_splits[] = [
                'user_id' => $member_id,
                'amount' => $share
            ];
        }

    } else {
        $sum_cents = 0;
        $total_cents = (int) round($total_amount * 100);
        $seen_members = [];

        foreach ($raw_splits as $item) {
            if (!is_array($item)) {
                json_error('Invalid exact split data');
            }

            $member_id = filter_var(
                $item['user_id'] ?? null,
                FILTER_VALIDATE_INT
            );

            $share_input = $item['amount'] ?? null;

            if (
                $member_id === false ||
                $member_id <= 0 ||
                !in_array($member_id, $valid_members, true) ||
                !is_valid_amount($share_input)
            ) {
                json_error('Each exact split must have a valid group member and amount');
            }

            if (isset($seen_members[$member_id])) {
                json_error('A member cannot be added more than once');
            }

            $seen_members[$member_id] = true;

            $share = round((float) $share_input, 2);
            $share_cents = (int) round($share * 100);

            $final_splits[] = [
                'user_id' => $member_id,
                'amount' => $share
            ];

            $sum_cents += $share_cents;
        }

        if ($sum_cents !== $total_cents) {
            json_error(
                'Total of exact splits must equal total expense amount'
            );
        }
    }

    return $final_splits;
}
