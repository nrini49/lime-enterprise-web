/**
 * Private read-only contact inbox. The live key is not in this repository;
 * tests use a temporary key in a temp folder. Skipped when php is missing.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, chmodSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hasPhp = spawnSync('php', ['-v']).status === 0;
const PORT = 18766;
const BASE = `http://127.0.0.1:${PORT}/contact-api/inbox.php`;
const FETCH = '/workspace/business/fetch-contact-messages.sh';

const read = (rel) => readFileSync(path.join(root, rel), 'utf8');

test('inbox: the PHP file is a key-gated GET, and the key is not in the repo', () => {
  const php = read('contact-api/inbox.php');
  assert.match(php, /hash_equals/);
  assert.match(php, /HTTP_X_INBOX_KEY|X-Inbox-Key/);
  assert.match(php, /inbox-key\.txt/);
  assert.match(php, /X-Robots-Tag/);
  assert.match(php, /no-store/);
  assert.match(php, /\$_GET\['since'\]/);
  const withoutComments = php.replace(/^\s*\*.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/file_put_contents|fwrite\(/.test(withoutComments), 'inbox.php does not write');
  assert.match(read('contact-api/.htaccess'), /inbox\.php/);
  assert.match(read('contact-api/.htaccess'), /inbox-key/);
  assert.equal(existsSync(path.join(root, 'inbox-key.txt')), false);
  assert.equal(existsSync(path.join(root, 'contact-api/inbox-key.txt')), false);
  assert.equal(existsSync(path.join(root, 'contact-api/data/inbox-key.txt')), false);
  assert.match(read('.gitignore'), /^inbox-key\.txt$/m);
});

test('inbox: the packaged site includes inbox.php and not a key', () => {
  assert.ok(existsSync(path.join(root, 'contact-api/inbox.php')));
  const ignore = read('.gitignore');
  assert.match(ignore, /^\.contact-inbox-key$/m);
});

async function startPhp(dataDir) {
  const php = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', root], {
    env: { ...process.env, LIME_CONTACT_DATA: dataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${BASE}`, { headers: { 'X-Inbox-Key': 'wrong' } });
      if (r.status === 403 || r.status === 200) return php;
    } catch {
      /* still starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  php.kill();
  throw new Error('php did not start');
}

test('inbox: 403 without the key, 200 with it, and since filters', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-inbox-'));
  const key = randomBytes(32).toString('hex');
  writeFileSync(path.join(dataDir, 'inbox-key.txt'), key + '\n', { mode: 0o600 });
  writeFileSync(
    path.join(dataDir, 'messages.json'),
    JSON.stringify({
      next_id: 4,
      messages: [
        { id: 1, at: '2026-11-30T15:00:00+00:00', name: 'Ada', email: 'ada@example.com', pack: 'sniper', plan: 'monthly', tradingview: 'ada_tv', message: 'One' },
        { id: 2, at: '2026-11-30T16:00:00+00:00', name: 'Bea', email: 'bea@example.com', pack: 'weather', plan: 'yearly', tradingview: '', message: 'Two' },
        { id: 3, at: '2026-11-30T17:00:00+00:00', name: 'Cal', email: 'cal@example.com', pack: 'harbor', plan: 'monthly', tradingview: 'cal_tv', message: 'Three' },
      ],
    }),
    { mode: 0o600 },
  );
  const php = await startPhp(dataDir);
  t.after(() => {
    php.kill();
    rmSync(dataDir, { recursive: true, force: true });
  });

  const denied = await fetch(BASE);
  assert.equal(denied.status, 403);
  assert.match(denied.headers.get('cache-control') || '', /no-store/);
  assert.match(denied.headers.get('x-robots-tag') || '', /noindex/);

  const wrong = await fetch(BASE, { headers: { 'X-Inbox-Key': 'not-the-key' } });
  assert.equal(wrong.status, 403);

  const posted = await fetch(BASE, { method: 'POST', headers: { 'X-Inbox-Key': key } });
  assert.equal(posted.status, 405);

  const ok = await fetch(BASE, { headers: { 'X-Inbox-Key': key } });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('cache-control') || '', /no-store/);
  assert.match(ok.headers.get('x-robots-tag') || '', /noindex/);
  const body = await ok.json();
  assert.equal(body.ok, true);
  assert.equal(body.messages.length, 3);
  assert.equal(body.messages[0].name, 'Ada');

  const sinceId = await fetch(`${BASE}?since=1`, { headers: { 'X-Inbox-Key': key } });
  const sinceIdBody = await sinceId.json();
  assert.equal(sinceId.status, 200);
  assert.deepEqual(sinceIdBody.messages.map((m) => m.id), [2, 3]);

  const sinceTime = await fetch(`${BASE}?since=2026-11-30T16:00:00Z`, { headers: { 'X-Inbox-Key': key } });
  const sinceTimeBody = await sinceTime.json();
  assert.equal(sinceTime.status, 200);
  assert.deepEqual(sinceTimeBody.messages.map((m) => m.id), [3]);
});

test('inbox: the fetch script writes a snapshot and reports new messages', { skip: !hasPhp && 'php not installed' }, async (t) => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'lime-inbox-fetch-'));
  const work = mkdtempSync(path.join(tmpdir(), 'lime-inbox-work-'));
  const key = randomBytes(32).toString('hex');
  writeFileSync(path.join(dataDir, 'inbox-key.txt'), key, { mode: 0o600 });
  writeFileSync(
    path.join(dataDir, 'messages.json'),
    JSON.stringify({
      next_id: 3,
      messages: [
        { id: 1, at: '2026-11-30T15:00:00+00:00', name: 'Ada', email: 'ada@example.com', pack: 'sniper', plan: 'monthly', tradingview: 'ada_tv', message: 'One' },
        { id: 2, at: '2026-11-30T16:00:00+00:00', name: 'Bea', email: 'bea@example.com', pack: 'weather', plan: 'yearly', tradingview: '', message: 'Two' },
      ],
    }),
    { mode: 0o600 },
  );
  const php = await startPhp(dataDir);
  t.after(() => {
    php.kill();
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(work, { recursive: true, force: true });
  });

  const keyfile = path.join(work, 'key');
  const out = path.join(work, 'contact-messages.json');
  const seen = path.join(work, 'contact-messages.seen');
  writeFileSync(keyfile, key + '\n', { mode: 0o600 });

  const env = {
    ...process.env,
    CONTACT_INBOX_URL: BASE,
    CONTACT_INBOX_KEYFILE: keyfile,
    CONTACT_INBOX_OUT: out,
    CONTACT_INBOX_SEEN: seen,
  };
  const first = spawnSync(FETCH, { env, encoding: 'utf8' });
  assert.equal(first.status, 0, first.stderr || first.stdout);
  assert.match(first.stdout, /2 messages \(2 new\)/);
  assert.match(first.stdout, /#1/);
  assert.match(first.stdout, /#2/);
  assert.doesNotMatch(first.stdout, /X-Inbox-Key/);
  assert.doesNotMatch(first.stderr || '', /X-Inbox-Key/);
  const snapshot = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(snapshot.ok, true);
  assert.equal(snapshot.messages.length, 2);
  assert.equal(readFileSync(seen, 'utf8').trim(), '2');

  const second = spawnSync(FETCH, { env, encoding: 'utf8' });
  assert.equal(second.status, 0, second.stderr || second.stdout);
  assert.match(second.stdout, /2 messages \(0 new\)/);

  writeFileSync(
    path.join(dataDir, 'messages.json'),
    JSON.stringify({
      next_id: 4,
      messages: [
        ...snapshot.messages,
        { id: 3, at: '2026-11-30T17:00:00+00:00', name: 'Cal', email: 'cal@example.com', pack: 'harbor', plan: 'monthly', tradingview: 'cal_tv', message: 'Three' },
      ],
    }),
    { mode: 0o600 },
  );
  const third = spawnSync(FETCH, { env, encoding: 'utf8' });
  assert.equal(third.status, 0, third.stderr || third.stdout);
  assert.match(third.stdout, /3 messages \(1 new\)/);
  assert.match(third.stdout, /#3/);
  assert.doesNotMatch(third.stdout, /#1 /);
});
