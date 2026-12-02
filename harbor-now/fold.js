/* Harbor Now folded panels. Open a panel when the URL hash points at it. */
(function () {
  'use strict';
  function openHash() {
    var id = location.hash.replace(/^#/, '');
    if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  }
  openHash();
  window.addEventListener('hashchange', openHash);
})();
