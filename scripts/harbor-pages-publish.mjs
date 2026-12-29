#!/usr/bin/env node
/**
 * Rebuild a Direct Upload Pages tree from the current production deployment,
 * overlay harbor-now/, restore Functions files, guard, then deploy or dry-run.
 *
 *   node scripts/harbor-pages-publish.mjs --project lime-signalworks --harbor harbor-now --dry-run
 *
 * Static assets come from the encrypted site-file bundle and are checked against
 * the Cloudflare deployment manifest. harbor-now/ is not copied from production,
 * because the overlay replaces it. _worker.js, _routes.json, _headers and
 * _redirects come from the encrypted Functions bundle.
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash as blake3 } from 'blake3';
import { REQUIRED_SPECIAL_FILES, formatGuardFailure, guardPagesTree, listFiles } from './harbor-pages-guard.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACCOUNT_FALLBACK = '6a74933e2a519bf8147eba7de421ec98';

function arg(name, fallback = '') {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const project = arg('--project');
const harborDir = path.resolve(arg('--harbor', 'harbor-now'));
const dryRun = process.argv.includes('--dry-run');
const token = process.env.CLOUDFLARE_API_TOKEN || '';
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || ACCOUNT_FALLBACK;

if (!project) {
  console.error('usage: harbor-pages-publish.mjs --project <pages-project> --harbor <dir> [--dry-run]');
  process.exit(1);
}
if (!token) {
  console.error(`CLOUDFLARE_API_TOKEN is not set; Harbor Now was not published to Cloudflare Pages project ${project}.`);
  process.exit(1);
}
if (!existsSync(path.join(harborDir, 'index.html'))) {
  console.error(`${harborDir}/index.html is missing; nothing was deployed.`);
  process.exit(1);
}

function pagesHash(buf, relPath) {
  const ext = path.extname(relPath).replace(/^\./, '');
  return blake3(Buffer.from(buf.toString('base64') + ext)).toString('hex').slice(0, 32);
}

async function cf(pathname) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${pathname}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(`Cloudflare API ${pathname} failed: ${res.status} ${JSON.stringify(body.errors || body)}`);
  }
  return body.result;
}

function siteDir() {
  const override = process.env.HARBOR_PAGES_SITE_DIR;
  if (!override) {
    throw new Error('HARBOR_PAGES_SITE_DIR is not set; unpack the encrypted site-file bundle before publishing');
  }
  return path.resolve(override);
}

function copyProductionFile(assetPath, expectedHash, dest) {
  const src = path.join(siteDir(), assetPath.replace(/^\/+/, ''));
  if (!existsSync(src)) {
    throw new Error(`site bundle is missing ${assetPath}`);
  }
  const buf = readFileSync(src);
  const actual = pagesHash(buf, assetPath);
  if (actual !== expectedHash) {
    throw new Error(`hash mismatch for ${assetPath}: expected ${expectedHash}, got ${actual}`);
  }
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, buf);
}

function specialDir() {
  const override = process.env.HARBOR_PAGES_SPECIAL_DIR;
  if (!override) {
    throw new Error('HARBOR_PAGES_SPECIAL_DIR is not set; unpack .harbor/special-files.tgz.enc before publishing');
  }
  return path.resolve(override);
}

function copySpecialFiles(treeDir) {
  const from = specialDir();
  for (const name of REQUIRED_SPECIAL_FILES) {
    const src = path.join(from, name);
    if (!existsSync(src)) {
      throw new Error(`missing ${name} in ${from}; refusing to deploy without Pages Functions files`);
    }
    cpSync(src, path.join(treeDir, name));
  }
}

function diffTrees(productionFiles, treeDir) {
  const candidate = new Map();
  for (const rel of listFiles(treeDir)) {
    if (REQUIRED_SPECIAL_FILES.includes(rel)) continue;
    const buf = readFileSync(path.join(treeDir, rel));
    candidate.set(`/${rel}`, pagesHash(buf, rel));
  }
  const added = [];
  const removed = [];
  const changed = [];
  for (const [filePath, hash] of candidate) {
    if (!(filePath in productionFiles)) added.push(filePath);
    else if (productionFiles[filePath] !== hash) changed.push(filePath);
  }
  for (const filePath of Object.keys(productionFiles)) {
    if (!candidate.has(filePath)) removed.push(filePath);
  }
  return {
    added: added.sort(),
    removed: removed.sort(),
    changed: changed.sort(),
  };
}

const projectInfo = await cf(`/accounts/${accountId}/pages/projects/${project}`);
const deploymentId = projectInfo.canonical_deployment?.id || projectInfo.latest_deployment?.id;
if (!deploymentId) throw new Error(`no production deployment for ${project}`);
const deployment = await cf(`/accounts/${accountId}/pages/projects/${project}/deployments/${deploymentId}`);
const productionFiles = deployment.files || {};
const productionPaths = Object.keys(productionFiles);
if (!productionPaths.length) throw new Error(`deployment ${deploymentId} returned an empty file manifest`);
if (deployment.uses_functions !== true) {
  throw new Error(`deployment ${deploymentId} does not report Pages Functions; refusing to publish`);
}

const treeDir = await mkdtemp(path.join(tmpdir(), `harbor-pages-${project}-`));
try {
  console.log(`Production ${project} deployment ${deploymentId}: ${productionPaths.length} static files.`);
  const keptPaths = productionPaths.filter((assetPath) => assetPath !== '/harbor-now' && !assetPath.startsWith('/harbor-now/'));
  console.log(`Copying ${keptPaths.length} production files from the encrypted site bundle; harbor-now/ comes from the overlay.`);
  for (const assetPath of keptPaths) {
    const rel = assetPath.replace(/^\/+/, '');
    copyProductionFile(assetPath, productionFiles[assetPath], path.join(treeDir, rel));
  }

  rmSync(path.join(treeDir, 'harbor-now'), { recursive: true, force: true });
  mkdirSync(path.join(treeDir, 'harbor-now'), { recursive: true });
  cpSync(harborDir, path.join(treeDir, 'harbor-now'), { recursive: true });
  copySpecialFiles(treeDir);

  const guard = guardPagesTree({ treeDir, productionPaths });
  if (!guard.ok) {
    console.error(formatGuardFailure(guard));
    process.exit(1);
  }

  const diff = diffTrees(productionFiles, treeDir);
  console.log(`File diff against production ${project} ${deploymentId}:`);
  console.log(`  production static files: ${productionPaths.length}`);
  console.log(`  deploy tree files: ${guard.fileCount}`);
  console.log(`  added (${diff.added.length}):`);
  for (const filePath of diff.added) console.log(`    + ${filePath}`);
  console.log(`  removed (${diff.removed.length}):`);
  for (const filePath of diff.removed) console.log(`    - ${filePath}`);
  console.log(`  changed (${diff.changed.length}):`);
  for (const filePath of diff.changed) console.log(`    ~ ${filePath}`);
  console.log(`  special files: ${REQUIRED_SPECIAL_FILES.join(', ')}`);

  if (dryRun) {
    console.log(`Dry run: ${project} was not deployed.`);
    process.exit(0);
  }

  const { spawnSync } = await import('node:child_process');
  const deployed = spawnSync('npx', ['--yes', 'wrangler@4', 'pages', 'deploy', treeDir, '--project-name', project, '--branch', 'main', '--commit-dirty=true', '--skip-caching'], {
    stdio: 'inherit',
    env: process.env,
  });
  if (deployed.status !== 0) process.exit(deployed.status || 1);
  console.log(`Published Harbor Now to Cloudflare Pages project ${project}.`);
} finally {
  rmSync(treeDir, { recursive: true, force: true });
}
