#!/usr/bin/env node
/**
 * Export the limesignalworks.com LANDING package to dist/ (2026-12-04, owner decision:
 * Keelwise Trading is the main site; limesignalworks.com is one page that sends visitors there).
 *
 *   node scripts/export-landing.mjs [outDir]        (default: dist/)
 *   npm run package:godaddy                          (this export plus a zip)
 *
 * What ships: the landing page (index.html), a branded 404.html, robots.txt, sitemap.xml (only the
 * landing page), .htaccess (old pages -> Keelwise, see scripts/htaccess-landing.mjs), assets/,
 * contact-api/, comments-api/, the Search Console verification file, and the LIME legal pages
 * privacy/ and terms/ (Noal, 2026-12-03: the LIME legal pages stay on LIME).
 *
 * What deliberately does NOT ship: every other page folder (how-rosie-works, blog, harbor-now ...)
 * except the legal pages privacy/ and terms/.
 * Their sources stay in the repo, so the Keelwise brand build and history are untouched; only the
 * LIME package leaves them out, and .htaccess redirects the old addresses.
 *
 * NOT in the zip, on purpose: download/, downloads/, harbor-now/ and keelwise/. The Rosie-Update.exe lives on
 * the host in harbor-now/_download/ (uploaded by a GitHub Action over FTPS) and is served at
 * /download/... by an .htaccess rule. The Rosie-Setup-*.zip files live on the host in
 * public_html/downloads/rosie/<hash>/. Gump is moving the Keelwise site into public_html/keelwise/; this package must never include that folder, so an unzip-over cannot overwrite it. Unzip this package OVER public_html (merge, never "delete
 * everything first") so those files and the host's per-folder .htaccess are left alone. Nothing here
 * uploads anything.
 *
 * The normal full-site export (scripts/export-static.mjs) is unchanged: build-brand.mjs uses it.
 */
import { cp, rm, mkdir, access, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { writeLandingHtaccess } from './htaccess-landing.mjs';
import { landingHtml, landingNotFoundHtml, LANDING_ROBOTS, LANDING_SITEMAP } from '../src/landing.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'dist'));

// Copied as-is from the repo.
const SHIP = [
  'assets',
  'comments-api',
  'contact-api',
  // Search Console verification. Never remove this file from the repo or the zip,
  // or the https://limesignalworks.com property loses verification.
  'google51a6ef7a736f12ff.html',
  // LIME legal pages stay on LIME (Noal, 2026-12-03). Their .htaccess keep rules serve them
  // here with 200 instead of redirecting to Keelwise. They use only /assets/ and /contact-api/.
  'privacy',
  'terms',
];

for (const item of SHIP) {
  try {
    await access(path.join(root, item));
  } catch {
    throw new Error(`export-landing: ${item} is missing`);
  }
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

// Never ship stored comments or contact messages from a local test run: only each folder's own .htaccess.
const privateData = [
  path.join(root, 'comments-api', 'data') + path.sep,
  path.join(root, 'contact-api', 'data') + path.sep,
];
const shipIt = (src) => !privateData.some((dir) => src.startsWith(dir)) || path.basename(src) === '.htaccess';
for (const item of SHIP) await cp(path.join(root, item), path.join(out, item), { recursive: true, filter: shipIt });

await writeFile(path.join(out, 'index.html'), landingHtml(), 'utf8');
await writeFile(path.join(out, '404.html'), landingNotFoundHtml(), 'utf8');
await writeFile(path.join(out, 'robots.txt'), LANDING_ROBOTS, 'utf8');
await writeFile(path.join(out, 'sitemap.xml'), LANDING_SITEMAP, 'utf8');
const { redirects } = await writeLandingHtaccess(out, root);
console.log(`exported landing package (${redirects} redirect rules) to ${path.relative(root, out) || '.'}/`);
