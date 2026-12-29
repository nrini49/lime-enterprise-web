# Pages Functions bundle

`.harbor/special-files.tgz.enc` holds `_worker.js`, `_headers`, `_redirects`, and `_routes.json` for `lime-signalworks` and `keelwise-trading`. The repository is public, so those files are stored only in this encrypted bundle.

Pack it from the two live site roots:

```bash
export PAGES_SPECIAL_FILES_KEY='your-permanent-key'
bash scripts/pack-special-files.sh /path/to/lime-site /path/to/keelwise-site
git add .harbor/special-files.tgz.enc
```

GitHub Actions decrypts the bundle with the repository secret `PAGES_SPECIAL_FILES_KEY`.
