// Keelwise Trading Harbor Now publishing (harbor-kw-publish.yml and scripts/harbor-kw-*).
// Checks the data sync, the pre-upload gate, the workflow wiring and the upload script with a stand-in lftp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, chmod, access } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncHarborData } from '../scripts/harbor-kw-sync.mjs';
import { checkKeelwiseHarbor, visibleText } from '../scripts/harbor-kw-check.mjs';

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wfDir = path.join(root, '.github', 'workflows');
const tmp = () => mkdtemp(path.join(os.tmpdir(), 'kw-harbor-'));
const put = async (base, rel, text) => {
  await mkdir(path.dirname(path.join(base, rel)), { recursive: true });
  await writeFile(path.join(base, rel), text);
};
const has = (p) => access(p).then(() => true, () => false);

test('sync copies the day, catches up missing files and leaves older Keelwise Trading files alone', async () => {
  const from = await tmp();
  const to = await tmp();
  await put(from, 'data/harbor/2026-12-07.data.json', 'main-07');
  await put(from, 'data/harbor/2026-12-08.data.json', 'main-08');
  await put(from, 'data/harbor/2026-12-08.wrapup.json', 'main-08-wrap');
  await put(from, 'data/today-in-the-harbor/2026-12-08-rollup.md', 'roll-08');
  await put(from, 'data/today-in-the-harbor/2026-12-09-overnight.md', 'over-09');
  await put(from, 'data/today-in-the-harbor/README.md', 'main readme');
  await put(from, 'data/harbor/notes.txt', 'undated');
  await put(to, 'data/harbor/2026-12-07.data.json', 'kw-07-own');
  await put(to, 'data/harbor/2026-12-08.data.json', 'kw-08-stale');
  await put(to, 'data/today-in-the-harbor/README.md', 'kw readme');
  const copied = await syncHarborData({ from, to, date: '2026-12-08' });
  assert.deepEqual(copied.sort(), [
    'data/harbor/2026-12-08.data.json',
    'data/harbor/2026-12-08.wrapup.json',
    'data/today-in-the-harbor/2026-12-08-rollup.md',
    'data/today-in-the-harbor/2026-12-09-overnight.md',
  ]);
  assert.equal(await readFile(path.join(to, 'data/harbor/2026-12-07.data.json'), 'utf8'), 'kw-07-own', 'older file kept');
  assert.equal(await readFile(path.join(to, 'data/harbor/2026-12-08.data.json'), 'utf8'), 'main-08');
  assert.equal(await readFile(path.join(to, 'data/today-in-the-harbor/README.md'), 'utf8'), 'kw readme');
  assert.equal(await has(path.join(to, 'data/harbor/notes.txt')), false);
  assert.deepEqual(await syncHarborData({ from, to, date: '2026-12-08' }), [], 'second run copies nothing');
  await assert.rejects(syncHarborData({ from, to, date: 'tomorrow' }));
});

test('sync catches up a missed earlier day too', async () => {
  const from = await tmp();
  const to = await tmp();
  await put(from, 'data/harbor/2026-12-04.data.json', 'a');
  await put(from, 'data/harbor/2026-12-08.data.json', 'b');
  const copied = await syncHarborData({ from, to, date: '2026-12-08' });
  assert.deepEqual(copied.sort(), ['data/harbor/2026-12-04.data.json', 'data/harbor/2026-12-08.data.json']);
});

async function site(date, body = '<p>Close of Tuesday, December 8, 2026</p>') {
  const s = await tmp();
  await put(s, 'harbor-now/index.html', '<html><body>' + body + '</body></html>');
  await put(s, 'harbor-now/' + date + '/index.html', '<html><body>' + body + '</body></html>');
  return s;
}

test('check passes a complete, clean build', async () => {
  const kw = await tmp();
  await put(kw, 'data/harbor/2026-12-08.data.json', '{}');
  const s = await site('2026-12-08');
  assert.deepEqual(await checkKeelwiseHarbor({ site: s, kw, date: '2026-12-08' }), []);
});

test('check fails when the day has no data or no page', async () => {
  const kw = await tmp();
  const s = await tmp();
  await put(s, 'harbor-now/index.html', '<p>x</p>');
  const problems = await checkKeelwiseHarbor({ site: s, kw, date: '2026-12-08' });
  assert.equal(problems.length, 2);
  assert.match(problems.join('\n'), /data\/harbor\/2026-12-08\.data\.json/);
  assert.match(problems.join('\n'), /harbor-now\/2026-12-08\/index\.html/);
});

test('check accepts a hand-written midday as the midday data', async () => {
  const kw = await tmp();
  await put(kw, 'data/today-in-the-harbor/2026-12-08-midday.md', 'm');
  const s = await site('2026-12-08');
  assert.deepEqual(await checkKeelwiseHarbor({ site: s, kw, date: '2026-12-08', midday: true }), []);
  const kw2 = await tmp();
  assert.equal((await checkKeelwiseHarbor({ site: s, kw: kw2, date: '2026-12-08', midday: true })).length, 1);
});

