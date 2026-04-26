<?php
declare(strict_types=1);

/**
 * Front-controller bootstrap: error handling, paths, JSON helpers.
 * Intentionally tiny — this is the only file every request loads.
 */

// --- Paths ------------------------------------------------------------------
define('CIQ_ROOT',        dirname(__DIR__, 2));
define('CIQ_API_ROOT',    CIQ_ROOT . '/api');
define('CIQ_STORAGE',     CIQ_ROOT . '/storage');
define('CIQ_DB_PATH',     getenv('CIQ_DB_PATH') ?: CIQ_STORAGE . '/app.db');
define('CIQ_MIGRATIONS',  CIQ_API_ROOT . '/migrations');

if (!is_dir(CIQ_STORAGE)) {
    @mkdir(CIQ_STORAGE, 0775, true);
}

// --- Error handling ---------------------------------------------------------
set_error_handler(function (int $errno, string $errstr, string $errfile, int $errline): bool {
    if (!(error_reporting() & $errno)) {
        return false;
    }
    throw new ErrorException($errstr, 0, $errno, $errfile, $errline);
});

set_exception_handler(function (Throwable $e): void {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    $payload = ['error' => 'internal_error', 'message' => $e->getMessage()];
    if (getenv('CIQ_DEBUG') === '1') {
        $payload['trace'] = explode("\n", $e->getTraceAsString());
    }
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
});

// --- Autoloader (PSR-4-ish, only api/src) ----------------------------------
spl_autoload_register(function (string $class): void {
    $prefix = 'CIQ\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $path = CIQ_API_ROOT . '/src/' . str_replace('\\', '/', $relative) . '.php';
    if (is_file($path)) {
        require $path;
    }
});

// --- JSON response helper ---------------------------------------------------
function ciq_json(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function ciq_error(string $code, string $message, int $status): never {
    ciq_json(['error' => $code, 'message' => $message], $status);
}

/**
 * Reads and decodes the JSON request body.
 * Returns [] for an empty body. 400s on malformed JSON.
 *
 * @return array<string,mixed>
 */
function ciq_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        ciq_error('bad_request', 'request body must be a JSON object', 400);
    }
    return $decoded;
}
