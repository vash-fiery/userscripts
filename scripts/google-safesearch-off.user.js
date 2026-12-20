// ==UserScript==
// @name        Google SafeSearch Off
// @namespace   https://github.com/vash-fiery/userscripts
// @version     1.0.0
// @description Forces safe=off on every Google search, including searches from the address bar, the search box and in-page navigation.
// @author      Vash Fiery
// @license     GPL-3.0-or-later
// @match       https://www.google.com/*
// @include     /^https:\/\/www\.google\.(?:com?\.)?[a-z]{2,3}\//
// @icon        https://favicone.com/google.com
// @grant       none
// @run-at      document-start
// @homepageURL https://github.com/vash-fiery/userscripts
// @supportURL  https://github.com/vash-fiery/userscripts/issues
// @downloadURL https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/google-safesearch-off.user.js
// @updateURL   https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/google-safesearch-off.user.js
// ==/UserScript==

(() => {
  var SEARCH_PATH = '/search';
  function withSafeOff(input) {
    let url;
    try {
      url = new URL(input, location.href);
    } catch {
      return null;
    }
    if (url.origin !== location.origin || url.pathname !== SEARCH_PATH) {
      return null;
    }
    if (url.searchParams.getAll('safe').join() === 'off') return null;
    url.searchParams.set('safe', 'off');
    return url.href;
  }
  var fixed = withSafeOff(location.href);
  if (fixed) location.replace(fixed);
  for (const method of ['pushState', 'replaceState']) {
    const original = history[method];
    history[method] = function (state, title, url) {
      if (url != null) url = withSafeOff(url) ?? url;
      return original.call(this, state, title, url);
    };
  }
  function fixLink(event) {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = withSafeOff(link.href);
    if (href) link.href = href;
  }
  document.addEventListener('mousedown', fixLink, true);
  document.addEventListener('touchstart', fixLink, {
    capture: true,
    passive: true,
  });
  document.addEventListener('click', fixLink, true);
  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const action = new URL(form.action || location.href, location.href);
      if (
        action.origin !== location.origin ||
        action.pathname !== SEARCH_PATH
      ) {
        return;
      }
      let input = form.querySelector('input[name="safe"]');
      if (!input) {
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'safe';
        form.append(input);
      }
      input.value = 'off';
    },
    true,
  );
})();
