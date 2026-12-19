# Market & Watchlist Brief — daily collapsible panel

Noal, 2026-12-19 6:34 AM ET: the daily market and watchlist write-up "should show up in
our harbor. It needs to go in a panel that's collapsible ... And that information will
change day to day."

## File names

- `YYYY-MM-DD-morning.md` — written after the ~8 AM ET digest
- `YYYY-MM-DD-afternoon.md` — written after the ~3 PM ET digest

## File shape

    ## Market & Watchlist Brief: Friday, December 18 (afternoon)
    Teaser: One short sentence, shown under the title while the panel is collapsed.

    **Section label:** One short paragraph.

The `Teaser:` line is optional; without it the first sentence of the brief is used.

## Public copy rules (the build refuses a file that breaks them)

- Keelwise Trading's own voice: never name an outside source or author.
- Company names, not stock symbols (write "Micron", not "MU"), the same way
  Today in the harbor does. No fund symbols, no dollar amounts.
- Say "practice mode", never "paper". tastytrade is always lowercase.
- Uplifting wording; never "late", "not ready", "missing" or "failed".
- Describe, never advise. Plain words a grandparent can follow.

## How a file goes live

1. Save the finished brief here under the name above.
2. Run `npm run build`. The newest brief (afternoon over morning on the same day)
   fills the panel on `harbor-now/index.html`; each day's brief also appears on
   `harbor-now/<date>/`. The files are copied to `harbor-now/market-watchlist-brief/`.
3. Commit the brief plus the rebuilt `harbor-now/` folder. A push to `main` that
   touches `harbor-now/` uploads it over FTPS (workflow "Harbor Now to www").

With no files in this folder, the panel is left out of the page.
