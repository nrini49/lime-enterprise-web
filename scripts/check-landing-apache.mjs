#!/usr/bin/env node
/**
 * Run the landing package's .htaccess in a real Apache (no root needed) and check a list of
 * addresses. Needs apache2 (apache2ctl / /usr/sbin/apache2), openssl and curl on the machine.
 *
 *   node scripts/export-landing.mjs dist && node scripts/check-landing-apache.mjs [dist]
 *
 * It serves a COPY of the package over HTTPS on 127.0.0.1:8443 with a self-signed certificate,
 * adds a pretend host folder harbor-now/_download/Rosie-Update.exe (the way the real host has
 * it), and prints one line per address. Exit code 1 if any line fails. Uploads nothing.
 */
import { spawnSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const dist = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) || path.join(root, 'dist'));
// Optional full sweep: --lime-full <dir of the old full LIME export> --keelwise <dir of a Keelwise build>.
// Every old page file must redirect to a file that exists in the Keelwise build.
const limeFull = opt('--lime-full') && path.resolve(opt('--lime-full'));
const keelwiseDir = opt('--keelwise') && path.resolve(opt('--keelwise'));
const KW = 'https://www.keelwisetrading.com';
const PORT = 8443;

const apache = ['/usr/sbin/apache2', '/usr/sbin/httpd'].find((p) => existsSync(p));
if (!apache) {
  console.log('SKIP: no apache2 found on this machine');
  process.exit(0);
}
const modDir = ['/usr/lib/apache2/modules', '/usr/lib64/httpd/modules'].find((p) => existsSync(p));

const tmp = mkdtempSync(path.join(os.tmpdir(), 'landing-apache-'));
const docroot = path.join(tmp, 'public_html');
cpSync(dist, docroot, { recursive: true });
// Pretend host state: the exe and the host's per-folder .htaccess, uploaded by the GitHub Action.
mkdirSync(path.join(docroot, 'harbor-now/_download'), { recursive: true });
writeFileSync(path.join(docroot, 'harbor-now/_download/Rosie-Update.exe'), 'MZ-pretend-exe');
writeFileSync(path.join(docroot, 'harbor-now/_download/Rosie-Update.exe.sha256'), 'abc  Rosie-Update.exe\n');
// Pretend host state: the Rosie setup zip, already on the host at public_html/downloads/rosie/<hash>/.
const SETUP_ZIP = 'downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d-d2d9f10-protected.zip';
mkdirSync(path.dirname(path.join(docroot, SETUP_ZIP)), { recursive: true });
writeFileSync(path.join(docroot, SETUP_ZIP), 'PK-pretend-zip');
// Leftovers from the old full site that unzip-over leaves behind: they must still redirect.
mkdirSync(path.join(docroot, 'how-rosie-works'), { recursive: true });
writeFileSync(path.join(docroot, 'how-rosie-works/index.html'), 'OLD LIME PAGE');
mkdirSync(path.join(docroot, 'harbor-now/2026-12-03'), { recursive: true });
writeFileSync(path.join(docroot, 'harbor-now/2026-12-03/index.html'), 'OLD HARBOR EDITION');
mkdirSync(path.join(docroot, '.well-known/acme-challenge'), { recursive: true });
writeFileSync(path.join(docroot, '.well-known/acme-challenge/token'), 'token-ok');
// Pretend post-move state: Keelwise lives in public_html/keelwise/ (LIME must redirect this away).
mkdirSync(path.join(docroot, 'keelwise/how-keelwise-trading-works'), { recursive: true });
writeFileSync(path.join(docroot, 'keelwise/index.html'), 'KEELWISE HOME IN SUBFOLDER');
writeFileSync(path.join(docroot, 'keelwise/how-keelwise-trading-works/index.html'), 'KEELWISE HOW ROSIE WORKS');

spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost',
  '-keyout', path.join(tmp, 'k.pem'), '-out', path.join(tmp, 'c.pem')], { stdio: 'ignore' });

const mods = ['mpm_event', 'authz_core', 'authz_host', 'dir', 'mime', 'rewrite', 'alias', 'headers', 'env', 'setenvif', 'filter', 'ssl']
  .map((m) => `LoadModule ${m}_module ${modDir}/mod_${m}.so`).join('\n');
