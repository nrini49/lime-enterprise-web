import { NEW_WINDOW } from './site.mjs';

/**
 * Shared Rosie installer URL and the setup-help callout used next to the
 * download button on /try-rosie/, /help/, and /buy-rosie/thank-you/.
 * The zip is hosted on the site under /downloads/rosie/ (uploaded separately
 * to cPanel; the public_html package must not include or overwrite that folder).
 */
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export const ROSIE_INSTALLER_HREF =
  'https://www.limesignalworks.com/downloads/rosie/fde8374977a2f6fbbad2bbb871cfe023/Rosie-Setup-sc-2c72a3d_ib-d2d9f10-protected.zip';

export const SETUP_HELP_SUBJECT = 'Help me set up Rosie';

/** The contact@ mailbox is not working yet, so setup help goes to the footer contact block. */
export const SETUP_HELP_HREF = '/#contact';

/** The download button, always opening the hosted zip in a new window. */
export function renderInstallerButton() {
  return `<p class="btn-row">
              <a class="btn btn--primary" href="${esc(ROSIE_INSTALLER_HREF)}"${NEW_WINDOW} data-installer="download">Download the Rosie installer</a>
            </p>`;
}

/**
 * Prominent callout to sit directly under the download button.
 * Setup needs the visitor's own Schwab or Interactive Brokers connection;
 * the link goes to the site contact block until the mailbox works.
 */
export function renderSetupHelp() {
  return `<div class="setup-help" data-setup-help>
              <p class="setup-help__title">We’ll help you set it up</p>
              <p>Setup needs your own Schwab or Interactive Brokers connection. We’ll help you set it up, just <a href="${esc(SETUP_HELP_HREF)}" data-setup-help-mail>call or write to us</a>.</p>
              <p class="btn-row">
                <a class="btn btn--ghost" href="${esc(SETUP_HELP_HREF)}" data-setup-help-mail>Call or write to set up Rosie</a>
              </p>
            </div>`;
}
