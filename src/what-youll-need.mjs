/**
 * Public page at /what-youll-need/.
 * The approved "What you'll need" video and the five setup items, in the
 * same order and wording as the on-screen text. Self-hosted like the
 * site's other mp4 (assets/), with a poster and a controls player.
 * No scores, no "paper", no Chrome Remote Desktop, and tastytrade stays lowercase.
 */

export const PAGE_FILE = 'what-youll-need/index.html';
export const PAGE_PATH = '/what-youll-need/';
export const PAGE_H1 = 'What you’ll need';
export const PAGE_TITLE = 'What you’ll need — LIME Signalworks';
export const PAGE_DESCRIPTION =
  "Getting ready takes three things: Grok Bot, your own Schwab or tastytrade account, and Remote Help. A TradingView account is optional but nice to have.";
export const VIDEO_SRC = '/assets/video/what-youll-need.mp4';
export const VIDEO_POSTER = '/assets/img/video/what-youll-need-poster.png';
export const VIDEO_DURATION = '1:11';
export const HARBOR_CREW_EMAIL = 'harbor@limesignalworks.com';

export function renderWhatYoullNeed() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-what-youll-need>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">LIME Signalworks</p>
            <h1 id="page-title">${PAGE_H1}</h1>
            <p>A TradingView account is optional. It's good to have one, and we suggest learning to use it, but the Keelwise Trading server is all you need.</p>
            <p>Getting the Keelwise Trading server ready takes three things.</p>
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
              <p>Your browser does not play this video. <a href="${VIDEO_SRC}" target="_blank" rel="noopener noreferrer">Download What you’ll need</a> (1:11).</p>
            </video>
          </figure>

          <div class="section__head" id="the-five-things">
            <h2>The three things</h2>
            <ol class="need-list">
              <li>Grok Bot</li>
              <li>
                Your Schwab account, or a new tastytrade account
                <p class="need-list__note">Both tastytrade and OANDA offer practice accounts.</p>
                <ul class="need-list__note" data-broker-markets>
                  <li>Schwab: stocks, ETFs, options and crypto</li>
                  <li>tastytrade: stocks, ETFs, options, futures and crypto</li>
                  <li>OANDA: forex and crypto</li>
                </ul>
                <p class="need-list__note" data-crypto-owned><strong>Crypto you already own.</strong> Here's what each broker lets you do with coins from your own wallet:</p>
                <ul class="need-list__note" data-crypto-owned-list>
                  <li>Schwab: move in Bitcoin and Ethereum (still in beta), sell for dollars, then move the cash to your Schwab brokerage account to trade.</li>
                  <li>tastytrade: deposit coins from your own wallet. Stablecoins like USDC become cash you can trade with right away.</li>
                  <li>OANDA: coins can't move in or out, but you can buy and sell 9 coins with dollars inside the account.</li>
                </ul>
                <p class="need-list__note" data-crypto-owned-close>At all three, crypto is held or sold for dollars, not used as collateral or margin. Your crypto becomes trading money once you sell it.</p>
              </li>
              <li>Remote Help (free, from Google)</li>
            </ol>
            <p>Leave your PC on.</p>
            <p class="panel__note" data-install-service-mention>Prefer we set it up for you? <a href="/products/#installation">Custom professional installation is available for a small fee.</a></p>
            <p>Questions? Email <a href="mailto:${HARBOR_CREW_EMAIL}">${HARBOR_CREW_EMAIL}</a>.</p>
            <p class="offer-risk" data-risk-note>Trading has risk. This is for learning and education.</p>
          </div>
        </div>
      </section>
`;
}
