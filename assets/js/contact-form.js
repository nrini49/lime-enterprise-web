/**
 * Contact form: pre-fill the topic from /?pack=#contact (a leftover plan
 * query is ignored now that the Plan field is gone), then send the message
 * to /contact-api/index.php on the GoDaddy host. The form in the markup still
 * posts without JavaScript; this script only adds the pre-fill and an in-page
 * status message.
 */
(function () {
  'use strict';

  var form = document.querySelector('[data-contact-form]');
  if (!form) return;

  var started = Date.now();
  var params = new URLSearchParams(window.location.search);
  var pack = params.get('pack') || '';
  // Previous contact topic links still select the current indicator.
  if (['light', 'heavy', 'master-pair', 'weather', 'sniper', 'master'].indexOf(pack) !== -1) pack = 'lime-harbor-master';
  var plan = params.get('plan') || '';
  var packField = form.querySelector('[name="pack"]');
  var planField = form.querySelector('[name="plan"]');
  var status = form.querySelector('[data-contact-status]');
  var phone = '+1 380-200-0288';
  var failText =
    'We could not send that just now. Please call ' + phone + ' and we will help you from there.';

  function hasOption(select, value) {
    if (!select || !value) return false;
    return Array.prototype.some.call(select.options, function (opt) {
      return opt.value === value;
    });
  }

  if (hasOption(packField, pack)) packField.value = pack;
  if (hasOption(planField, plan)) planField.value = plan;

  if (/[?&]sent=1(?:&|$)/.test(window.location.search) && status) {
    status.className = 'contact-form__status contact-form__status--ok';
    status.textContent = 'We received your message and will get back to you.';
  }

  function setStatus(kind, text) {
    if (!status) return;
    status.className = 'contact-form__status' + (kind ? ' contact-form__status--' + kind : '');
    status.textContent = text;
  }

  form.addEventListener('submit', function (ev) {
    if (typeof fetch !== 'function' || typeof FormData !== 'function') return;
    ev.preventDefault();
    var fd = new FormData(form);
    var payload = {
      action: 'create',
      name: String(fd.get('name') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      pack: String(fd.get('pack') || '').trim(),
      plan: String(fd.get('plan') || '').trim(),
      tradingview: String(fd.get('tradingview') || '').trim(),
      message: String(fd.get('message') || '').trim(),
      website: String(fd.get('website') || ''),
      elapsed: Date.now() - started,
      'cf-turnstile-response': String(fd.get('cf-turnstile-response') || ''),
    };
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    setStatus('', 'Sending…');
    fetch('/contact-api/index.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        return res.json().then(
          function (data) {
            return { ok: res.ok && data && data.ok, message: data && data.message };
          },
          function () {
            return { ok: false };
          },
        );
      })
      .then(function (result) {
        if (result.ok) {
          form.reset();
          if (hasOption(packField, pack)) packField.value = pack;
          if (hasOption(planField, plan)) planField.value = plan;
          started = Date.now();
          setStatus('ok', result.message || 'We received your message and will get back to you.');
        } else {
          setStatus('error', result.message || failText);
        }
      })
      .catch(function () {
        setStatus('error', failText);
      })
      .then(function () {
        if (btn) btn.disabled = false;
        // A check token works only once, so get a fresh one for the next try.
        var widget = form.querySelector('.cf-turnstile');
        if (widget && window.turnstile && typeof window.turnstile.reset === 'function') {
          try {
            window.turnstile.reset(widget);
          } catch (e) {
            /* the widget is not ready yet */
          }
        }
      });
  });
})();
