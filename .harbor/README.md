# Encrypted Pages bundles

The repository is public, so live site files and Functions source are stored only in encrypted bundles.

- `.harbor/special-files.tgz.enc` holds `_worker.js`, `_headers`, `_redirects`, and `_routes.json` for both sites.
- `.harbor/site-files-lime.tgz.enc` holds the LIME Signalworks site files except `harbor-now/` and those special files.
- `.harbor/site-files-kw.tgz.enc` holds the Keelwise Trading site files except `harbor-now/` and those special files.

Pack all three from the two live site roots:

```bash
export PAGES_SPECIAL_FILES_KEY='your-permanent-key'
bash scripts/pack-special-files.sh /path/to/lime-site /path/to/keelwise-site
git add .harbor/special-files.tgz.enc .harbor/site-files-lime.tgz.enc .harbor/site-files-kw.tgz.enc
```

Each site root is the full deployed folder for that site, including `_worker.js`, `_headers`, `_redirects`, `_routes.json`, and the files that currently fail over HTTP.

GitHub Actions decrypts the bundles with the repository secret `PAGES_SPECIAL_FILES_KEY`.
