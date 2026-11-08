<?php

$local_file = __DIR__ . '/local.php';

if (!is_file($local_file)) {
    throw new RuntimeException('Local configuration file is missing');
}

$local_config = require $local_file;

$required_keys = [
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASS'
];

foreach ($required_keys as $key) {
    if (!array_key_exists($key, $local_config)) {
        throw new RuntimeException("Missing configuration: {$key}");
    }
}

define('APP_NAME', 'Hostribe');

define('DB_HOST', $local_config['DB_HOST']);
define('DB_PORT', (int) $local_config['DB_PORT']);
define('DB_NAME', $local_config['DB_NAME']);
define('DB_USER', $local_config['DB_USER']);
define('DB_PASS', $local_config['DB_PASS']);
define('DB_CHARSET', 'utf8mb4');
