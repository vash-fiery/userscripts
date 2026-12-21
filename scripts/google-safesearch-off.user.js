// ==UserScript==
// @name        Google SafeSearch Off
// @namespace   https://github.com/vash-fiery/userscripts
// @version     1.0.2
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
  // Redirect a search to safe=off once. If Google takes safe=off away
  // again (SafeSearch locked by the network, school or account, or a
  // change on Google's side), redirecting every time would loop forever. So
  // the script notes each redirect, and each arrival on a safe=off page, and
  // leaves the same search alone if it comes back without safe=off within
  // GUARD_MS of either: that's Google sending it back, not a new search.
  var GUARD_KEY = 'google-safesearch-off:redirect';
  // Long enough for both redirects to load on a slow mobile connection.
  var GUARD_MS = 30000;
  function searchKey(href) {
    // The query and the tab (images, news …), not Google's tracking
    // params, which change from one load to the next.
    var p = new URL(href).searchParams;
    return [p.get('q') ?? p.get('as_q'), p.get('tbm'), p.get('udm')].join('|');
  }
  function noteSearch() {
    try {
      sessionStorage.setItem(
        GUARD_KEY,
        JSON.stringify({ key: searchKey(location.href), at: Date.now() }),
      );
      return true;
    } catch {
      return false;
    }
  }
  function sentBack() {
    var last;
    try {
      last = JSON.parse(sessionStorage.getItem(GUARD_KEY));
    } catch {
      return false;
    }
    return (
      !!last &&
      last.key === searchKey(location.href) &&
      Date.now() - last.at < GUARD_MS
    );
  }
  var fixed = withSafeOff(location.href);
  if (fixed) {
    if (sentBack()) {
      console.warn(
        '[Google SafeSearch Off] Google turned SafeSearch back on for this ' +
          'search, so the script left it alone. SafeSearch may be locked by ' +
          'your network or account.',
      );
    } else if (noteSearch()) {
      location.replace(fixed);
    } else {
      // Without somewhere to note the redirect it couldn't be kept from
      // looping, so there is no redirect then.
      console.warn(
        '[Google SafeSearch Off] Session storage is unavailable, so the ' +
          'script did not redirect this search.',
      );
    }
  } else if (location.pathname === SEARCH_PATH) {
    noteSearch();
  }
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
  // Forms: set safe=off in the data the browser is about to send, rather
  // than adding a field to the page. That replaces whatever safe value the
  // form has, and covers form.submit() too, which fires no submit event.
  //
  // Read the form only through Element.prototype: a field named "action",
  // "getAttribute" and so on shadows the property of that name on its form.
  const getAttribute = Element.prototype.getAttribute;
  let submitter = null;
  document.addEventListener(
    'submit',
    (event) => {
      // The browser builds the form's data in the same task as the submit
      // event (a microtask would run too soon). Forget the button after
      // that, so a submit the page cancels doesn't leave it behind for a
      // later form.submit().
      submitter = event.submitter;
      setTimeout(() => {
        submitter = null;
      }, 0);
    },
    true,
  );
  function sendsToSearch(form) {
    // A button's formaction overrides the form's action.
    const target =
      (submitter &&
        submitter.form === form &&
        getAttribute.call(submitter, 'formaction')) ||
      getAttribute.call(form, 'action') ||
      location.href;
    let url;
    try {
      url = new URL(target, document.baseURI);
    } catch {
      return false;
    }
    return url.origin === location.origin && url.pathname === SEARCH_PATH;
  }
  document.addEventListener(
    'formdata',
    (event) => {
      const form = event.target;
      const sends = form instanceof HTMLFormElement && sendsToSearch(form);
      submitter = null;
      if (sends) event.formData.set('safe', 'off');
    },
    true,
  );
})();
