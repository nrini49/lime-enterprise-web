<?php
/**
 * LIME Signalworks contact form — one small PHP endpoint for GoDaddy cPanel hosting.
 *
 * Messages are kept in a JSON file in a private folder beside public_html
 * (never served), with a file lock. After a successful save, a best-effort
 * ntfy.sh ping may fire if a private topic is configured outside public_html.
 * That ping never includes the sender's details, and it must not break the form.
 *
 *   GET  index.php?action=health
 *   POST index.php  JSON or form fields:
 *        name, email, message, pack, plan, tradingview, website (honeypot), elapsed
 *
 * A successful non-JSON POST redirects to /?sent=1#contact. PHP 7.0 or newer.
 */

const LF_NAME_MAX = 80;
const LF_EMAIL_MAX = 120;
const LF_MESSAGE_MIN = 2;
const LF_MESSAGE_MAX = 4000;
const LF_TV_MAX = 64;
const LF_MIN_ELAPSED_MS = 3000;
const LF_RATE_SHORT = array(5, 600);
const LF_RATE_DAY = array(20, 86400);
const LF_GLOBAL_DAY = 200;
const LF_PACKS = array("lime-harbor-master", 'light', 'heavy', 'sniper', 'weather', 'harbor', 'rosie', 'question');
const LF_PLANS = array('monthly', 'yearly');

function lf_data_dir() {
    $env = getenv('LIME_CONTACT_DATA');
    if ($env) {
        if (!is_dir($env)) @mkdir($env, 0700, true);
        return $env;
    }
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
    if ($docroot !== '') {
        $private = dirname($docroot) . '/lime-contact-data';
        if (is_dir($private) || @mkdir($private, 0700, true)) {
            if (is_writable($private)) return $private;
        }
    }
    return __DIR__ . '/data';
}

function lf_path($name) {
    return lf_data_dir() . '/' . $name;
}

function lf_read_json($name, $default) {
    $file = lf_path($name);
    if (!is_file($file)) return $default;
    $data = json_decode((string) file_get_contents($file), true);
    return is_array($data) ? $data : $default;
}

function lf_write_json($name, $data) {
    $file = lf_path($name);
    $tmp = $file . '.tmp';
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false || file_put_contents($tmp, $json) === false || !rename($tmp, $file)) {
        lf_fail(503, 'Your message could not be saved. Please try again.');
    }
    @chmod($file, 0600);
}

function lf_secret() {
    $file = lf_path('secret.key');
    if (is_file($file)) {
        $s = trim((string) file_get_contents($file));
        if (strlen($s) >= 32) return $s;
    }
    $s = bin2hex(random_bytes(32));
    file_put_contents($file, $s);
    @chmod($file, 0600);
    return $s;
}

function lf_wants_json() {
    $accept = isset($_SERVER['HTTP_ACCEPT']) ? $_SERVER['HTTP_ACCEPT'] : '';
    $type = isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
    if (isset($_GET['format']) && $_GET['format'] === 'json') return true;
    if (stripos($type, 'application/json') !== false) return true;
    if (stripos($accept, 'application/json') !== false) return true;
    return false;
}

function lf_json($code, $data) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function lf_fail($code, $message) {
    if (lf_wants_json()) lf_json($code, array('ok' => false, 'message' => $message));
    http_response_code($code);
    header('Content-Type: text/plain; charset=utf-8');
    header('X-Robots-Tag: noindex');
    echo $message;
    exit;
}

function lf_ok_redirect() {
    header('Cache-Control: no-store');
    header('Location: /?sent=1#contact', true, 303);
    exit;
}

function lf_input() {
    $type = isset($_SERVER['CONTENT_TYPE']) ? $_SERVER['CONTENT_TYPE'] : '';
    if (stripos($type, 'application/json') !== false) {
        $data = json_decode((string) file_get_contents('php://input'), true);
        return is_array($data) ? $data : array();
    }
    return $_POST;
}

function lf_visitor() {
    $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
    return hash_hmac('sha256', $ip, lf_secret());
}

function lf_prune_rate(&$rate, $now) {
    foreach ($rate as $key => $entries) {
        if (!is_array($entries)) {
            unset($rate[$key]);
            continue;
        }
        $kept = array();
        foreach ($entries as $t) {
            if ($now - (int) $t < 86400) $kept[] = (int) $t;
        }
        if ($kept) $rate[$key] = $kept;
        else unset($rate[$key]);
    }
}

