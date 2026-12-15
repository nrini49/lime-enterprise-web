/**
 * Apache .htaccess for GoDaddy cPanel (and any Apache host).
 * Path redirects are read from scripts/redirects.json.
 * Also: HTTPS, apex → www (308), no directory listing,
 * a branded 404, and a forbid-list so a whole-repo upload cannot serve source.
 *
 *   node scripts/write-htaccess.mjs        # writes ./.htaccess
 *   npm run export / npm run package:godaddy  # include it in the upload set
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DOMAIN = 'limesignalworks.com';
const WWW = `www.${DOMAIN}`;
const HOST_RE = DOMAIN.replace(/\./g, '\\.');

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * A fragment in the destination must be quoted, or Apache reads `#` as a comment
 * and drops the flags. NE keeps `#` a fragment instead of encoding it as `%23`.
 */
function apacheDestination(dest) {
  if (!dest.includes('#')) return { target: dest, flags: '' };
  return { target: `"${dest}"`, flags: ',NE' };
}

/** Turn one redirect into a mod_rewrite rule. */
export function redirectRule(r) {
  const code = r.permanent ? 301 : 302;
  const { target, flags } = apacheDestination(r.destination);
  if (r.source.includes(':path*')) {
    const prefix = escapeRegex(r.source.replace(/\/:path\*$/, '').replace(/^\//, ''));
    // ':path*' at the end of the destination keeps the rest of the old path (as $1).
    if (r.destination.endsWith(':path*')) {
      const base = r.destination.replace(/:path\*$/, '');
      return `  RewriteRule ^${prefix}(?:/(.*))?$ ${base}$1 [R=${code},L]`;
    }
    return `  RewriteRule ^${prefix}(/.*)?$ ${target} [R=${code}${flags},L]`;
  }
  const page = escapeRegex(r.source.replace(/^\//, '').replace(/\/$/, ''));
  return `  RewriteRule ^${page}/?$ ${target} [R=${code}${flags},L]`;
}

export function htaccessText(redirects) {
  const rules = [...new Set(redirects.map(redirectRule))].join('\n');
  return `# LIME Signalworks — Apache rules for GoDaddy cPanel (Web Hosting Deluxe).
# Path redirects are generated from scripts/redirects.json. Do not hand-edit the rule list;
# change scripts/redirects.json and run \`npm run build\` (or node scripts/write-htaccess.mjs).

DirectoryIndex index.html
Options -Indexes
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # 404 error document (2026-12-11). Apache fetches /404.html as an internal redirect
  # with REDIRECT_STATUS=404. If a later rule rewrites that request again, the error page
  # itself 404s and Apache shows "Additionally, a 404 Not Found error was encountered".
  # Stop here so the error document is served as the file it names. Normal requests to
  # /404.html have no REDIRECT_STATUS and are unchanged.
  RewriteCond %{ENV:REDIRECT_STATUS} =404
  RewriteRule ^404\\.html$ - [L]

  # Apex → https://www in one hop (308).
  RewriteCond %{HTTP_HOST} ^${HOST_RE}$ [NC]
  RewriteRule ^ https://${WWW}%{REQUEST_URI} [R=308,L]

  # HTTP on www (or any other host) → HTTPS on the same host.
  RewriteCond %{HTTPS} !=on
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]

  # Old paths, from scripts/redirects.json (301 unless marked otherwise).
  # /data/harbor/* is a 302 to /harbor-now/, and must sit above the /data/ block.
${rules}

  # One blog, on www (2026-12-01). The daily publisher's GitHub Action uploads the built
  # blog/ folder and sitemap.xml over FTPS into harbor-now/_blog/ (the only folder its FTP
  # login can write). These internal rewrites serve that fresher copy at the normal www
  # addresses (/blog/, /blog/<slug>/, /sitemap.xml) with no redirect. Paths are checked
  # inside this site's own folder (from REQUEST_FILENAME), not DOCUMENT_ROOT, which on an addon
  # domain can point at the main site's folder. If the uploaded copy
  # is missing, the files from the last cPanel upload are served as before.
  RewriteCond %{REQUEST_FILENAME} ^(.*?)/blog(?:/|$)
  RewriteCond %1/harbor-now/_blog/index.html -f
  RewriteRule ^blog/?$ /harbor-now/_blog/index.html [L]
  RewriteCond %{REQUEST_FILENAME} ^(.*?)/blog/
  RewriteCond %1/harbor-now/_blog/$1/index.html -f
  RewriteRule ^blog/([a-z0-9]+(?:-[a-z0-9]+)*)/?$ /harbor-now/_blog/$1/index.html [L]
  RewriteCond %{REQUEST_FILENAME} ^(.*)/sitemap\\.xml$
  RewriteCond %1/harbor-now/_blog/sitemap.xml -f
  RewriteRule ^sitemap\\.xml$ /harbor-now/_blog/sitemap.xml [L]

  # Rosie one-click update link (prepared 2026-12-01, not live until this .htaccess is uploaded).
  # The rosie-download branch's GitHub Action uploads Rosie-Update.exe and its .sha256 over FTPS
  # into harbor-now/_download/ (the Harbor FTP login can write only harbor-now/). These internal
  # rewrites serve them at https://www.limesignalworks.com/download/... with no redirect.
  RewriteCond %{REQUEST_FILENAME} ^(.*?)/download/
  RewriteCond %1/harbor-now/_download/$1 -f
  RewriteRule ^download/(Rosie-Update\\.exe(?:\\.sha256)?)$ /harbor-now/_download/$1 [L]

  # If the whole repo is uploaded by mistake, do not serve source or internals.
  RewriteRule ^(data|src|tests|scripts|node_modules)(/|$) - [F,L]
  RewriteRule ^(package(-lock)?\\.json|README\\.md|CNAME|\\.gitignore)$ - [F,L]
  RewriteRule ^\\.git - [F,L]
</IfModule>
`;
}

export async function writeHtaccess(destDir, repoDir = destDir) {
  const raw = await readFile(path.join(repoDir, 'scripts/redirects.json'), 'utf8');
  const { redirects = [] } = JSON.parse(raw);
  const text = htaccessText(redirects);
  const dest = path.join(destDir, '.htaccess');
  await writeFile(dest, text, 'utf8');
  return { dest, redirects: redirects.length, text };
}
