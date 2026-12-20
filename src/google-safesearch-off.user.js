// ==UserScript==
// @name         Google SafeSearch Off
// @namespace    https://github.com/vash-fiery/userscripts
// @version      1.0.0
// @description  Forces safe=off on every Google search, including searches from the address bar, the search box and in-page navigation.
// @author       Vash Fiery
// @license      GPL-3.0-or-later
// @match        https://www.google.com/*
// @include      /^https:\/\/www\.google\.(?:com?\.)?[a-z]{2,3}\//
// @icon         https://favicone.com/google.com
// @grant        none
// @run-at       document-start
// ==/UserScript==

const SEARCH_PATH = '/search';

// Returns the URL with safe=off, or null when it is not a search URL or
// already has safe=off.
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

// 1. The page itself: reload before Google renders filtered results.
const fixed = withSafeOff(location.href);
if (fixed) location.replace(fixed);

// 2. In-page navigation: Google switches tabs and pages with the History API.
for (const method of ['pushState', 'replaceState']) {
  const original = history[method];
  history[method] = function (state, title, url) {
    if (url != null) url = withSafeOff(url) ?? url;
    return original.call(this, state, title, url);
  };
}

// 3. Links and forms: add safe=off before the browser follows them, so there
// is no extra redirect.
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
    if (action.origin !== location.origin || action.pathname !== SEARCH_PATH) {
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
