/**
 * Pre-deploy guard for a Cloudflare Pages Direct Upload.
 * A Pages deploy replaces the whole site, so a missing Functions file or a
 * sudden drop in file count must abort before wrangler runs.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

export const REQUIRED_SPECIAL_FILES = ['_worker.js', '_routes.json', '_headers', '_redirects'];
export const MAX_FILE_DROP = 3;

export function listFiles(root) {
  const out = [];
  const walk = (dir, prefix) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      const rel = prefix ? `${prefix}/${name}` : name;
      if (statSync(full).isDirectory()) walk(full, rel);
      else out.push(rel);
    }
  };
  if (existsSync(root)) walk(root, '');
  return out.sort();
}

export function guardPagesTree({
  treeDir,
  productionPaths,
  maxDrop = MAX_FILE_DROP,
} = {}) {
  const errors = [];
  if (!treeDir || !existsSync(treeDir)) {
    return { ok: false, errors: ['deploy tree is missing'], fileCount: 0, productionCount: 0 };
  }

  for (const name of REQUIRED_SPECIAL_FILES) {
    const full = path.join(treeDir, name);
    if (!existsSync(full) || !statSync(full).isFile() || statSync(full).size === 0) {
      errors.push(`missing ${name}`);
    }
  }

  const files = listFiles(treeDir);
  const present = new Set(files.map((rel) => `/${rel}`));
  const production = [...new Set(productionPaths || [])].map((p) => (p.startsWith('/') ? p : `/${p}`));

  for (const prodPath of production) {
    if (prodPath === '/harbor-now' || prodPath.startsWith('/harbor-now/')) continue;
    if (REQUIRED_SPECIAL_FILES.includes(prodPath.slice(1))) continue;
    if (!present.has(prodPath)) errors.push(`production file missing from deploy tree: ${prodPath}`);
  }

  const productionCount = production.length + REQUIRED_SPECIAL_FILES.length;
  const fileCount = files.length;
  if (fileCount < productionCount - maxDrop) {
    errors.push(`file count dropped from ${productionCount} to ${fileCount}, more than ${maxDrop}`);
  }

  return {
    ok: errors.length === 0,
    errors,
    fileCount,
    productionCount,
  };
}

export function formatGuardFailure(result) {
  return result.errors.map((line) => `guard: ${line}`).join('\n');
}
