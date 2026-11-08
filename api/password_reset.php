<?php

function handle_password_reset_routes($method, $parts) {
    if ($method !== 'POST') {
        json_error('Method not allowed', 405);
    }

    $action = $parts[1] ?? '';

    if ($action !== 'reset') {
        json_error('Unknown password reset endpoint', 404);
    }

    password_reset_direct();
}


function password_reset_direct() {
    $data = get_request_data();

    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';

    if (!is_string($email) || !is_string($password)) {
        json_error('Invalid input');
    }

    $email = strtolower(trim($email));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 191) {
        json_error('Please enter a valid email address');
    }

    if (strlen($password) < 6 || strlen($password) > 255) {
        json_error('Password must be between 6 and 255 characters');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id FROM users WHERE email = ? LIMIT 1"
    );

    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user) {
        json_error('No account was found with that email address', 404);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare(
        "UPDATE users SET password_hash = ? WHERE id = ?"
    );

    $stmt->execute([$hash, $user['id']]);

    json_response([
        'success' => true,
        'message' => 'Password reset successfully! You can now log in with your new password.'
    ]);
}
