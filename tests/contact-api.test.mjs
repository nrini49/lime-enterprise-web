/**
 * Contact form PHP endpoint. Skipped when php is not installed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hasPhp = spawnSync('php', ['-v']).status === 0;
const PORT = 18765;
const BASE = `http://127.0.0.1:${PORT}/contact-api/index.php`;

async function startPhp(dataDir) {
  const php = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', root], {
    env: { ...process.env, LIME_CONTACT_DATA: dataDir },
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

test('api: health, a valid message, and a honeypot', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-contact-'));
  const php = await startPhp(dataDir);
  t.after(() => {
    php.kill();
    rmSync(dataDir, { recursive: true, force: true });
  });

  const health = await fetch(`${BASE}?action=health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  const missing = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ action: 'create', name: 'Ada', email: 'ada@example.com', message: '', elapsed: 4000 }),
  });
  assert.equal(missing.status, 400);

  const created = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      action: 'create',
      name: 'Ada',
      email: 'ada@example.com',
      pack: 'sniper',
      plan: 'monthly',
      tradingview: 'ada_tv',
      message: 'I would like the Sniper Pack.',
      website: '',
      elapsed: 4000,
    }),
  });
  assert.equal(created.status, 200);
  const body = await created.json();
  assert.equal(body.ok, true);

  const trapped = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      action: 'create',
      name: 'Bot',
      email: 'bot@example.com',
      message: 'spam',
      website: 'http://spam.example',
      elapsed: 4000,
    }),
  });
  assert.equal(trapped.status, 200);
  assert.equal((await trapped.json()).ok, true);
});
