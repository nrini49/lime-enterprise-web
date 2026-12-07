/* hover-panel
 * -----------
 * Small companion to /assets/css/hover-panel.css. See that file for markup.
 *
 * This script:
 *   - Adds "hover-panel-js" to <html> so the CSS may collapse panel bodies.
 *     Without that class, bodies stay visible (the no-JS fallback).
 *   - Makes each heading keyboard-focusable.
 *   - Marks a closed .hover-panel__body as inert so keyboard users cannot tab
 *     into hidden links. inert is set and cleared only here, never in the
 *     static HTML, so a no-JS visitor can still use everything inside.
 *   - On touch (no fine hover), a tap on the heading toggles "is-open".
 *   - Opens a panel when the URL hash points at it or at something inside it
 *     (for example #archive or #how-to-read).
 * There are no caret or arrow icons.
 */
(function () {
  'use strict';

  document.documentElement.classList.add('hover-panel-js');

  function fineHover() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  function headingOf(panel) {
    return panel.querySelector(':scope > .hover-panel__heading');
  }

  function bodyOf(panel) {
    return panel.querySelector(':scope > .hover-panel__body');
  }

  function isOpen(panel) {
    if (panel.classList.contains('is-open')) return true;
    if (!fineHover()) return false;
    return panel.matches(':hover') || panel.matches(':focus-within');
  }

  function syncInert(panel) {
    var body = bodyOf(panel);
    if (!body) return;
    if (isOpen(panel)) body.removeAttribute('inert');
    else body.setAttribute('inert', '');
  }

  // Panels in a comment box, or nested inside another panel, are not part of
  // a [data-hover-panel-single] group (blog cards). Closing them would collapse
  // a post the reader is still using, or close a comment form they are typing in.
  function isGroupPeer(panel) {
    if (panel.closest('.comments')) return false;
    return !panel.parentElement.closest('.hover-panel');
  }

  function closeOthersInGroup(panel) {
    var group = panel.closest('[data-hover-panel-single]');
    if (!group || !isGroupPeer(panel)) return;
    group.querySelectorAll('.hover-panel.is-open').forEach(function (other) {
      if (other !== panel && isGroupPeer(other) && !other.contains(panel) && !panel.contains(other)) {
        setExpanded(other, false);
      }
    });
  }

  function setExpanded(panel, open) {
    var heading = headingOf(panel);
    if (open) {
      closeOthersInGroup(panel);
      panel.classList.add('is-open');
    }
    else panel.classList.remove('is-open');
    if (heading) heading.setAttribute('aria-expanded', open ? 'true' : 'false');
    syncInert(panel);
  }

  function bind(panel) {
    var heading = headingOf(panel);
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '0');
    if (!heading.getAttribute('role')) heading.setAttribute('role', 'button');
    if (!heading.hasAttribute('aria-expanded')) {
      heading.setAttribute('aria-expanded', panel.classList.contains('is-open') ? 'true' : 'false');
    }
    syncInert(panel);

    heading.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      if (fineHover()) return;
      setExpanded(panel, !panel.classList.contains('is-open'));
    });

    heading.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      setExpanded(panel, !panel.classList.contains('is-open'));
    });

    if (fineHover()) {
      panel.addEventListener('mouseenter', function () {
        closeOthersInGroup(panel);
        heading.setAttribute('aria-expanded', 'true');
        syncInert(panel);
      });
      panel.addEventListener('mouseleave', function () {
        if (!panel.classList.contains('is-open') && !panel.contains(document.activeElement)) {
          heading.setAttribute('aria-expanded', 'false');
        }
        syncInert(panel);
      });
      panel.addEventListener('focusin', function () {
        heading.setAttribute('aria-expanded', 'true');
        syncInert(panel);
      });
      panel.addEventListener('focusout', function () {
        setTimeout(function () {
          if (
            !panel.contains(document.activeElement) &&
            !panel.matches(':hover') &&
            !panel.classList.contains('is-open')
          ) {
            heading.setAttribute('aria-expanded', 'false');
          }
          syncInert(panel);
        }, 0);
      });
    }
  }

  function openHash() {
    var id = location.hash.replace(/^#/, '');
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    var panel = el.classList.contains('hover-panel') ? el : el.closest('.hover-panel');
    if (panel) setExpanded(panel, true);
  }

  document.querySelectorAll('.hover-panel').forEach(bind);
  openHash();
  window.addEventListener('hashchange', openHash);
  // Panels marked hover-panel--wait-js fold only after this line runs, so a
  // missing or slow script leaves them open (see hover-panel.css).
  document.documentElement.classList.add('hover-panel-ready');
})();