writeFileSync(path.join(tmp, 'httpd.conf'), `
ServerRoot "${tmp}"
PidFile "${tmp}/pid"
Listen 127.0.0.1:${PORT}
ServerName localhost
${mods}
ErrorLog "${tmp}/error.log"
LogLevel warn
DocumentRoot "${docroot}"
TypesConfig /etc/mime.types
<VirtualHost 127.0.0.1:${PORT}>
  SSLEngine on
  SSLCertificateFile "${tmp}/c.pem"
  SSLCertificateKeyFile "${tmp}/k.pem"
  DocumentRoot "${docroot}"
</VirtualHost>
<Directory "${docroot}">
  AllowOverride All
  Require all granted
</Directory>
`);

const server = spawn(apache, ['-f', path.join(tmp, 'httpd.conf'), '-X'], {
  stdio: ['ignore', 'ignore', process.env.DEBUG_APACHE ? 'inherit' : 'ignore'],
});
const stop = () => { server.kill(); rmSync(tmp, { recursive: true, force: true }); };
process.on('exit', stop);
await new Promise((r) => setTimeout(r, 1500));

function get(host, p, extra = []) {
  // Send Host without a port, like a real browser on 443. Otherwise the host guard
  // (`!limesignalworks\.com$`) would see "www.limesignalworks.com:8443" and skip the redirects.
  const hasHost = extra.some((a, i) => a === '-H' && String(extra[i + 1] || '').toLowerCase().startsWith('host:'));
  const headers = hasHost ? extra : ['-H', `Host: ${host}`, ...extra];
  const res = spawnSync('curl', ['-sk', '-o', '-', '-D', '-', '-m', '10', '--resolve', `${host}:${PORT}:127.0.0.1`,
    ...headers, `https://${host}:${PORT}${p}`], { encoding: 'utf8' });
  const [head, ...rest] = res.stdout.split(/\r?\n\r?\n/);
  const status = Number((head.match(/^HTTP\/[\d.]+ (\d+)/m) || [])[1]);
  const loc = (head.match(/^location:\s*(.+)$/im) || [])[1]?.trim();
  // Same-host redirects carry this test server's port; drop it for comparison.
  const locNoPort = loc?.replace(`:${PORT}/`, '/');
  return { status, loc, locNoPort, body: rest.join('\n\n') };
}

