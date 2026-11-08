<?php

function handle_auth_routes($method, $parts) {
    $action = $parts[1] ?? '';

    switch ($action) {
        case 'signup':
            if ($method !== 'POST') json_error('Method not allowed', 405);
            auth_signup();
            break;

        case 'login':
            if ($method !== 'POST') json_error('Method not allowed', 405);
            auth_login();
            break;

        case 'me':
            if ($method !== 'GET') json_error('Method not allowed', 405);
            auth_me();
            break;

        case 'update-profile':
            if (!in_array($method, ['POST', 'PUT'], true)) {
                json_error('Method not allowed', 405);
            }
            auth_update_profile();
            break;

        case 'logout':
            if ($method !== 'POST') json_error('Method not allowed', 405);
            auth_logout();
            break;

        default:
            json_error('Unknown auth endpoint', 404);
    }
}


function auth_signup() {
    $data = get_request_data();

    $username = $data['username'] ?? '';
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';

    if (!is_string($username) || !is_string($email) || !is_string($password)) {
        json_error('Invalid input');
    }

    $username = trim($username);
    $email = strtolower(trim($email));

    if (strlen($username) < 2 || strlen($username) > 100) {
        json_error('Name must be between 2 and 100 characters');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 191) {
        json_error('Please enter a valid email address');
    }

    if (strlen($password) < 6 || strlen($password) > 255) {
        json_error('Password must be between 6 and 255 characters');
    }

    $pdo = get_db_connection();

    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);

    if ($stmt->fetch()) {
        json_error('An account with this email already exists', 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare(
        "INSERT INTO users (username, email, password_hash)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([$username, $email, $hash]);

    $user_id = (int) $pdo->lastInsertId();

    session_regenerate_id(true);
    $_SESSION['user_id'] = $user_id;

    $stmt = $pdo->prepare(
        "SELECT id, username, email, created_at
         FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);

    json_response([
        'success' => true,
        'message' => 'Account created successfully! Welcome to Hostribe.',
        'user' => $stmt->fetch()
    ], 201);
}


function auth_login() {
    $data = get_request_data();

    $identifier = $data['identifier'] ?? '';
    $password = $data['password'] ?? '';

    if (
        !is_string($identifier) ||
        !is_string($password) ||
        trim($identifier) === '' ||
        $password === ''
    ) {
        json_error('Please provide your email and password');
    }

    $identifier = strtolower(trim($identifier));

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id, username, email, password_hash, created_at
         FROM users
         WHERE email = ?
         LIMIT 1"
    );

    $stmt->execute([$identifier]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_error('Invalid email or password', 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];

    unset($user['password_hash']);

    json_response(['user' => $user]);
}


function auth_me() {
    $user_id = require_auth();
    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id, username, email, created_at
         FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        unset($_SESSION['user_id']);
        json_error('User not found', 404);
    }

    json_response(['user' => $user]);
}


function auth_update_profile() {
    $user_id = require_auth();
    $data = get_request_data();

    $pdo = get_db_connection();

    $stmt = $pdo->prepare(
        "SELECT id, username, email, password_hash
         FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);
    $user = $stmt->fetch();

    if (!$user) {
        json_error('User not found', 404);
    }

    if (isset($data['username']) && $data['username'] !== $user['username']) {
        json_error('Changing username is not allowed');
    }

    $email = $data['email'] ?? $user['email'];
    $new_password = $data['password'] ?? '';
    $current_password = $data['current_password'] ?? '';

    if (!is_string($email) || !is_string($new_password) || !is_string($current_password)) {
        json_error('Invalid input');
    }

    $email = strtolower(trim($email));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 191) {
        json_error('Please enter a valid email address');
    }

    if ($email !== $user['email']) {
        $stmt = $pdo->prepare(
            "SELECT id FROM users WHERE email = ? AND id != ?"
        );

        $stmt->execute([$email, $user_id]);

        if ($stmt->fetch()) {
            json_error('Email address is already in use');
        }
    }

    $password_hash = $user['password_hash'];

    if ($new_password !== '') {
        if (strlen($new_password) < 6 || strlen($new_password) > 255) {
            json_error('New password must be between 6 and 255 characters');
        }

        if (
            $current_password === '' ||
            !password_verify($current_password, $user['password_hash'])
        ) {
            json_error('Enter your current password to change it', 401);
        }

        $password_hash = password_hash($new_password, PASSWORD_DEFAULT);
    }

    $stmt = $pdo->prepare(
        "UPDATE users
         SET email = ?, password_hash = ?
         WHERE id = ?"
    );

    $stmt->execute([$email, $password_hash, $user_id]);

    $stmt = $pdo->prepare(
        "SELECT id, username, email, created_at
         FROM users WHERE id = ?"
    );

    $stmt->execute([$user_id]);

    json_response([
        'user' => $stmt->fetch(),
        'message' => 'Profile updated successfully'
    ]);
}


function auth_logout() {
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();

        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite']
        ]);
    }

    session_destroy();

    json_response([
        'success' => true,
        'message' => 'Logged out successfully'
    ]);
}
