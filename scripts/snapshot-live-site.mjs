#!/usr/bin/env node
/**
 * Download the current public site so a Harbor Now publish can overlay
 * harbor-now/ onto Cloudflare Pages without wiping the rest of a Direct Upload project.
 *
 *   node scripts/snapshot-live-site.mjs https://www.limesignalworks.com /tmp/live-lime
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = process.argv[2];
const outDir = path.resolve(process.argv[3] || 'live-snapshot');
if (!origin) {
  console.error('usage: snapshot-live-site.mjs <origin> <out-dir>');
  process.exit(1);
}

const base = new URL(origin);
const seen = new Set();
const queue = ['/', '/sitemap.xml', '/robots.txt', '/404.html', '/favicon.ico'];
const ATTR = /\b(?:href|src|poster|srcset)=["']([^"']+)["']/gi;
const CSS_URL = /url\((['"]?)([^'")]+)\1\)/gi;

function localPath(url) {
  const u = new URL(url, base);
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '') p = '/index.html';
  return p.replace(/^\/+/, '');
}

function enqueue(raw, from) {
  if (!raw || raw.startsWith('data:') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) return;
  for (const part of raw.split(',')) {
    const candidate = part.trim().split(/\s+/)[0];
    if (!candidate) continue;
    let next;
    try {
      next = new URL(candidate, from);
    } catch {
      continue;
    }
    if (next.origin !== base.origin) continue;
    next.hash = '';
    const key = next.pathname + next.search;
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(next.pathname + next.search);
  }
}

async function fetchOne(pathname) {
  const url = new URL(pathname, base);
  const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'harbor-now-pages-publish' } });
  if (!res.ok) {
    if (pathname !== '/favicon.ico' && pathname !== '/404.html') {
      console.warn(`skip ${res.status} ${pathname}`);
    }
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const rel = localPath(url);
  const dest = path.join(outDir, rel);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  const type = res.headers.get('content-type') || '';
  if (/html|css|xml|javascript|json|text\/plain/.test(type) || /\.(html|css|xml|js|json|txt|svg)$/i.test(rel)) {
    const text = buf.toString('utf8');
    ATTR.lastIndex = 0;
    let m;
    while ((m = ATTR.exec(text))) enqueue(m[1], url);
    if (/css/.test(type) || rel.endsWith('.css')) {
      CSS_URL.lastIndex = 0;
      while ((m = CSS_URL.exec(text))) enqueue(m[2], url);
    }
    if (rel.endsWith('sitemap.xml')) {
      for (const loc of text.matchAll(/<loc>(.*?)<\/loc>/g)) enqueue(loc[1], url);
    }
  }
}

await mkdir(outDir, { recursive: true });
for (const start of queue) seen.add(start);
let n = 0;
while (queue.length) {
  const next = queue.shift();
  await fetchOne(next);
  n += 1;
  if (n > 8000) throw new Error('snapshot exceeded 8000 files');
}
console.log(`snapshotted ${n} paths from ${base.origin} into ${outDir}`);