function lf_rate_ok(&$rate, $visitor, $now) {
    $short = LF_RATE_SHORT;
    $day = LF_RATE_DAY;
    $mine = isset($rate[$visitor]) ? $rate[$visitor] : array();
    $shortCount = 0;
    $dayCount = 0;
    $global = 0;
    foreach ($mine as $t) {
        if ($now - $t < $short[1]) $shortCount++;
        if ($now - $t < $day[1]) $dayCount++;
    }
    foreach ($rate as $key => $entries) {
        if ($key === '_global') continue;
        foreach ($entries as $t) {
            if ($now - $t < 86400) $global++;
        }
    }
    if ($shortCount >= $short[0] || $dayCount >= $day[0] || $global >= LF_GLOBAL_DAY) return false;
    return true;
}

function lf_clean($value, $max) {
    $value = trim(str_replace("\0", '', (string) $value));
    if (function_exists('mb_substr')) return mb_substr($value, 0, $max);
    return substr($value, 0, $max);
}


/**
 * Best-effort ntfy.sh ping after a message is saved.
 * The topic comes from LIME_CONTACT_NTFY_TOPIC, LIME_CONTACT_NTFY_CONF,
 * $LIME_CONTACT_DATA/ntfy.conf, or lime-contact-data/ntfy.conf beside
 * public_html. Never from a file inside public_html. Missing or empty: no-op.
 * Failures are ignored and must not affect the form response.
 */
function lf_ntfy_conf_path() {
    $envFile = getenv('LIME_CONTACT_NTFY_CONF');
    if (is_string($envFile) && trim($envFile) !== '') {
        return trim($envFile);
    }
    $data = getenv('LIME_CONTACT_DATA');
    if (is_string($data) && $data !== '') {
        return rtrim($data, '/') . '/ntfy.conf';
    }
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? rtrim($_SERVER['DOCUMENT_ROOT'], '/') : '';
    if ($docroot !== '') {
        return dirname($docroot) . '/lime-contact-data/ntfy.conf';
    }
    // Do not fall back to contact-api/data (inside the web root).
    return '';
}

function lf_ntfy_topic() {
    $env = getenv('LIME_CONTACT_NTFY_TOPIC');
    if (is_string($env) && trim($env) !== '') {
        return trim($env);
    }
    $file = lf_ntfy_conf_path();
    if ($file === '' || !is_readable($file)) return '';
    $raw = @file_get_contents($file);
    if ($raw === false) return '';
    $topic = '';
    foreach (preg_split("/\r\n|\n|\r/", $raw) as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '#') === 0) continue;
        if (stripos($line, 'TOPIC=') === 0) {
            $topic = trim(substr($line, strlen('TOPIC=')));
            $len = strlen($topic);
            if ($len >= 2) {
                $q = $topic[0];
                if (($q === '"' || $q === "'") && substr($topic, -1) === $q) {
                    $topic = substr($topic, 1, $len - 2);
                }
            }
            break;
        }
        $topic = $line;
        break;
    }
    return trim($topic);
}

function lf_ntfy_topic_ok($topic) {
    return is_string($topic) && (bool) preg_match('/^[A-Za-z0-9._-]{1,128}$/', $topic);
}

function lf_ntfy_post($url, $body) {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        if ($ch === false) return;
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: text/plain; charset=utf-8'));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 3);
        curl_setopt($ch, CURLOPT_TIMEOUT, 3);
        curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS | CURLPROTO_HTTP);
        curl_setopt($ch, CURLOPT_REDIR_PROTOCOLS, CURLPROTO_HTTPS);
        @curl_exec($ch);
        @curl_close($ch);
        return;
    }
    $ctx = stream_context_create(array(
        'http' => array(
            'method' => 'POST',
            'header' => "Content-Type: text/plain; charset=utf-8\r\n",
            'content' => $body,
            'timeout' => 3,
            'ignore_errors' => true,
        ),
    ));
    @file_get_contents($url, false, $ctx);
}

