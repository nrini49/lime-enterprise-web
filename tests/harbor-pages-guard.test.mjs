import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { guardPagesTree, REQUIRED_SPECIAL_FILES } from '../scripts/harbor-pages-guard.mjs';

function tree(files) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pages-guard-'));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

const special = Object.fromEntries(REQUIRED_SPECIAL_FILES.map((name) => [name, `${name}\n`]));

test('pages guard accepts a complete tree that keeps production files and Functions files', () => {
  const dir = tree({
    ...special,
    'index.html': 'home',
    'harbor-now/index.html': 'harbor',
    'assets/css/site.css': 'css',
  });
  const result = guardPagesTree({
    treeDir: dir,
    productionPaths: ['/index.html', '/harbor-now/index.html', '/assets/css/site.css'],
  });
  assert.equal(result.ok, true, result.errors.join('; '));
});

test('pages guard aborts when a Functions or special file is missing', () => {
  for (const missing of REQUIRED_SPECIAL_FILES) {
    const files = {
      ...special,
      'index.html': 'home',
      'harbor-now/index.html': 'harbor',
    };
    delete files[missing];
    const result = guardPagesTree({
      treeDir: tree(files),
      productionPaths: ['/index.html', '/harbor-now/index.html'],
    });
    assert.equal(result.ok, false, `${missing} should fail the guard`);
    assert.match(result.errors.join('\n'), new RegExp(`missing ${missing.replace('.', '\\.')}`));
  }
});

test('pages guard aborts when the file count drops by more than a few', () => {
  const dir = tree({
    ...special,
    'index.html': 'home',
    'harbor-now/index.html': 'harbor',
  });
  const productionPaths = [
    '/index.html',
    '/harbor-now/index.html',
    '/about/index.html',
    '/privacy/index.html',
    '/terms/index.html',
    '/blog/index.html',
  ];
  const result = guardPagesTree({ treeDir: dir, productionPaths, maxDrop: 3 });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /file count dropped/);
  assert.match(result.errors.join('\n'), /production file missing/);
});
