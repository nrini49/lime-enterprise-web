/**
 * Public page at /meet-the-kw-alerts/.
 * Approved "Meet the KW alerts" video and page-copy.md, word for word.
 * Self-hosted like /what-youll-need/: assets/, poster, controls, no autoplay.
 * Six scripts only. Stretch is described in plain words, not as a product name.
 * No scores, dollar figures, tickers, or "paper". Do not say Rosie trades on these alerts.
 */

export const PAGE_FILE = 'meet-the-kw-alerts/index.html';
export const PAGE_PATH = '/meet-the-kw-alerts/';
export const PAGE_H1 = 'Meet the KW alerts';
export const PAGE_TITLE = 'Meet the KW alerts | LIME Signalworks';
export const PAGE_DESCRIPTION =
  'The charts are always fresh and alive. These invite-only TradingView tools mark conditions on your chart, so you can see the water clearly.';
export const VIDEO_SRC = '/assets/video/meet-the-kw-alerts.mp4';
export const VIDEO_POSTER = '/assets/img/video/meet-the-kw-alerts-poster.png';
export const VIDEO_DURATION = '1:32';
export const HARBOR_CREW_EMAIL = 'harbor@keelwisetrading.com';

export function renderMeetTheKwAlerts() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-meet-the-kw-alerts>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after" data-kw-alerts-eyebrow>LIME Signalworks</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>The charts are always fresh and alive. These invite-only TradingView tools mark conditions on your chart, so you can see the water clearly.</p>
          </div>

          <figure class="page-video">
            <video
              class="page-video__player"
              src="${VIDEO_SRC}"
              poster="${VIDEO_POSTER}"
              width="1920"
              height="1080"
              controls
              playsinline
              preload="metadata"
            >
              <p><a href="${VIDEO_SRC}" target="_blank" rel="noopener noreferrer">Download Meet the KW alerts</a> (1:32).</p>
            </video>
          </figure>

          <div class="section__head alerts-copy" id="the-tools">
            <h2>The tools</h2>

            <h3>KW Exhaustion™ + KW Rubber Band™</h3>
            <ul>
              <li>KW Rubber Band™ is a daily reading, marked on price. When the wider market is softer, it marks a stretch (price far from its average) and the places where its written rules see a turn starting, with a stop area and a target level marked by its rules. You decide what to do with each mark. It shows when the stretch is confirmed or reclaimed.</li>
              <li>KW Exhaustion™ draws lines in a panel below the chart when a move may be tiring.</li>
            </ul>

            <h3>KW Color Weather™</h3>
            <p>Reads market conditions in a short table below the chart.</p>

            <h3>KW Sniper™</h3>
            <p>Checks the daily trend and the major indexes first, then marks the spots on the 5-minute chart where its rules line up, with a stop area and a target level marked by its rules. Lesson example: these marks show where the written rules lined up, so you can study what the rules look for.</p>

            <h3>KW Notify™</h3>
            <p>The alert companion to the exhaustion reading: alert conditions named BUY, EXIT and TRIM, which mark study points on your chart. Each alert is a lesson prompt to look and learn.</p>

            <h3>KW ScalpAlert+™</h3>
            <p>An overlay table of up to ten symbols at a glance, with a short-term reading for each (rising, falling or neutral), like a watch list you can scan.</p>

            <h3>KW Swing+™</h3>
            <p>An overlay that marks places where several swing conditions meet, with a small status table showing which conditions are on.</p>
          </div>

          <div class="section__head alerts-copy" id="two-packs">
            <h2>Two packs</h2>
            <ul>
              <li><strong>LIME Harbor Master (three scripts):</strong> KW Color Weather™, KW Sniper™, and KW Exhaustion™ + KW Rubber Band™.</li>
              <li><strong>LIME Harbor Master (six scripts)</strong> is all six scripts: LIME Harbor Master (three scripts) plus KW Notify™, KW ScalpAlert+™, and KW Swing+™.</li>
              <li>Both packs include Harbor Now.</li>
              <li>Choose monthly or yearly on the <a href="/indicators/">indicators page</a>.</li>
            </ul>
          </div>

          <div class="section__head alerts-copy" id="how-access-works">
            <h2>How access works</h2>
            <ol>
              <li>Check out on Stripe. It asks for your TradingView username.</li>
              <li>We add it to the invite-only scripts, usually the same day, and send a welcome email.</li>
              <li>In TradingView, open a chart, choose Indicators, and find the tools under Invite-only Scripts.</li>
            </ol>
            <p>The indicators run inside TradingView, so you need a TradingView account to use them. To run all six of our indicators on one chart, use TradingView Plus or higher. Essential shows up to 5, and a free account shows up to 2, without alerts.</p>
          </div>

          <div class="section__head alerts-copy" id="close">
            <p><a href="/try-keelwise-trading/">See the Keelwise Trading server</a>, which follows written rules while you stay at the helm.</p>
            <p>Write ${HARBOR_CREW_EMAIL}.</p>
            <p class="btn-row"><a class="btn btn--ghost" href="#contact">Write to us</a></p>
            <p class="offer-risk" data-risk-note>Trading has risk. This is for learning and education.</p>
          </div>
        </div>
      </section>
`;
}
