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
export const PAGE_TITLE = 'Meet the KW alerts — LIME Signalworks';
export const PAGE_DESCRIPTION =
  'The chart should feel alive. These invite-only TradingView tools mark the moment on your chart, so you can see the water clearly.';
export const VIDEO_SRC = '/assets/video/meet-the-kw-alerts.mp4';
export const VIDEO_POSTER = '/assets/img/video/meet-the-kw-alerts-poster.png';
export const VIDEO_DURATION = '1:33';
export const HARBOR_CREW_EMAIL = 'harborcrew@limesignalworks.com';

export function renderMeetTheKwAlerts() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-meet-the-kw-alerts>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after" data-kw-alerts-eyebrow>LIME Signalworks</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>The chart should feel alive. These invite-only TradingView tools mark the moment on your chart, so you can see the water clearly.</p>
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
              <p>Your browser does not play this video. <a href="${VIDEO_SRC}" target="_blank" rel="noopener noreferrer">Download Meet the KW alerts</a> (1:33).</p>
            </video>
          </figure>

          <div class="section__head alerts-copy" id="the-tools">
            <h2>The tools</h2>

            <h3>KW Exhaustion™ + KW Rubber Band™</h3>
            <p>KW Rubber Band™ is a daily reading, and its marks appear on price. When the wider market is softer, it looks for a stretch, a trigger, a stop area, and a target.</p>
            <p>In the same script, you’ll also see when price has moved a long way from its average, and when that stretch is confirmed or later reclaimed. Those marks sit on the chart with KW Rubber Band™.</p>
            <p>The same script also shows an exhaustion reading as lines in its own panel below the chart, when a move may be getting tired.</p>

            <h3>KW Color Weather™</h3>
            <p>KW Color Weather™ reads the market’s conditions, so you can see the backdrop before you decide. It sits in its own panel below the chart and shows a short table of the current weather reading.</p>

            <h3>KW Sniper™</h3>
            <p>KW Sniper™ checks the daily trend and the major indexes first, then marks 5-minute entries, a stop area, and a first target, by written rules.</p>

            <h3>KW Notify™</h3>
            <p>KW Notify™ is the alert companion to the exhaustion reading. It packages that same reading as BUY, EXIT, and TRIM alert conditions you can attach in TradingView.</p>
            <p>Set the KW Notify™ alerts in TradingView, step away from the screen, and come back when a BUY, EXIT or TRIM alert fires.</p>

            <h3>KW ScalpAlert+™</h3>
            <p>KW ScalpAlert+™ is an overlay table for your chart. It lists up to ten symbols and a short-term bias for each one.</p>

            <h3>KW Swing+™</h3>
            <p>KW Swing+™ is an overlay for your chart. It marks candidate swing setups and shows a small status table of the conditions behind them.</p>
          </div>

          <div class="section__head alerts-copy" id="two-packs">
            <h2>Two packs</h2>
            <p>Harbor Light is the starter set: KW Color Weather™, KW Sniper™, and KW Exhaustion™ + KW Rubber Band™.</p>
            <p>Harbor Heavy is all six scripts: everything in Harbor Light, plus KW Notify™, KW ScalpAlert+™, and KW Swing+™.</p>
            <p>Both packs include Harbor Now, a daily read on the market. You never see the script source. Access is added to your TradingView username after you pay.</p>
            <p>Choose monthly or yearly on the <a href="/indicators/">indicators page</a>.</p>
          </div>

          <div class="section__head alerts-copy" id="how-access-works">
            <h2>How access works</h2>
            <ol>
              <li>Choose Harbor Light or Harbor Heavy, monthly or yearly.</li>
              <li>Send us a note and include the TradingView username that should receive access. We'll set you up.</li>
              <li>We add that username to the invite-only scripts, usually the same day, and send a welcome email so you are not left wondering.</li>
              <li>In TradingView, open a chart, choose Indicators, and find the tools under Invite-only Scripts.</li>
            </ol>
            <p>You will need a TradingView account. The tools work best on TradingView Essential or higher.</p>
          </div>

          <div class="section__head alerts-copy" id="when-you-are-ready-for-rosie">
            <h2>When you are ready for Rosie</h2>
            <p>The KW indicators alert you on TradingView. Rosie, your own trading server, follows her rules and guardrails on your computer. <a href="/try-rosie/">See Rosie</a> and let her take the helm.</p>
          </div>

          <div class="section__head alerts-copy" id="close">
            <p>If you have a question, write us at <a href="mailto:${HARBOR_CREW_EMAIL}">${HARBOR_CREW_EMAIL}</a>, and we will answer it plainly.</p>
            <p>You’re in the right place. keelwisetrading.com and limesignalworks.com carry the same pages.</p>
            <p class="offer-risk" data-risk-note>Trading has risk. This is education, not advice.</p>
          </div>
        </div>
      </section>
`;
}
