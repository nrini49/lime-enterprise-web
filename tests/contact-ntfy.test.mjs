/**
 * Best-effort ntfy ping after a contact message is saved.
 * Skipped when php is not installed. Uses a local mock ntfy server, never ntfy.sh.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hasPhp = spawnSync('php', ['-v']).status === 0;
const PHP_PORT = 18767;
const NTFY_PORT = 18768;
const BASE = `http://127.0.0.1:${PHP_PORT}/contact-api/index.php`;
const NTFY = `http://127.0.0.1:${NTFY_PORT}`;
const TEST_TOPIC = 'lime-local-test-topic';

const VALID = {
  action: 'create',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  pack: 'sniper',
  plan: 'monthly',
  tradingview: 'ada_tv_secret',
  message: 'Please do not put this private note in the ping.',
  website: '',
  elapsed: 4000,
};

function startMockNtfy(options = {}) {
  const received = [];
  const hangMs = options.hangMs || 0;
  const status = options.status || 200;
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      received.push({
        method: req.method,
        url: req.url,
        body: Buffer.concat(chunks).toString('utf8'),
      });
      const reply = () => {
        res.statusCode = status;
        res.end(status === 200 ? 'ok' : 'no');
      };
      if (hangMs) setTimeout(reply, hangMs);
      else reply();
    });
  });
  return new Promise((resolve, reject) => {
    server.listen(NTFY_PORT, '127.0.0.1', () => resolve({ server, received }));
    server.on('error', reject);
  });
}

async function startPhp(dataDir, extraEnv = {}) {
  const php = spawn('php', ['-S', `127.0.0.1:${PHP_PORT}`, '-t', root], {
    env: {
      ...process.env,
      LIME_CONTACT_DATA: dataDir,
      LIME_CONTACT_NTFY_URL: NTFY,
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${BASE}?action=health`);
      if (r.ok) return php;
    } catch {
      /* still starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  php.kill();
  throw new Error('php did not start');
}

async function post(body) {
  return fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('contact ntfy ping', { concurrency: false }, () => {
 test('ntfy: saved message pings pack and plan only; missing topic, honeypot, and ntfy errors stay quiet', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-contact-ntfy-'));
  const mock = await startMockNtfy();
  const php = await startPhp(dataDir, { LIME_CONTACT_NTFY_TOPIC: TEST_TOPIC });
  t.after(() => {
    php.kill();
    mock.server.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  const created = await post(VALID);
  assert.equal(created.status, 200);
  assert.equal((await created.json()).ok, true);
  assert.equal(mock.received.length, 1);
  assert.equal(mock.received[0].method, 'POST');
  assert.equal(mock.received[0].url, `/${TEST_TOPIC}`);
  assert.equal(mock.received[0].body, 'New LIME contact: sniper monthly');
  for (const secret of [VALID.name, VALID.email, VALID.tradingview, VALID.message]) {
    assert.equal(mock.received[0].body.includes(secret), false);
  }

  const before = mock.received.length;
  const trapped = await post({
    ...VALID,
    name: 'Bot',
    email: 'bot@example.com',
    message: 'spam',
    website: 'http://spam.example',
  });
  assert.equal(trapped.status, 200);
  assert.equal(mock.received.length, before);
});

test('ntfy: no config or empty conf file means no ping; conf file TOPIC is enough', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-contact-ntfy-'));
  const mock = await startMockNtfy();
  const php = await startPhp(dataDir, { LIME_CONTACT_NTFY_TOPIC: '' });
  t.after(() => {
    php.kill();
    mock.server.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  const none = await post({ ...VALID, email: 'none@example.com' });
  assert.equal(none.status, 200);
  assert.equal(mock.received.length, 0);

  writeFileSync(path.join(dataDir, 'ntfy.conf'), 'TOPIC=\n', 'utf8');
  const empty = await post({ ...VALID, email: 'empty@example.com' });
  assert.equal(empty.status, 200);
  assert.equal(mock.received.length, 0);

  writeFileSync(path.join(dataDir, 'ntfy.conf'), `# private topic, never commit this file\nTOPIC=${TEST_TOPIC}\n`, 'utf8');
  const fromFile = await post({ ...VALID, email: 'file@example.com' });
  assert.equal(fromFile.status, 200);
  assert.equal(mock.received.length, 1);
  assert.equal(mock.received[0].body, 'New LIME contact: sniper monthly');
});

test('ntfy: a failing or hanging ntfy server does not break the form', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-contact-ntfy-'));
  const mock = await startMockNtfy({ status: 500, hangMs: 8000 });
  const php = await startPhp(dataDir, { LIME_CONTACT_NTFY_TOPIC: TEST_TOPIC });
  t.after(() => {
    php.kill();
    mock.server.close();
    rmSync(dataDir, { recursive: true, force: true });
  });

  const started = Date.now();
  const created = await post({ ...VALID, email: 'timeout@example.com' });
  const elapsed = Date.now() - started;
  assert.equal(created.status, 200);
  assert.equal((await created.json()).ok, true);
  assert.ok(elapsed < 6000, `form waited too long on ntfy (${elapsed}ms)`);
  // The message must still have been saved.
  const saved = JSON.parse(readFileSync(path.join(dataDir, 'messages.json'), 'utf8'));
  assert.equal(saved.messages.at(-1).email, 'timeout@example.com');
});
});