const WWW = 'www.limesignalworks.com';
// [path, expected status, expected Location, or a body marker]
const cases = [
  ['/', 200, { body: 'Visit Keelwise Trading' }],
  // #242: an explicit /index.html address 301s to the folder address. Apache writes the Location
  // with this test server's port, so compare without it.
  ['/index.html', 301, { locNoPort: `https://${WWW}/` }],
  ['/how-keelwise-trading-works/', 301, { loc: `${KW}/how-keelwise-trading-works/` }],
  ['/how-keelwise-trading-works', 301, { loc: `${KW}/how-keelwise-trading-works/` }],
  ['/how-keelwise-trading-works/index.html', 301, { locNoPort: `https://${WWW}/how-keelwise-trading-works/` }],
  ['/indicators/', 301, { loc: `${KW}/indicators/` }],
  ['/indicators/thanks/', 301, { loc: `${KW}/indicators/thanks/` }],
  ['/try-keelwise-trading/', 301, { loc: `${KW}/try-keelwise-trading/` }],
  ['/buy-rosie/', 301, { loc: `${KW}/#evaluation` }],
  ['/buy-keelwise-trading/thank-you/', 301, { loc: `${KW}/buy-keelwise-trading/thank-you/` }],
  ['/help/', 301, { loc: `${KW}/help/` }],
  ['/what-youll-need/', 301, { loc: `${KW}/what-youll-need/` }],
  ['/meet-the-kw-alerts/', 301, { loc: `${KW}/meet-the-kw-alerts/` }],
  ['/harbor-crew/', 301, { loc: `${KW}/harbor-crew/` }],
  ['/guides/opening-your-account/', 301, { loc: `${KW}/guides/opening-your-account/` }],
  ['/harbor-now/', 301, { loc: `${KW}/harbor-now/` }],
  ['/harbor-now/2026-12-03/', 301, { loc: `${KW}/harbor-now/2026-12-03/` }],
  ['/harbor-now/graphics/week-strip.png', 301, { loc: `${KW}/harbor-now/graphics/week-strip.png` }],
  ['/harbor-now/today-in-the-harbor/2026-12-03-rollup.md', 301, { loc: `${KW}/harbor-now/` }],
  ['/harbor-now/_blog/x/', 301, { loc: `${KW}/blog/` }],
  ['/blog/', 301, { loc: `${KW}/blog/` }],
  ['/blog/why-our-lighthouse-turns/', 301, { loc: `${KW}/blog/why-our-lighthouse-turns/` }],
  ['/blog/rosie-risk-modes/', 301, { loc: `${KW}/blog/` }],
  ['/keelwise-trading-demo/', 301, { loc: `${KW}/keelwise-trading-demo/` }],
  ['/keelwise-trading-demo-schwab/', 301, { loc: `${KW}/keelwise-trading-demo-schwab/` }],
  // Noal, 2026-12-03: the LIME legal pages stay on LIME (200 here, not sent to Keelwise).
  ['/privacy/', 200, { body: 'Privacy Policy' }],
  ['/terms/', 200, { body: 'Terms of Use' }],
  ['/privacy', 301, { locNoPort: `https://${WWW}/privacy/` }],
  ['/terms', 301, { locNoPort: `https://${WWW}/terms/` }],
  ['/privacy/index.html', 301, { locNoPort: `https://${WWW}/privacy/` }],
  ['/terms/index.html', 301, { locNoPort: `https://${WWW}/terms/` }],
  ['/privacy/?utm_source=x', 200, { body: 'Privacy Policy' }],
  ['/privacy-policy', 301, { locNoPort: `https://${WWW}/privacy/` }],
  ['/terms-of-use', 301, { locNoPort: `https://${WWW}/terms/` }],
  ['/privacy-policy?utm_source=x', 301, { locNoPort: `https://${WWW}/privacy/?utm_source=x` }],
  ['/about-lime', 301, { loc: `${KW}/` }],
  ['/get-rosie', 301, { loc: `${KW}/#evaluation` }],
  ['/keelwise', 301, { loc: `${KW}/` }],
  ['/keelwise/', 301, { loc: `${KW}/` }],
  ['/keelwise/how-keelwise-trading-works/', 301, { loc: `${KW}/how-keelwise-trading-works/` }],
  ['/keelwise/harbor-now/', 301, { loc: `${KW}/harbor-now/` }],
  ['/m/anything/else', 301, { loc: `${KW}/` }],
  ['/data/harbor/x.json', 302, { loc: `${KW}/harbor-now/` }],
  ['/help/?utm_source=x', 301, { loc: `${KW}/help/?utm_source=x` }],
  // Kept, never redirected:
  ['/download/Rosie-Update.exe', 200, { body: 'MZ-pretend-exe' }],
  ['/download/Rosie-Update.exe.sha256', 200, { body: 'abc  Rosie-Update.exe' }],
  ['/download/Rosie-Update.exe?x=1', 200, { body: 'MZ-pretend-exe' }],
  ['/download/nothing.exe', 404, {}],
  ['/harbor-now/_download/Rosie-Update.exe', 200, { body: 'MZ-pretend-exe' }],
  ['/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d-d2d9f10-protected.zip', 200, { body: 'PK-pretend-zip' }],
  ['/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d-d2d9f10-protected.zip?x=1', 200, { body: 'PK-pretend-zip' }],
  ['/google51a6ef7a736f12ff.html', 200, { body: 'google-site-verification' }],
  ['/robots.txt', 200, { body: 'Disallow: /download/' }],
  ['/sitemap.xml', 200, { body: `https://${WWW}/</loc>` }],
  ['/.well-known/acme-challenge/token', 200, { body: 'token-ok' }],
  ['/assets/css/site.css', 200, {}],
  ['/assets/img/lighthouse-poster.png', 200, {}],
  // What the legal pages load (CSS, fonts, scripts, images) and where their contact form posts.
  ['/assets/css/base.css', 200, {}],
  ['/assets/css/fonts.css', 200, {}],
  ['/assets/css/hover-panel.css', 200, {}],
  ['/assets/fonts/inter-latin.woff2', 200, {}],
  ['/assets/fonts/archivo-latin.woff2', 200, {}],
  ['/assets/js/app.js', 200, {}],
  ['/assets/js/contact-form.js', 200, {}],
  ['/assets/js/hover-panel.js', 200, {}],
  ['/assets/img/lighthouse-loop.mp4', 200, {}],
  ['/assets/img/rosie-portrait.png?v=20261209b', 200, {}],
  ['/contact-api/index.php', 'not-redirect', {}],
  ['/contact-api/index.php', 'not-redirect', {}],
  ['/comments-api/index.php', 'not-redirect', {}],
  ['/contact-api/', 'not-redirect', {}],
  ['/no-such-page/', 404, { body: 'Visit Keelwise Trading' }],
  ['/data/principles.json', 403, {}],
  ['/src/seo.mjs', 403, {}],
];

