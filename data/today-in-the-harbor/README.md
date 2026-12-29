# Today in the harbor — finished editions

Gump drops one finished markdown file per slot here. The Harbor Now build
reads only these files — not drafts, not `market-numbers/`, and not anything
else under `/workspace/marketing/harbor-now/`.

## File names

- `YYYY-MM-DD-overnight.md` — Overnight in the harbor (8:30 AM ET)
- `YYYY-MM-DD-midday.md` — Midday in the harbor (12:30 PM ET)
- `YYYY-MM-DD-rollup.md` — Today in the harbor (4:30 PM ET)

Example: `2026-12-02-rollup.md`.

## Public copy

Plain words a grandparent can follow. No dollar amounts, no trades, no fund
symbols. Say "practice mode", never "paper". tastytrade is always lowercase.
Never name the old broker, or the former host and cache services.

Do not add a risk warning, a disclaimer, or a "History, not advice" line. The Harbor Now page already states that once, at the top, and it covers every edition.

Each note ends with one Surface Noise line and nothing else in that section:

```
**Surface Noise:** getting started
**Surface Noise:** ending
**Surface Noise:** quiet
```

The only allowed states are `getting started`, `ending`, and `quiet`. Do not add mood labels, public or pros scores, percentages, or emotional words. The Harbor Now build rewrites any leftover crowd or public/pros line to this Surface Noise line.

## How a file goes live

1. Save the finished edition in this folder under the name above.
2. Run `npm run build` and commit this file plus the rebuilt `harbor-now/`
   folder (the build also copies the markdown to
   `harbor-now/today-in-the-harbor/`).
3. A push to `main` publishes Harbor Now to Cloudflare Pages, including the
   panel and these files. Empty slots stay hidden until their file is present.
