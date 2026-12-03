import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public download page at /try-rosie/.
 * Rosie starts in practice mode. Setup needs the visitor's own Schwab or
 * tastytrade connection; we help you set it up. No "free month",
 * "free trial", "paper", "beta", or "coming soon".
 */
export function renderTryRosie() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-try-rosie>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie</p>
            <h1 id="page-title">Try Rosie on your computer</h1>
            <p>Meet Rosie on your Windows PC. Same Rosie, same rules, same dashboard. She starts in practice mode, and real-money orders begin when you turn them on.</p>
            <p>Getting Rosie ready takes five things. <a href="/what-youll-need/">What you’ll need</a> has the short video and the list.</p>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">Download</p>
            <h2>Get the installer</h2>
            <p>The installer is one file, about 48 MB. You will set up Schwab or tastytrade during setup.</p>
            ${renderInstallerButton()}
            ${renderSetupHelp()}
          </div>

          <div class="section__head">
            <p class="label rule-after">Next</p>
            <h2>Install steps and going live</h2>
            <p>The <a href="/help/">Help</a> page has the install steps, how to send your PC code, and what happens when you are ready for a license.</p>
            <p>When you are ready to buy, your first month is $1, then $183.33 a month from day 30 (18 payments total, $3,300).</p>
            <p class="btn-row">
              <a class="btn btn--ghost" href="/try-rosie/">Your first month for $1</a>
              <a class="btn btn--ghost" href="/help/">Help with Rosie</a>
            </p>
          </div>
        </div>
      </section>
`;
}