function lf_ntfy_best_effort($pack, $plan) {
    try {
        $topic = lf_ntfy_topic();
        if ($topic === '' || !lf_ntfy_topic_ok($topic)) return;
        $body = 'New LIME contact:';
        if ($pack !== '') $body .= ' ' . $pack;
        if ($plan !== '') $body .= ' ' . $plan;
        $base = getenv('LIME_CONTACT_NTFY_URL');
        if (!is_string($base) || trim($base) === '') $base = 'https://ntfy.sh';
        $base = rtrim(trim($base), '/');
        $url = $base . '/' . rawurlencode($topic);
        lf_ntfy_post($url, $body);
    } catch (Throwable $e) {
        // Never break the form.
    }
}

function lf_create($input, $checkElapsed) {
    $website = isset($input['website']) ? (string) $input['website'] : '';
    if (trim($website) !== '') {
        // Honeypot: pretend success so bots move on.
        return array('ok' => true, 'message' => 'We received your message and will get back to you.');
    }
    if ($checkElapsed) {
        $elapsed = isset($input['elapsed']) ? (int) $input['elapsed'] : 0;
        if ($elapsed < LF_MIN_ELAPSED_MS) lf_fail(400, 'Please take a moment and send that again.');
    }
    $name = lf_clean(isset($input['name']) ? $input['name'] : '', LF_NAME_MAX);
    $email = lf_clean(isset($input['email']) ? $input['email'] : '', LF_EMAIL_MAX);
    $message = lf_clean(isset($input['message']) ? $input['message'] : '', LF_MESSAGE_MAX);
    $pack = lf_clean(isset($input['pack']) ? $input['pack'] : '', 32);
    $plan = lf_clean(isset($input['plan']) ? $input['plan'] : '', 32);
    $tradingview = lf_clean(isset($input['tradingview']) ? $input['tradingview'] : '', LF_TV_MAX);
    if ($name === '' || $email === '' || strlen($message) < LF_MESSAGE_MIN) {
        lf_fail(400, 'Please include your name, email, and a short message.');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        lf_fail(400, 'Please use a valid email address.');
    }
    if ($pack !== '' && !in_array($pack, LF_PACKS, true)) {
        lf_fail(400, 'Please choose what this is about from the list.');
    }
    if ($plan !== '' && !in_array($plan, LF_PLANS, true)) {
        lf_fail(400, 'Please choose a plan from the list.');
    }
    if (preg_match('/[<>\r\n]/', $tradingview)) {
        lf_fail(400, 'Please use your TradingView username only.');
    }

    $dir = lf_data_dir();
    if (!is_dir($dir) || !is_writable($dir)) lf_fail(503, 'The form is not available right now.');
    $lock = fopen($dir . '/.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) lf_fail(503, 'The form is busy. Please try again.');
    $saved = false;
    try {
        $state = lf_read_json('messages.json', array('next_id' => 1, 'messages' => array()));
        $rate = lf_read_json('ratelimit.json', array());
        $now = time();
        lf_prune_rate($rate, $now);
        $visitor = lf_visitor();
        if (!lf_rate_ok($rate, $visitor, $now)) {
            lf_fail(429, 'Please wait a little and try again.');
        }
        $id = (int) $state['next_id'];
        $state['next_id'] = $id + 1;
        $state['messages'][] = array(
            'id' => $id,
            'at' => gmdate('c'),
            'name' => $name,
            'email' => $email,
            'pack' => $pack,
            'plan' => $plan,
            'tradingview' => $tradingview,
            'message' => $message,
        );
        if (!isset($rate[$visitor])) $rate[$visitor] = array();
        $rate[$visitor][] = $now;
        lf_write_json('messages.json', $state);
        lf_write_json('ratelimit.json', $rate);
        $saved = true;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    // After the lock is released, and only once the message is on disk.
    if ($saved) lf_ntfy_best_effort($pack, $plan);
    return array('ok' => true, 'message' => 'We received your message and will get back to you.');
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($action === 'health' || $action === '')) {
    if ($action === 'health' || lf_wants_json()) {
        $dir = lf_data_dir();
        $ready = is_dir($dir) && is_writable($dir);
        if ($ready) lf_json(200, array('ok' => true));
        lf_json(503, array('ok' => false, 'message' => 'The form is not available right now.'));
    }
    header('Location: /#contact', true, 302);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    lf_fail(405, 'Use POST to send a message.');
}

$input = lf_input();
$isJson = isset($_SERVER['CONTENT_TYPE']) && stripos($_SERVER['CONTENT_TYPE'], 'application/json') !== false;
$result = lf_create($input, $isJson);
if (lf_wants_json()) lf_json(200, $result);
lf_ok_redirect();
