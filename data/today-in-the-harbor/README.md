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

## How a file goes live

1. Save the finished edition in this folder under the name above.
2. Run `npm run build` and commit this file plus the rebuilt `harbor-now/`
   folder (the build also copies the markdown to
   `harbor-now/today-in-the-harbor/`).
3. A push to `main` uploads `harbor-now/` over FTPS, including the panel and
   these files. Empty slots stay hidden until their file is present.
