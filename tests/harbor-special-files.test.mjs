import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const special = ['_worker.js', '_headers', '_redirects', '_routes.json'];

async function siteRoot(label) {
  const dir = await mkdtemp(path.join(os.tmpdir(), `special-${label}-`));
  for (const name of special) {
    await writeFile(path.join(dir, name), `${label} ${name}\n`);
  }
  await writeFile(path.join(dir, 'index.html'), `${label} index\n`);
  await mkdir(path.join(dir, 'data'), { recursive: true });
  await writeFile(path.join(dir, 'data', 'harbor-glossary.json'), `${label} glossary\n`);
  await mkdir(path.join(dir, 'harbor-now'), { recursive: true });
  await writeFile(path.join(dir, 'harbor-now', 'index.html'), `${label} harbor\n`);
  return dir;
}

test('pack-special-files writes an encrypted bundle the unpack script can restore', async () => {
  const lime = await siteRoot('lime');
  const kw = await siteRoot('kw');
  const unpacked = await mkdtemp(path.join(os.tmpdir(), 'special-out-'));
  const bundle = path.join(await mkdtemp(path.join(os.tmpdir(), 'special-bundle-')), 'special-files.tgz.enc');
  try {
    await run('bash', [path.join(root, 'scripts', 'pack-special-files.sh'), lime, kw], {
      env: {
        ...process.env,
        PAGES_SPECIAL_FILES_KEY: 'test-special-files-key',
        HARBOR_SPECIAL_FILES_BUNDLE: bundle,
        HARBOR_SITE_FILES_LIME_BUNDLE: path.join(path.dirname(bundle), 'site-files-lime.tgz.enc'),
        HARBOR_SITE_FILES_KW_BUNDLE: path.join(path.dirname(bundle), 'site-files-kw.tgz.enc'),
      },
    });
    const packed = await readFile(bundle);
    assert.equal(packed.includes(Buffer.from('lime _worker.js')), false);
    await run('bash', [path.join(root, 'scripts', 'unpack-special-files.sh'), unpacked], {
      env: { ...process.env, PAGES_SPECIAL_FILES_KEY: 'test-special-files-key', HARBOR_SPECIAL_FILES_BUNDLE: bundle },
    });
    assert.equal(await readFile(path.join(unpacked, 'lime-signalworks', '_worker.js'), 'utf8'), 'lime _worker.js\n');
    assert.equal(await readFile(path.join(unpacked, 'keelwise-trading', '_redirects'), 'utf8'), 'kw _redirects\n');
    const siteOut = await mkdtemp(path.join(os.tmpdir(), 'site-out-'));
    const kwBundle = path.join(path.dirname(bundle), 'site-files-kw.tgz.enc');
    await run('bash', [path.join(root, 'scripts', 'unpack-site-files.sh'), 'keelwise-trading', siteOut], {
      env: { ...process.env, PAGES_SPECIAL_FILES_KEY: 'test-special-files-key', HARBOR_SITE_FILES_KW_BUNDLE: kwBundle },
    });
    assert.equal(await readFile(path.join(siteOut, 'data', 'harbor-glossary.json'), 'utf8'), 'kw glossary\n');
    await assert.rejects(readFile(path.join(siteOut, 'harbor-now', 'index.html')), /ENOENT/);
    await rm(siteOut, { recursive: true, force: true });
  } finally {
    await rm(path.dirname(bundle), { recursive: true, force: true });
    await rm(lime, { recursive: true, force: true });
    await rm(kw, { recursive: true, force: true });
    await rm(unpacked, { recursive: true, force: true });
  }
});

test('pack-special-files refuses a site root that is missing a Functions file', async () => {
  const lime = await siteRoot('lime');
  const kw = await siteRoot('kw');
  await rm(path.join(kw, '_worker.js'));
  await assert.rejects(
    run('bash', [path.join(root, 'scripts', 'pack-special-files.sh'), lime, kw], {
      env: { ...process.env, PAGES_SPECIAL_FILES_KEY: 'test-special-files-key' },
    }),
    /keelwise-trading is missing _worker\.js/,
  );
  await rm(lime, { recursive: true, force: true });
  await rm(kw, { recursive: true, force: true });
});
