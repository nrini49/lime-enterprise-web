# Contact form messages

The footer contact form posts to `contact-api/index.php` on the GoDaddy host (www). Messages are not public and are not emailed, because the contact@ mailbox is not working yet.

On the server they are stored in a private folder next to `public_html`:

    /home/<user>/lime-contact-data/messages.json

If that folder cannot be created, they fall back to `public_html/contact-api/data/`, which its `.htaccess` refuses to serve. Do not copy that data folder off the server into the zip or the repo.

Each message has: name, email, pack (`sniper`, `weather`, `harbor`, `rosie`, `question`, or blank), plan (`monthly`, `yearly`, or blank), TradingView username (optional), and the message text.

## Reading messages from the box

Forrest (and the rest of the team) cannot open the file on the GoDaddy server directly. After the inbox endpoint and its key file are in place on www:

- Run `/workspace/business/fetch-contact-messages.sh` on the shared box.
- It reads the inbox over HTTPS with a key stored only on the box, writes a snapshot to `/workspace/business/contact-messages.json`, and prints how many messages arrived, including any new ones since the last fetch.
- The key is not in the repo and must never be pasted into chat.

Until the cPanel unzip and the key file are on the host, the form still saves messages on the server, but this fetch will not work yet.

## Phone ping when a new message arrives (optional)

The form can send one short [ntfy.sh](https://ntfy.sh) push after a message is saved, so a phone can buzz right away. This is off until a private topic is configured on the host. The ping says only `New LIME contact: <pack> <plan>` (for example, `New LIME contact: sniper monthly`). It never includes the person's name, email, TradingView username, or message text.

A missing or empty topic is a no-op. If ntfy is down or slow, the form still saves the message and returns success; the ping has a 3-second timeout and ignores failures.

### How to turn it on (after this change is live on www)

1. Pick your own private ntfy topic — a long, hard-to-guess name. Do not reuse a public or already-known topic, and do not paste the topic into chat, the repo, or this file.
2. Install the ntfy app (or open ntfy.sh in a browser) and subscribe to that topic on the phones that should be pinged.
3. On the GoDaddy host, create a private file next to the messages store, outside `public_html`:

       /home/<user>/lime-contact-data/ntfy.conf

   One line is enough: `TOPIC=` followed by the topic you created, or the topic name alone on its own line. Set the file to mode `600` so only the account can read it. Comments starting with `#` are ignored.
4. Send a test message through the contact form and confirm the phone gets `New LIME contact: …` and that the saved `messages.json` entry is unchanged.

To turn it off, remove or empty that file. The topic can also be set in the `LIME_CONTACT_NTFY_TOPIC` environment variable if you prefer not to use a file.

### Manual check before go-live

- With no `ntfy.conf` and no topic environment variable, submit the form: it should save as usual and no ntfy request should be sent.
- With a test topic pointed at a local stand-in (see `tests/contact-ntfy.test.mjs`), a saved Sniper Pack monthly message should POST a body of exactly `New LIME contact: sniper monthly`.
