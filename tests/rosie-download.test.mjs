import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { htaccessText } from '../scripts/htaccess.mjs';

const text = htaccessText([]);

function ruleFor(src) {
  const m = src.match(/RewriteRule \^download\/(.+)\$ \/harbor-now\/_download\/\$1 \[L\]/);
  assert.ok(m, 'the /download/ rewrite is in .htaccess');
  return new RegExp('^download/' + m[1] + '$');
}

test('www /download/ serves only the two update files from harbor-now/_download/', () => {
  const re = ruleFor(text);
  assert.ok(re.test('download/Rosie-Update.exe'));
  assert.ok(re.test('download/Rosie-Update.exe.sha256'));
  for (const bad of ['download/', 'download/x.exe', 'download/Rosie-UpdateXexe',
    'download/../.htaccess', 'download/Rosie-Update.exe.bak']) {
    assert.ok(!re.test(bad), bad);
  }
  assert.match(text, /RewriteCond %\{DOCUMENT_ROOT\}\/harbor-now\/_download\/\$1 -f/);
});

test('the rewrite sits above the source-folder blocks, and the committed .htaccess matches', async () => {
  assert.ok(text.indexOf('_download') < text.indexOf('do not serve source'));
  const committed = await readFile(new URL('../.htaccess', import.meta.url), 'utf8');
  assert.ok(committed.includes('/harbor-now/_download/$1 [L]'));
});
