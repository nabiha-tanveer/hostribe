<?php

function handle_balances_routes($method, $parts) {
    $action = $parts[1] ?? '';

    if ($action === 'dashboard' && $method === 'GET') {
        balances_dashboard();

    } elseif (
        $action === 'group' &&
        isset($parts[2]) &&
        ctype_digit($parts[2])
    ) {
        $group_id = (int) $parts[2];
        $sub_action = $parts[3] ?? 'balances';

        if ($sub_action === 'balances' && $method === 'GET') {
            balances_group($group_id);
        } else {
            json_error('Endpoint not found', 404);
        }

    } else {
        json_error('Endpoint not found', 404);
    }
}


function calculate_group_balances($group_id) {
    $pdo = get_db_connection();

    $stmt = $pdo->prepare("
        SELECT u.id AS user_id, u.username
        FROM group_members gm
        JOIN users u ON gm.user_id = u.id
        WHERE gm.group_id = ?
        ORDER BY u.username ASC
    ");

    $stmt->execute([$group_id]);
    $members = $stmt->fetchAll();

    $member_map = [];

    foreach ($members as $member) {
        $member_map[$member['user_id']] = [
            'user_id' => (int) $member['user_id'],
            'username' => $member['username'],
            'total_paid' => 0.0,
            'total_share' => 0.0,
            'settlements_paid' => 0.0,
            'settlements_received' => 0.0,
            'net_balance' => 0.0
        ];
    }

    $stmt = $pdo->prepare("
        SELECT paid_by AS user_id, SUM(amount) AS total_paid
        FROM expenses
        WHERE group_id = ?
        GROUP BY paid_by
    ");

    $stmt->execute([$group_id]);

    foreach ($stmt->fetchAll() as $row) {
        if (isset($member_map[$row['user_id']])) {
            $member_map[$row['user_id']]['total_paid'] =
                (float) $row['total_paid'];
        }
    }

    $stmt = $pdo->prepare("
        SELECT es.user_id, SUM(es.amount) AS total_share
        FROM expense_splits es
        JOIN expenses e ON es.expense_id = e.id
        WHERE e.group_id = ?
        GROUP BY es.user_id
    ");

    $stmt->execute([$group_id]);

    foreach ($stmt->fetchAll() as $row) {
        if (isset($member_map[$row['user_id']])) {
            $member_map[$row['user_id']]['total_share'] =
                (float) $row['total_share'];
        }
    }

    $stmt = $pdo->prepare("
        SELECT payer_id AS user_id, SUM(amount) AS total_paid
        FROM settlements
        WHERE group_id = ?
        GROUP BY payer_id
    ");

    $stmt->execute([$group_id]);

    foreach ($stmt->fetchAll() as $row) {
        if (isset($member_map[$row['user_id']])) {
            $member_map[$row['user_id']]['settlements_paid'] =
                (float) $row['total_paid'];
        }
    }

    $stmt = $pdo->prepare("
        SELECT payee_id AS user_id, SUM(amount) AS total_received
        FROM settlements
        WHERE group_id = ?
        GROUP BY payee_id
    ");

    $stmt->execute([$group_id]);

    foreach ($stmt->fetchAll() as $row) {
        if (isset($member_map[$row['user_id']])) {
            $member_map[$row['user_id']]['settlements_received'] =
                (float) $row['total_received'];
        }
    }

    foreach ($member_map as &$member) {
        $net = ($member['total_paid'] - $member['total_share'])
             + ($member['settlements_paid'] - $member['settlements_received']);

        $member['net_balance'] = round($net, 2);
    }

    unset($member);

    return array_values($member_map);
}


function calculate_suggested_settlements($balances) {
    $debtors = [];
    $creditors = [];

    foreach ($balances as $balance) {
        $net = (float) $balance['net_balance'];

        if ($net < -0.005) {
            $debtors[] = [
                'user_id' => $balance['user_id'],
                'username' => $balance['username'],
                'balance' => abs($net)
            ];

        } elseif ($net > 0.005) {
            $creditors[] = [
                'user_id' => $balance['user_id'],
                'username' => $balance['username'],
                'balance' => $net
            ];
        }
    }

    usort($debtors, function ($a, $b) {
        return $b['balance'] <=> $a['balance'];
    });

    usort($creditors, function ($a, $b) {
        return $b['balance'] <=> $a['balance'];
    });

    $suggested = [];
    $i = 0;
    $j = 0;

    while (isset($debtors[$i]) && isset($creditors[$j])) {
        $amount = min(
            $debtors[$i]['balance'],
            $creditors[$j]['balance']
        );

        $suggested[] = [
            'payer_id' => $debtors[$i]['user_id'],
            'payer_name' => $debtors[$i]['username'],
            'payee_id' => $creditors[$j]['user_id'],
            'payee_name' => $creditors[$j]['username'],
            'amount' => round($amount, 2)
        ];

        $debtors[$i]['balance'] = round(
            $debtors[$i]['balance'] - $amount,
            2
        );

        $creditors[$j]['balance'] = round(
            $creditors[$j]['balance'] - $amount,
            2
        );

        if ($debtors[$i]['balance'] <= 0.005) {
            $i++;
        }

        if ($creditors[$j]['balance'] <= 0.005) {
            $j++;
        }
    }

    return $suggested;
}


function balances_dashboard() {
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
                WHERE group_id = g.id
                AND left_at IS NULL
            ) AS member_count
        FROM `groups` g
        JOIN group_members gm ON g.id = gm.group_id
        WHERE gm.user_id = ?
        AND gm.left_at IS NULL
        ORDER BY g.created_at DESC
    ");

    $stmt->execute([$user_id]);
    $groups = $stmt->fetchAll();

    $total_you_owe = 0.0;
    $total_owed_to_you = 0.0;

    foreach ($groups as &$group) {
        $balances = calculate_group_balances($group['id']);

        foreach ($balances as $balance) {
            if ($balance['user_id'] === $user_id) {
                $user_net = $balance['net_balance'];

                $group['user_net_balance'] = $user_net;

                if ($user_net < 0) {
                    $total_you_owe += abs($user_net);
                } else {
                    $total_owed_to_you += $user_net;
                }

                break;
            }
        }
    }

    unset($group);

    json_response([
        'summary' => [
            'total_you_owe' => round($total_you_owe, 2),
            'total_owed_to_you' => round($total_owed_to_you, 2),
            'net_balance' => round(
                $total_owed_to_you - $total_you_owe,
                2
            )
        ],
        'groups' => $groups
    ]);
}


function balances_group($group_id) {
    $user_id = require_auth();
    $pdo = get_db_connection();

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

    $balances = calculate_group_balances($group_id);
    $suggested = calculate_suggested_settlements($balances);

    $stmt = $pdo->prepare("
        SELECT COALESCE(SUM(amount), 0) AS total_spending
        FROM expenses
        WHERE group_id = ?
    ");

    $stmt->execute([$group_id]);
    $total_spending = (float) $stmt->fetch()['total_spending'];

    json_response([
        'balances' => $balances,
        'suggested_settlements' => $suggested,
        'total_spending' => $total_spending
    ]);
}
