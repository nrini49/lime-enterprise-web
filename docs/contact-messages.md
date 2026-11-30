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
