/**
 * Harbor Now feature: "Where money goes when the market falls."
 *
 * Public copy is Gump's finished feature, word for word, with "LIME Signalworks"
 * (never the title-case Lime spelling). Chart placement notes are dropped. Inverse and
 * volatility funds do not appear: the lead bar chart was regenerated from
 * Chocolate's study without those bars.
 */
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { access } from 'node:fs/promises';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GRAPHICS_DIR = '/harbor-now/graphics';

const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export const HARBOR_MOTTO = 'The sea and sky always tell the truth. They never lie.';

export const FEATURE_TITLE = 'Where money goes when the market falls';

export const FEATURE_CHARTS = {
  rose: {
    file: 'down-day-what-rose',
    anchor: 'down-day-what-rose',
    width: 2200,
    height: 1400,
    alt:
      'When the stock market fell 1% or more: a bar chart of how often each one finished higher the same day, since 2010. Long-term Treasury bonds and the US dollar are near 7 out of 10; gold is about 5 out of 10; utilities, staples and health care are 1 or 2 out of 10. History, for learning and education.',
    caption: 'How often each one finished higher the same day, since 2010. History, for learning and education.',
  },
  yearly: {
    file: 'down-day-pattern-by-year',
    anchor: 'down-day-pattern-by-year',
    width: 2200,
    height: 1300,
    alt:
      'Has the pattern held each year?: a line chart, from 2010 to 2026, of how often gold, silver, long-term Treasury bonds, the US dollar, utilities and bitcoin finished higher on days the stock market fell 1% or more. History, for learning and education.',
    caption:
      'Share of days each one finished higher when the stock market fell 1% or more. History, for learning and education.',
  },
};

function renderChart(g) {
  const png = `${GRAPHICS_DIR}/${g.file}.png`;
  const webp = `${GRAPHICS_DIR}/${g.file}.webp`;
  return `
            <figure class="hn-figure" id="${esc(g.anchor)}" data-harbor-feature-chart="${esc(g.file)}">
              <picture>
                <source type="image/webp" srcset="${esc(webp)}" />
                <img src="${esc(png)}" width="${g.width}" height="${g.height}" alt="${esc(g.alt)}" loading="lazy" decoding="async" />
              </picture>
              <figcaption>${esc(g.caption)}</figcaption>
            </figure>`;
}

/** The public feature, word for word, with charts in the marked spots. */
export function renderHarborFeature() {
  const rose = renderChart(FEATURE_CHARTS.rose);
  const yearly = renderChart(FEATURE_CHARTS.yearly);
  return `
          <section class="panel hn-panel hn-feature hover-panel" id="where-money-goes" data-harbor-feature>
            <div class="hover-panel__heading">
              <div class="panel__head">
                <p class="label">Harbor Now feature</p>
              </div>
              <h2 class="hn-title">${esc(FEATURE_TITLE)}</h2>
            </div>
            <div class="hover-panel__body">
            <p>When the stock market has a hard day, a natural question follows: where did the money go? At LIME Signalworks we looked at every day since 2010 when the S&amp;P 500 fell 1% or more — 473 days in all — and counted what finished higher that same day.</p>
            ${rose}
            <h3 class="hn-h hn-feature__h">What usually rose</h3>
            <p>Long-term Treasury bonds finished higher about 7 days out of 10 (334 of 473). That pattern held up year after year, in 14 of 16 years. The US dollar also rose about 7 days out of 10, and the Japanese yen about 6 out of 10.</p>
            ${yearly}
            <h3 class="hn-h hn-feature__h">What didn't help</h3>
            <p>Gold was a coin flip: about 5 days out of 10. Silver rose only about 4 days out of 10. It mostly moves with stocks, not against them. Bitcoin was about 4 out of 10, and ether about 3. Crypto usually fell along with the market, too.</p>
            <h3 class="hn-h hn-feature__h">A surprise</h3>
            <p>The groups many people think of as steady — utilities, staples, and health care — rose only 1 or 2 days out of 10. On a down day they usually fell right along with the rest of the market. They are not same-day hideouts.</p>
            <p>And when the market jumped 1% or more, silver fell only about 4 days out of 10, about the same as on any ordinary day.</p>
            <p>That's the picture from history. Come check the daily Harbor editions — overnight, midday, and the close — and see how today compares. History, for learning and education.</p>
            </div>
          </section>`;
}

export function featurePublicText() {
  return [
    FEATURE_TITLE,
    'When the stock market has a hard day, a natural question follows: where did the money go? At LIME Signalworks we looked at every day since 2010 when the S&P 500 fell 1% or more — 473 days in all — and counted what finished higher that same day.',
    'What usually rose',
    'Long-term Treasury bonds finished higher about 7 days out of 10 (334 of 473). That pattern held up year after year, in 14 of 16 years. The US dollar also rose about 7 days out of 10, and the Japanese yen about 6 out of 10.',
    "What didn't help",
    'Gold was a coin flip: about 5 days out of 10. Silver rose only about 4 days out of 10. It mostly moves with stocks, not against them. Bitcoin was about 4 out of 10, and ether about 3. Crypto usually fell along with the market, too.',
    'A surprise',
    'The groups many people think of as steady — utilities, staples, and health care — rose only 1 or 2 days out of 10. On a down day they usually fell right along with the rest of the market. They are not same-day hideouts.',
    'And when the market jumped 1% or more, silver fell only about 4 days out of 10, about the same as on any ordinary day.',
    "That's the picture from history. Come check the daily Harbor editions — overnight, midday, and the close — and see how today compares. History, for learning and education.",
  ].join('\n');
}

export async function copyHarborFeatureCharts(outDir) {
  const srcImg = path.join(REPO_ROOT, 'assets', 'img', 'harbor');
  const destImg = path.join(outDir, 'graphics');
  await mkdir(destImg, { recursive: true });
  for (const g of Object.values(FEATURE_CHARTS)) {
    await cp(path.join(srcImg, `${g.file}.png`), path.join(destImg, `${g.file}.png`));
    try {
      await access(path.join(srcImg, `${g.file}.webp`));
      await cp(path.join(srcImg, `${g.file}.webp`), path.join(destImg, `${g.file}.webp`));
    } catch {
      // webp is optional
    }
  }
}
