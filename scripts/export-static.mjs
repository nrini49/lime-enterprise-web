#!/usr/bin/env node
/**
 * Copy the built site into dist/ as plain static files, ready to unzip or copy
 * into GoDaddy cPanel public_html.
 *   npm run build && npm run export   →   dist/
 *   npm run package:godaddy           →   dist/ plus a zip
 * dist/ is gitignored. It holds the site pages, 404.html, the Harbor Now
 * editions, the sample-data demos, the assets, and an .htaccess. It does not
 * include /preview/evidence/, source, tests, or data. comments-api/ is the blog
 * comments endpoint (PHP); its stored comments live outside public_html. Nothing here uploads
 * anything; the upload is a separate, manual step after Noal approves.
 */
import { cp, rm, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { writeHtaccess } from './htaccess.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'dist'));
const SHIP = [
  'index.html',
  '404.html',
  'how-keelwise-trading-works',
  'indicators',
  'products',
  'tools-we-trust',
  'go',
  'buy-keelwise-trading',
  'try-keelwise-trading',
  'help',
  'crew',
  'what-youll-need',
  'meet-the-kw-alerts',
  'harbor-crew',
  'guides',
  'harbor-now',
  'blog',
  'privacy',
  'terms',
  'keelwise-trading-demo',
  'keelwise-trading-demo-schwab',
  // Old addresses that now 301 to the new ones: each holds only a redirect .htaccess.
  'try-rosie',
  'how-rosie-works',
  'rosie-demo',
  'rosie-demo-schwab',
  'buy-rosie',
  'assets',
  'comments-api',
  'contact-api',
  'robots.txt',
  'sitemap.xml',
  // Search Console verification. Never remove this file from the repo or the zip,
  // or the https://limesignalworks.com property loses verification.
  'google51a6ef7a736f12ff.html',
];

async function mustExist(rel) {
  try {
    await access(path.join(root, rel));
  } catch {
    throw new Error(`export: ${rel} is missing; run npm run build first`);
  }
}

for (const item of SHIP) await mustExist(item);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// Never ship stored comments or contact messages from a local test run: only each folder's own .htaccess.
const privateData = [
  path.join(root, 'comments-api', 'data') + path.sep,
  path.join(root, 'contact-api', 'data') + path.sep,
];
const shipIt = (src) =>
  !privateData.some((dir) => src.startsWith(dir)) || path.basename(src) === '.htaccess';
for (const item of SHIP) await cp(path.join(root, item), path.join(out, item), { recursive: true, filter: shipIt });
const { redirects } = await writeHtaccess(out, root);
console.log(`exported ${SHIP.join(', ')} and .htaccess (${redirects} redirects) to dist/`);
