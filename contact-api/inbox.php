<?php
/**
 * LIME Signalworks contact inbox — read-only fetch of stored contact messages.
 *
 * GET inbox.php
 * GET inbox.php?since=<id or timestamp>
 *
 * Requires the HTTP header X-Inbox-Key, compared with hash_equals against the
 * key in lime-contact-data/inbox-key.txt (a file next to public_html, never in
 * the repo or the public zip). A missing or wrong key returns 403.
 *
 * PHP 7.0 or newer. This file never writes.
 */

function li_data_dir() {
    $env = getenv('LIME_CONTACT_DATA');
    if ($env && is_dir($env) && is_readable($env)) return rtrim($env, '/');
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
    if ($docroot !== '') {
        $private = dirname($docroot) . '/lime-contact-data';
        if (is_dir($private) && is_readable($private)) return $private;
    }
    $fallback = __DIR__ . '/data';
    if (is_dir($fallback) && is_readable($fallback)) return $fallback;
    return '';
}

function li_headers() {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, private');
    header('Pragma: no-cache');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex, nofollow');
}

function li_json($code, $data) {
    http_response_code($code);
    li_headers();
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function li_provided_key() {
    if (!empty($_SERVER['HTTP_X_INBOX_KEY'])) return trim((string) $_SERVER['HTTP_X_INBOX_KEY']);
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            foreach ($headers as $name => $value) {
                if (strtolower((string) $name) === 'x-inbox-key') return trim((string) $value);
            }
        }
    }
    return '';
}

function li_stored_key($dir) {
    if ($dir === '') return '';
    $file = $dir . '/inbox-key.txt';
    if (!is_file($file) || !is_readable($file)) return '';
    return trim((string) file_get_contents($file));
}

function li_since_filter($messages, $since) {
    $since = trim((string) $since);
    if ($since === '') return $messages;
    $out = array();
    if (preg_match('/^\d+$/', $since) && intval($since) < 1000000000) {
        $min = intval($since);
        foreach ($messages as $msg) {
            if (isset($msg['id']) && intval($msg['id']) > $min) $out[] = $msg;
        }
        return $out;
    }
    $ts = preg_match('/^\d+$/', $since) ? intval($since) : strtotime($since);
    if ($ts === false || $ts <= 0) {
        li_json(400, array('ok' => false, 'message' => 'The since value is not a valid id or timestamp.'));
    }
    foreach ($messages as $msg) {
        $at = isset($msg['at']) ? strtotime((string) $msg['at']) : false;
        if ($at !== false && $at > $ts) $out[] = $msg;
    }
    return $out;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    li_json(405, array('ok' => false, 'message' => 'Use GET to read messages.'));
}

$dir = li_data_dir();
$stored = li_stored_key($dir);
$provided = li_provided_key();
if ($stored === '' || $provided === '' || !hash_equals($stored, $provided)) {
    li_json(403, array('ok' => false, 'message' => 'Forbidden.'));
}

$file = $dir . '/messages.json';
$state = array('next_id' => 1, 'messages' => array());
if (is_file($file) && is_readable($file)) {
    $data = json_decode((string) file_get_contents($file), true);
    if (is_array($data)) $state = $data;
}
$messages = isset($state['messages']) && is_array($state['messages']) ? $state['messages'] : array();
if (isset($_GET['since'])) $messages = li_since_filter($messages, $_GET['since']);

li_json(200, array('ok' => true, 'messages' => array_values($messages)));
