# Contact form messages

The footer contact form posts to `contact-api/index.php` on the GoDaddy host (www). Messages are not public and are not emailed, because the contact@ mailbox is not working yet.

On the server they are stored in a private folder next to `public_html`:

    /home/<user>/lime-contact-data/messages.json

If that folder cannot be created, they fall back to `public_html/contact-api/data/`, which its `.htaccess` refuses to serve. Do not copy that data folder off the server into the zip or the repo.

Each message has: name, email, pack (`sniper`, `weather`, `harbor`, `rosie`, `question`, or blank), plan (`monthly`, `yearly`, or blank), TradingView username (optional), and the message text.
