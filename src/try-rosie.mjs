import { renderInstallerButton, renderSetupHelp } from './rosie-installer.mjs';

/**
 * Public download page at /try-rosie/.
 * Rosie starts in practice mode. Setup needs the visitor's own Schwab or
 * Interactive Brokers connection; we help by email. No "free month",
 * "free trial", "paper", "beta", or "coming soon".
 */
export function renderTryRosie() {
  return `
      <section class="section legal-page" aria-labelledby="page-title" data-try-rosie>
        <div class="shell">
          <div class="section__head">
            <p class="label rule-after">Rosie Keelwise</p>
            <h1 id="page-title">Try Rosie on your computer</h1>
            <p>Download the installer and run Rosie in practice mode on your Windows PC. Rosie starts in practice mode. Live trading is available only after a signed licence is installed, and real-money orders only start when you turn them on.</p>
          </div>

          <div class="section__head" id="download">
            <p class="label rule-after">Download</p>
            <h2>Get the installer</h2>
            <p>The installer is one file, about 48 MB, and it covers both Schwab and Interactive Brokers. You will choose your broker during setup.</p>
            ${renderInstallerButton()}
            ${renderSetupHelp()}
          </div>

          <div class="section__head">
            <p class="label rule-after">Next</p>
            <h2>Install steps and going live</h2>
            <p>The <a href="/help/">Help</a> page has the install steps, how to send your PC code, and what happens when you are ready for a licence.</p>
            <p>When you are ready to buy, your first month is $1, then $183.33 a month from day 30 (18 payments total, $3,300).</p>
            <p class="btn-row">
              <a class="btn btn--ghost" href="mailto:contact@limesignalworks.com?subject=Rosie%20first%20month%20%241">Your first month for $1</a>
              <a class="btn btn--ghost" href="/help/">Help with Rosie</a>
            </p>
          </div>
        </div>
      </section>
`;
}