test('check stops banned words in the visible text but not in attributes or scripts', async () => {
  const kw = await tmp();
  await put(kw, 'data/harbor/2026-12-08.data.json', '{}');
  for (const [body, label] of [
    ['<p>Rosie says hello</p>', 'Rosie'],
    ['<p>a paper account</p>', 'paper'],
    ['<p>an old chart</p>', 'old'],
    ['<p>stale news</p>', 'stale'],
    ['<p>Keelwise is calm</p>', 'Keelwise without Trading'],
  ]) {
    const problems = await checkKeelwiseHarbor({ site: await site('2026-12-08', body), kw, date: '2026-12-08' });
    assert.ok(problems.some((p) => p.includes('shows "' + label + '"')), label);
  }
  const quiet = '<img src="/assets/img/rosie-portrait.png" alt="x"><script>var paper = 1<\/script><p>Keelwise Trading, a bold and hold plan</p><!-- old note -->';
  assert.deepEqual(await checkKeelwiseHarbor({ site: await site('2026-12-08', quiet), kw, date: '2026-12-08' }), []);
  assert.equal(visibleText('<b>a</b><style>x</style>').replace(/\s+/g, ''), 'a');
});

test('the after-close and midday workflows start the Keelwise Trading job after the edition, without blocking it', async () => {
  for (const [file, midday] of [['harbor-daily.yml', false], ['harbor-midday.yml', true]]) {
    const y = await readFile(path.join(wfDir, file), 'utf8');
    const job = y.slice(y.indexOf('\n  keelwise:'));
    assert.ok(job.length > 20, file + ' has a keelwise job');
    assert.match(job, /needs: edition/);
    assert.match(job, /!cancelled\(\)/);
    assert.match(job, /vars\.HARBOR_KW_PUBLISH != 'off'/);
    assert.match(job, /status == 'written' \|\| needs\.edition\.outputs\.status == 'upload'/);
    assert.match(job, /uses: \.\/\.github\/workflows\/harbor-kw-publish\.yml/);
    assert.match(job, /contents: write/);
    assert.equal(/midday: true/.test(job), midday);
    // the edition job exposes what the Keelwise job needs, and its own steps are unchanged in order
    assert.match(y, /outputs:\n\s+status: \$\{\{ steps\.gen\.outputs\.status \}\}\n\s+date: \$\{\{ steps\.gen\.outputs\.date \}\}/);
    const edition = y.slice(y.indexOf('\n  edition:'), y.indexOf('\n  keelwise:'));
    assert.ok(!/keelwise|harbor-kw/i.test(edition.replace(/#.*$/gm, '')), 'the edition job does not mention Keelwise Trading steps');
    assert.ok(edition.includes('harbor-pages-deploy.sh lime-signalworks https://www.limesignalworks.com harbor-now'), 'the limesignalworks.com publish overlays harbor-now onto Pages');
  }
});

test('the reusable workflow builds KW from its own branch and publishes harbor-now onto the live Pages site', async () => {
  const y = await readFile(path.join(wfDir, 'harbor-kw-publish.yml'), 'utf8');
  const code = y.replace(/^\s*#.*$/gm, '');
  assert.match(y, /workflow_call:/);
  assert.match(y, /ref: site\/keelwise-mirror/);
  assert.match(y, /node scripts\/build-brand\.mjs keelwise/);
  assert.match(y, /harbor-kw-sync\.mjs/);
  assert.match(y, /harbor-kw-check\.mjs/);
  assert.match(y, /harbor-rewrite-public\.mjs kw-out\/harbor-now/);
  assert.match(y, /harbor-pages-deploy\.sh keelwise-trading https:\/\/www\.keelwisetrading\.com kw-out\/harbor-now/);
  assert.match(y, /secrets\.CLOUDFLARE_API_TOKEN/);
  assert.ok(!/HARBOR_FTP_|lftp|FTPS|harbor-kw-upload/.test(code), 'no GoDaddy FTP upload');
  assert.match(y, /git add data\/harbor data\/today-in-the-harbor data\/market-watchlist-brief\n/);
  assert.match(y, /data NOT committed/);
  const gate = y.indexOf('harbor-kw-check.mjs');
  const upload = y.indexOf('harbor-pages-deploy.sh');
  assert.ok(gate > 0 && upload > gate, 'the gate runs before the Pages publish');
  assert.ok(!/echo[^\n]*(PASSWORD|LFTP_PASSWORD|CLOUDFLARE_API_TOKEN)/.test(code), 'no secret is echoed');
});

test('the Pages deploy script rebuilds from the production manifest, overlays harbor-now, and never prints the token', async () => {
  const sh = await readFile(path.join(root, 'scripts', 'harbor-pages-deploy.sh'), 'utf8');
  const publish = await readFile(path.join(root, 'scripts', 'harbor-pages-publish.mjs'), 'utf8');
  const code = `${sh}\n${publish}`.replace(/^\s*#.*$/gm, '');
  assert.match(code, /harbor-pages-publish\.mjs/);
  assert.match(code, /unpack-special-files\.sh/);
  assert.match(code, /unpack-site-files\.sh/);
  assert.match(code, /--skip-caching/);
  assert.match(code, /deployments\/\$\{deploymentId\}/);
  assert.doesNotMatch(code, /downloadAsset|fetch\(url/);
  assert.match(code, /guardPagesTree/);
  assert.match(code, /wrangler@4/);
  assert.match(code, /CLOUDFLARE_API_TOKEN/);
  assert.doesNotMatch(code, /snapshot-live-site\.mjs/);
  assert.doesNotMatch(code, /PAGES_PUBLISH_1229_KEY/);
  assert.ok(!/echo[^\n]*\$CLOUDFLARE_API_TOKEN/.test(code));
  assert.ok(!code.includes('harbor-now-only'));
});

async function fakeLftp({ visible, size, rootOk = false }) {
  const dir = await tmp();
  const log = path.join(dir, 'calls.log');
  const script = [
    '#!/usr/bin/env bash',
    'echo "$*" >> "' + log + '"',
    'cmds="$*"',
    'if [[ "$cmds" == *"cd \\"/public_html/keelwise\\""* ]]; then ' + (visible ? 'exit 0' : 'exit 1') + '; fi',
    'if [[ "$cmds" == *"cd \\"/limited\\""* ]]; then ' + (rootOk ? 'exit 0' : 'exit 1') + '; fi',
    'if [[ "$cmds" == *"cd "* ]]; then exit 1; fi',
    'if [[ "$cmds" == *"cls -l"* ]]; then echo "-rw-r--r-- 1 u g ' + size + ' Dec  9 12:00 index.html"; exit 0; fi',
    'exit 0',
  ].join('\n');
  await writeFile(path.join(dir, 'lftp'), script);
  await chmod(path.join(dir, 'lftp'), 0o755);
  return { dir, log };
}

async function runUpload(fake, extraEnv = {}) {
  const build = await tmp();
  await put(build, 'index.html', '12345');
  const env = { ...process.env, PATH: fake.dir + path.delimiter + process.env.PATH, FTP_HOST: 'host.invalid', FTP_USER: 'u', LFTP_PASSWORD: 'secret-pass-xyz', FTP_VERIFY_CERT: 'no', ...extraEnv };
  return run('bash', [path.join(root, 'scripts', 'harbor-kw-upload.sh'), build], { env }).then(
    (r) => ({ code: 0, out: r.stdout + r.stderr }),
    (e) => ({ code: e.code, out: (e.stdout || '') + (e.stderr || '') }),
  );
}

test('upload script: finds /public_html/keelwise, mirrors without --delete, verifies, and never prints the password', async () => {
  const fake = await fakeLftp({ visible: true, size: 5 });
  const r = await runUpload(fake);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /site root on the FTP server: \/public_html\/keelwise/);
  assert.match(r.out, /Verified: remote harbor-now\/index\.html is 5 bytes/);
  const calls = await readFile(fake.log, 'utf8');
  assert.match(calls, /mirror --reverse --ignore-time --verbose .* "\/public_html\/keelwise\/harbor-now"/);
  assert.ok(!calls.includes('--delete'));
  assert.match(calls, /ssl-force true/);
  assert.ok(!r.out.includes('secret-pass-xyz') && !calls.includes('secret-pass-xyz'));
});

test('upload script: fails red with a clear fix when the account cannot see the Keelwise Trading folder', async () => {
  const fake = await fakeLftp({ visible: false, size: 5 });
  const r = await runUpload(fake);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /::error::Could not find the Keelwise Trading site root/);
  assert.match(r.out, /HARBOR_KW_FTP_USER/);
  assert.ok(!(await readFile(fake.log, 'utf8')).includes('mirror'), 'nothing was uploaded');
});

test('upload script: fails red when the uploaded page is not the size we built', async () => {
  const fake = await fakeLftp({ visible: true, size: 99 });
  const r = await runUpload(fake);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /expected 5/);
});

test('upload script: a separate Keelwise Trading FTP account uses its own home as the root', async () => {
  const fake = await fakeLftp({ visible: false, size: 5 });
  const r = await runUpload(fake, { KW_FTP_USER: 'kwuser', KW_FTP_PASSWORD: 'kw-secret-abc' });
  assert.match(r.out, /separate Keelwise Trading FTP account/);
  assert.ok(!r.out.includes('kw-secret-abc'));
});

test('upload script: an account limited to the harbor-now folder mirrors straight into it', async () => {
  const fake = await fakeLftp({ visible: false, size: 5, rootOk: true });
  const r = await runUpload(fake, { KW_FTP_USER: 'kwuser', KW_FTP_PASSWORD: 'kw-secret-abc', KW_FTP_HARBOR_DIR: '/limited' });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /harbor-now folder on the FTP server: \/limited/);
  const calls = await readFile(fake.log, 'utf8');
  assert.match(calls, /mirror --reverse --ignore-time --verbose .* "\/limited"/);
  assert.ok(!calls.includes('--delete') && !r.out.includes('kw-secret-abc'));
  const bad = await runUpload(await fakeLftp({ visible: false, size: 5, rootOk: false }), { KW_FTP_HARBOR_DIR: '/limited' });
  assert.notEqual(bad.code, 0);
  assert.match(bad.out, /not reachable/);
});
