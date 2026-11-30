/**
 * Public site copy must not name Interactive Brokers (or IB/IBKR/TWS),
 * tastytrade, or thinkorswim. Schwab is the only broker named, for stocks
 * and ETFs, with no wording about future brokers.
 * Public pages and source must also not name Vercel, Redis, or Upstash.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const FORBIDDEN_NAMES = /Interactive Brokers|\bIBKR\b|\bIB Gateway\b|interactivebrokers|tastytrade|thinkorswim|vercel\.app|\bvercel\b|\bupstash\b|\bredis\b/gi;
const FORBIDDEN_TICKER = /\bIB\b|\bTWS\b/g;

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  '.cache',
  'tests',
]);

const SKIP_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg',
  '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3', '.pdf', '.zip',
]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      walk(p, out);
      continue;
    }
    if (SKIP_EXT.has(path.extname(name).toLowerCase())) continue;
    if (name === 'package-lock.json' || name === 'package.json') continue;
    out.push(p);
  }
  return out;
}

function hitsIn(text, file) {
  const found = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const re of [FORBIDDEN_NAMES, FORBIDDEN_TICKER]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        found.push(`${path.relative(root, file)}:${i + 1}:${m[0]}`);
      }
    }
  }
  return found;
}

test('public pages, data, and source have no IB, tastytrade, thinkorswim, Vercel, Redis, or Upstash', () => {
  const files = walk(root).filter((p) => {
    const rel = path.relative(root, p);
    // README is public-ish docs in the repo; include it.
    // Keep test files out (they may mention forbidden names in denylists).
    if (rel.startsWith('tests' + path.sep)) return false;
    return /\.(html|xml|mjs|js|json|md|txt|css)$/i.test(rel) || rel === 'README.md' || rel === '.htaccess';
  });
  const all = [];
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    all.push(...hitsIn(text, file));
  }
  assert.deepEqual(all, [], `forbidden broker names:\n${all.join('\n')}`);
});