let bad = 0;
for (const [p, want, expect] of cases) {
  const r = get(WWW, p);
  let ok = want === 'not-redirect' ? r.status !== 301 && r.status !== 302 && !(r.loc || '').includes('keelwise') : r.status === want;
  if (expect.loc && r.loc !== expect.loc) ok = false;
  if (expect.locNoPort && r.locNoPort !== expect.locNoPort) ok = false;
  if (expect.body && !r.body.includes(expect.body)) ok = false;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(r.status).padEnd(3)} ${p}${r.loc ? `  ->  ${r.loc}` : ''}`);
}
const apex = get('limesignalworks.com', '/help/');
const apexOk = apex.status === 308 && apex.loc === `https://${WWW}/help/`;
if (!apexOk) bad++;
console.log(`${apexOk ? 'ok  ' : 'FAIL'} ${apex.status} apex /help/  ->  ${apex.loc}`);

const biz = get('business.limesignalworks.com', '/help/');
const bizOk = biz.status === 301 && biz.loc === `${KW}/help/`;
if (!bizOk) bad++;
console.log(`${bizOk ? 'ok  ' : 'FAIL'} ${biz.status} business.limesignalworks.com /help/  ->  ${biz.loc}`);

// Same docroot, Keelwise hosts: the guard must not redirect (no loops). Leftover pages are served.
const kwHosts = ['www.keelwisetrading.com', 'keelwisetrading.com'];
const kwCases = [
  ['/how-keelwise-trading-works/', 200, 'OLD LIME PAGE'],
  ['/harbor-now/2026-12-03/', 200, 'OLD HARBOR EDITION'],
  ['/help/', 404, null],
  ['/buy-rosie/', 404, null],
  ['/get-rosie', 404, null],
  ['/about-lime', 404, null],
  ['/blog/', 404, null],
  ['/keelwise/', 200, 'KEELWISE HOME IN SUBFOLDER'],
  ['/keelwise/how-keelwise-trading-works/', 200, 'KEELWISE HOW ROSIE WORKS'],
  ['/download/Rosie-Update.exe', 200, 'MZ-pretend-exe'],
  ['/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d-d2d9f10-protected.zip', 200, 'PK-pretend-zip'],
];
let kwCount = 0;
for (const host of kwHosts) {
  for (const [path_, want, body] of kwCases) {
    const r = get(host, path_);
    const redirected = r.status === 301 || r.status === 302 || /keelwisetrading\.com/i.test(r.loc || '');
    let ok = r.status === want && !redirected;
    if (body && !r.body.includes(body)) ok = false;
    if (!ok) bad++;
    kwCount++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(r.status).padEnd(3)} ${host} ${path_}${r.loc ? `  ->  ${r.loc}` : ''}`);
  }
}
let swept = 0;
if (limeFull && keelwiseDir) {
  // privacy/ and terms/ stay on LIME (Noal, 2026-12-03), so the sweep skips them.
  const KEEP = /^(assets\/|comments-api\/|contact-api\/|privacy\/|terms\/|google51a6ef7a736f12ff\.html$|robots\.txt$|sitemap\.xml$|404\.html$|index\.html$|\.htaccess$)/;
  const walk = (d, base = '') => readdirSync(d).flatMap((n) => {
    const rel = base ? `${base}/${n}` : n;
    return statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n), rel) : [rel];
  });
  for (const rel of walk(limeFull).filter((f) => !KEEP.test(f))) {
    // A page folder is requested by its folder address, any other file by its own name.
    const urlPath = '/' + (rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel);
    const r = get(WWW, urlPath.split('/').map(encodeURIComponent).join('/'));
    const target = r.loc && r.loc.startsWith(`${KW}/`) ? r.loc.slice(KW.length).split('#')[0].split('?')[0] : null;
    let exists = false;
    if (target !== null) {
      const f = path.join(keelwiseDir, target);
      exists = existsSync(f) && (statSync(f).isFile() || existsSync(path.join(f, 'index.html')));
    }
    swept++;
    if (r.status !== 301 || !exists) {
      bad++;
      console.log(`FAIL sweep ${r.status} ${urlPath}  ->  ${r.loc} (target exists in Keelwise build: ${exists})`);
    }
  }
  console.log(`sweep: ${swept} old LIME files checked against ${keelwiseDir}`);
}
console.log(`${cases.length + 2 + kwCount} checks, ${bad} failed`);
stop();
process.exit(bad ? 1 : 0);
