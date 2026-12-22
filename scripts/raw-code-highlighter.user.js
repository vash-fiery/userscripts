// ==UserScript==
// @name        Raw Code Highlighter
// @namespace   https://vashfx.org/
// @version     1.1.5
// @description Syntax-highlights raw code files (CSS, JS, JSON, XML, YAML, etc.) on any site, with beautify, line numbers, wrap, and copy. Can also highlight code blocks on regular pages.
// @author      Vash Fiery
// @license     GPL-3.0-or-later
// @match       *://*/*
// @match       file:///*
// @noframes
// @run-at      document-end
// @require     https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/highlight.min.js
// @require     https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify.min.js
// @require     https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify-css.min.js
// @require     https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify-html.min.js
// @resource    HLJS_DARK https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/styles/github-dark.min.css
// @resource    HLJS_LIGHT https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/styles/github.min.css
// @grant       GM_getResourceText
// @grant       GM_addStyle
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_setClipboard
// @grant       GM_registerMenuCommand
// @homepageURL https://github.com/vash-fiery/userscripts
// @supportURL  https://github.com/vash-fiery/userscripts/issues
// @downloadURL https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/raw-code-highlighter.user.js
// @updateURL   https://raw.githubusercontent.com/vash-fiery/userscripts/main/scripts/raw-code-highlighter.user.js
// ==/UserScript==

(function () {
  'use strict';

  if (typeof hljs === 'undefined') {
    console.warn('[Raw Code Highlighter] highlight.js failed to load.');
    return;
  }

  // ---------------------------------------------------------------------------
  // Config
  // ---------------------------------------------------------------------------
  const MAX_HIGHLIGHT = 1.5 * 1024 * 1024; // chars; larger files are shown plain
  // Beautifying blocks the tab, so very large files only get it on request.
  const MAX_AUTO_BEAUTIFY = 1024 * 1024; // chars
  const AUTO_LANGS = [
    'css',
    'scss',
    'less',
    'javascript',
    'typescript',
    'json',
    'xml',
    'markdown',
    'python',
    'bash',
    'yaml',
    'php',
    'sql',
    'ini',
    'diff',
    'ruby',
    'go',
    'rust',
    'java',
    'c',
    'cpp',
    'csharp',
    'swift',
    'kotlin',
    'lua',
  ];

  const TYPE_MAP = {
    'text/css': 'css',
    'application/javascript': 'javascript',
    'text/javascript': 'javascript',
    'application/x-javascript': 'javascript',
    'application/ecmascript': 'javascript',
    'text/ecmascript': 'javascript',
    'application/json': 'json',
    'application/manifest+json': 'json',
    'application/ld+json': 'json',
    'application/geo+json': 'json',
    'text/json': 'json',
    'text/xml': 'xml',
    'application/xml': 'xml',
    'application/rss+xml': 'xml',
    'application/atom+xml': 'xml',
    'text/markdown': 'markdown',
    'text/x-markdown': 'markdown',
    'text/x-python': 'python',
    'application/x-sh': 'bash',
    'text/x-sh': 'bash',
    'text/x-shellscript': 'bash',
    'application/yaml': 'yaml',
    'application/x-yaml': 'yaml',
    'text/yaml': 'yaml',
    'text/x-yaml': 'yaml',
    'application/typescript': 'typescript',
    'text/x-typescript': 'typescript',
    'application/sql': 'sql',
    'text/x-diff': 'diff',
    'text/x-patch': 'diff',
  };

  const EXT_MAP = {
    css: 'css',
    scss: 'scss',
    sass: 'scss',
    less: 'less',
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    mts: 'typescript',
    cts: 'typescript',
    json: 'json',
    map: 'json',
    webmanifest: 'json',
    jsonc: 'json',
    xml: 'xml',
    svg: 'xml',
    html: 'xml',
    htm: 'xml',
    vue: 'xml',
    plist: 'xml',
    md: 'markdown',
    markdown: 'markdown',
    py: 'python',
    sh: 'bash',
    bash: 'bash',
    zsh: 'bash',
    yml: 'yaml',
    yaml: 'yaml',
    toml: 'ini',
    ini: 'ini',
    conf: 'ini',
    cfg: 'ini',
    php: 'php',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    java: 'java',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
    cc: 'cpp',
    hpp: 'cpp',
    cs: 'csharp',
    swift: 'swift',
    kt: 'kotlin',
    kts: 'kotlin',
    sql: 'sql',
    lua: 'lua',
    pl: 'perl',
    r: 'r',
    diff: 'diff',
    patch: 'diff',
    graphql: 'graphql',
    gql: 'graphql',
    txt: 'plaintext',
    text: 'plaintext',
    log: 'plaintext',
    csv: 'plaintext',
    tsv: 'plaintext',
  };

  // Files with no extension that hold prose, which highlight.js would guess a
  // language for: LICENSE, COPYING, README, LICENSE-MIT …
  const PROSE_FILE =
    /\/(?:licen[cs]e|copying|copyright|notice|authors|contributors|readme|changelog)(?:-[\w.]+)?$/i;
  // class="language-none" and the like: the page says it isn't code.
  const PLAIN_HINTS = ['none', 'plain'];

  const BEAUTIFIABLE = [
    'json',
    'css',
    'scss',
    'less',
    'javascript',
    'typescript',
    'xml',
  ];

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  let ttPolicy = null;
  try {
    if (window.trustedTypes && window.trustedTypes.createPolicy) {
      ttPolicy = window.trustedTypes.createPolicy('raw-code-highlighter', {
        createHTML: (s) => s,
      });
    }
  } catch (e) {
    /* policy name taken or TT disallowed */
  }

  // Returns false when the page's Trusted Types policy blocked the HTML. Then
  // the node gets fallbackText as plain text, if given, so it never ends up
  // empty.
  const setHTML = (node, html, fallbackText) => {
    try {
      node.innerHTML = ttPolicy ? ttPolicy.createHTML(html) : html;
      return true;
    } catch (e) {
      if (fallbackText != null) node.textContent = fallbackText;
      return false;
    }
  };

  const escapeHTML = (s) =>
    s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  const pref = (k, d) => {
    try {
      return GM_getValue(k, d);
    } catch (e) {
      return d;
    }
  };
  const setPref = (k, v) => {
    try {
      GM_setValue(k, v);
    } catch (e) {
      /* ignore */
    }
  };

  const el = (tag, props = {}, text) => {
    const n = document.createElement(tag);
    Object.assign(n, props);
    if (text != null) n.textContent = text;
    return n;
  };

  // Limits a highlight.js theme to the blocks this script highlights, so it
  // doesn't recolour code that the site highlights itself.
  const scopeTheme = (css) =>
    css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/[^{}]+(?=\{)/g, (selectors) =>
      selectors
        .split(',')
        .map((s) =>
          /\.hljs(?![\w-])/.test(s)
            ? s.replace(/\.hljs(?![\w-])/g, '.hljs.rch-hl')
            : `.rch-hl ${s.trim()}`,
        )
        .join(','),
    );

  let themeInjected = false;
  function injectTheme() {
    if (themeInjected) return;
    themeInjected = true;
    let dark = '',
      light = '';
    try {
      dark = GM_getResourceText('HLJS_DARK') || '';
      light = GM_getResourceText('HLJS_LIGHT') || '';
    } catch (e) {
      /* ignore */
    }
    GM_addStyle(
      `@media (prefers-color-scheme: light){${scopeTheme(light)}}\n` +
        `@media (prefers-color-scheme: dark){${scopeTheme(dark)}}`,
    );
  }

  function extOf(url) {
    try {
      const m = new URL(url).pathname.match(/\.([a-z0-9]+)$/i);
      return m ? m[1].toLowerCase() : '';
    } catch (e) {
      return '';
    }
  }

  function contentType() {
    return (document.contentType || '').toLowerCase().split(';')[0].trim();
  }

  function detectLang(text) {
    const lang =
      TYPE_MAP[contentType()] ||
      EXT_MAP[extOf(location.href)] ||
      (PROSE_FILE.test(location.pathname) && 'plaintext') ||
      guessLang(text, 5);
    return lang && hljs.getLanguage(lang) ? lang : '';
  }

  // Markers that settle the language on their own. highlight.js's
  // auto-detection scores keywords, and on a short snippet that goes wrong:
  // Go and Rust read as JavaScript, SCSS mixins as PHP.
  const SIGNATURES = [
    ['php', /^\s*<\?php\b/],
    ['bash', /^#!.*\b(?:ba|z|da)?sh\b/],
    ['python', /^#!.*\bpython/],
    [
      'go',
      (t) =>
        /\bfmt\.[A-Z]\w*\(/.test(t) ||
        // := alone is also Makefile and Pascal, and a one-word package line
        // also Kotlin, so each needs Go's func or quoted imports with it.
        ((/^[ \t]*package[ \t]+[a-z_]\w*[ \t]*$/m.test(t) ||
          /^[ \t]*\w+(?:[ \t]*,[ \t]*\w+)*[ \t]*:=/m.test(t)) &&
          /\bfunc[ \t]|^[ \t]*import[ \t]+[("]/m.test(t)),
    ],
    [
      'rust',
      /\bfn\s+\w+\s*[(<]|\blet\s+mut\b|\b(?:println|print|eprintln|format|vec|panic|assert(?:_eq|_ne)?)!\s*[([]/,
    ],
    ['python', /^[ \t]*def[ \t]+\w+[ \t]*\(.*\)[ \t]*(?:->[^:\n]+)?:[ \t]*$/m],
    ['scss', /^[ \t]*@(?:mixin|function)[ \t]+[\w-]+[ \t]*[({]/m],
  ];

  const CSS_FAMILY = ['css', 'scss', 'less'];
  // Comments and strings, so "=>" in a content: value or the word function
  // in a comment don't count as code.
  const stripCode = (t) =>
    t.replace(
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
      '',
    );
  // Words that only JavaScript uses this way. Not part of a name such as
  // .return-link, $return or var(--x), nor SCSS's @function and @return.
  // (A character class rather than a lookbehind, which needs iOS 16.4.)
  const JS_SIGNS =
    /(?:^|[^@\w$.#-])(?:function\s*\w*\s*\(|return\b(?!-)|(?:const|let|var)\s+[\w{[$]|console\.|import\s.+\bfrom\b)|=>/m;
  // A guess that highlight.js scores highest but the text doesn't bear out.
  // The CSS grammar reads bare names (a, b, i) as tag selectors, so a short
  // JavaScript function scores as CSS unless CSS needs a declaration.
  const PLAUSIBLE = {
    css: (t) =>
      /\{[^{}:]*[\w-]\s*:\s*[^{};\s][^{};]*[;}]/.test(t) &&
      !JS_SIGNS.test(stripCode(t)),
    json: (t) => isJSON(t),
  };
  PLAUSIBLE.scss = PLAUSIBLE.less = PLAUSIBLE.css;

  function isJSON(text) {
    if (!/^\s*[[{]/.test(text)) return false;
    try {
      JSON.parse(text);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Guesses the language of code with no type, extension or class to go by.
  // minRelevance: how sure highlight.js has to be; markers always count.
  function guessLang(text, minRelevance = 0) {
    if (isJSON(text)) return 'json';
    const sample = text.slice(0, 20000);
    for (const [lang, sign] of SIGNATURES) {
      if (typeof sign === 'function' ? sign(sample) : sign.test(sample))
        return lang;
    }
    let candidates = AUTO_LANGS;
    try {
      // Detect on a slice: highlightAuto runs a full pass per language.
      for (let tries = 0; tries < 3 && candidates.length; tries++) {
        const r = hljs.highlightAuto(sample, candidates);
        if (!r.language || r.relevance < minRelevance) return '';
        const check = PLAUSIBLE[r.language];
        if (!check || check(sample)) return r.language;
        const family = CSS_FAMILY.includes(r.language)
          ? CSS_FAMILY
          : [r.language];
        candidates = candidates.filter((l) => !family.includes(l));
      }
    } catch (e) {
      /* ignore */
    }
    return '';
  }

  function looksMinified(text) {
    const lines = text.split('\n');
    let longest = 0;
    for (const l of lines) if (l.length > longest) longest = l.length;
    return (
      longest > 500 || (text.length > 2000 && text.length / lines.length > 200)
    );
  }

  function beautify(text, lang) {
    const opts = {
      indent_size: 2,
      end_with_newline: true,
      preserve_newlines: true,
      max_preserve_newlines: 2,
    };
    try {
      if (
        ['css', 'scss', 'less'].includes(lang) &&
        typeof css_beautify === 'function'
      )
        return css_beautify(text, opts);
      // JSON goes through js_beautify too: it only re-indents, whereas a
      // JSON.parse round-trip rewrites the data (large integers lose
      // precision, 1.0 becomes 1, duplicate keys collapse). So there is no
      // JSON.parse fallback: without js_beautify, Beautify is switched off.
      if (
        ['javascript', 'typescript', 'json'].includes(lang) &&
        typeof js_beautify === 'function'
      )
        // e4x is js-beautify's switch for JSX. Only for files that are JSX: in
        // others, < is more likely a comparison or a type.
        return js_beautify(text, {
          ...opts,
          e4x: /^[jt]sx$/.test(extOf(location.href)),
        });
      if (lang === 'xml' && typeof html_beautify === 'function')
        return html_beautify(text, opts);
    } catch (e) {
      console.warn('[Raw Code Highlighter] beautify failed:', e);
    }
    return null;
  }

  // Copies with a method that reports whether it worked. GM_setClipboard is
  // the last resort because it doesn't say when it fails.
  function execCopy(text) {
    const ta = el('textarea', { value: text, readOnly: true });
    ta.style.cssText =
      'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px';
    document.body.appendChild(ta);
    let ok = false;
    try {
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) {
      /* unsupported */
    }
    ta.remove();
    return ok;
  }

  function gmCopy(text) {
    try {
      GM_setClipboard(text, 'text');
      return true;
    } catch (e) {
      return false;
    }
  }

  // Call straight from a tap or click: Safari only allows copying during the
  // user's gesture, so where the async Clipboard API isn't available (plain
  // http pages) the synchronous copy runs first, before any await.
  async function copyText(text) {
    if (window.isSecureContext && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        return gmCopy(text);
      }
    }
    return execCopy(text) || gmCopy(text);
  }

  // ---------------------------------------------------------------------------
  // Raw file detection (browser shows plain text as <body><pre>…</pre></body>)
  // ---------------------------------------------------------------------------
  function findRawPre() {
    const body = document.body;
    if (!body) return null;
    const pre = body.querySelector(':scope > pre');
    if (!pre) return null;

    const type = contentType();
    if (type === 'text/html' || type.includes('xhtml')) {
      // A real HTML page: only treat it as raw if it's literally just one <pre>
      // of plain text. Links, images or colours inside it mean it's a page.
      if (pre.childElementCount) return null;
      const kids = [...body.children].filter(
        (e) => !['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT'].includes(e.tagName),
      );
      if (kids.length !== 1) return null;
    }
    return pre;
  }

  // ---------------------------------------------------------------------------
  // Raw file viewer
  // ---------------------------------------------------------------------------
  const VIEWER_CSS = `
    html, body { margin: 0; padding: 0; }
    body.rch-active {
      background: #ffffff; color: #1f2328;
      -webkit-text-size-adjust: 100%; text-size-adjust: 100%;
    }
    #rch-bar {
      position: sticky; top: 0; z-index: 2147483647;
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
      padding: 8px 10px; padding-top: max(8px, env(safe-area-inset-top));
      background: rgba(246, 248, 250, 0.92);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
      border-bottom: 1px solid #d0d7de;
      font: 13px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    }
    #rch-bar .rch-lang { font-weight: 600; margin-right: auto; white-space: nowrap; }
    #rch-bar .rch-meta { opacity: .65; font-weight: 400; margin-left: 6px; }
    #rch-bar button {
      -webkit-appearance: none; appearance: none; font: inherit; color: inherit;
      padding: 6px 11px; border-radius: 7px; border: 1px solid #d0d7de;
      background: #ffffff; cursor: pointer;
    }
    #rch-bar button[aria-pressed="true"] { background: #0969da; border-color: #0969da; color: #fff; }
    #rch-bar button:disabled { opacity: .4; cursor: default; }
    /* 44px tap targets on touch screens */
    @media (pointer: coarse) {
      #rch-bar { gap: 8px; }
      #rch-bar button { min-width: 44px; min-height: 44px; padding: 0 12px; font-size: 15px; touch-action: manipulation; }
    }
    #rch-view {
      display: flex; align-items: flex-start;
      font: 12px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
    }
    #rch-view pre { margin: 0; font: inherit; }
    #rch-gutter {
      padding: 12px 8px 12px 12px; text-align: right; color: #8c959f;
      user-select: none; -webkit-user-select: none;
      border-right: 1px solid #d0d7de; flex: none;
    }
    #rch-pre { flex: 1; min-width: 0; overflow-x: auto; -webkit-overflow-scrolling: touch; }
    #rch-pre code.hljs { display: block; padding: 12px; background: transparent; overflow: visible; font: inherit; }
    #rch-view.rch-wrap #rch-gutter { display: none; }
    #rch-view.rch-wrap #rch-pre code { white-space: pre-wrap; word-break: break-word; }

    @media (prefers-color-scheme: dark) {
      body.rch-active { background: #0d1117; color: #e6edf3; }
      #rch-bar { background: rgba(22, 27, 34, 0.92); border-bottom-color: #30363d; }
      #rch-bar button { background: #21262d; border-color: #30363d; }
      #rch-bar button[aria-pressed="true"] { background: #1f6feb; border-color: #1f6feb; }
      #rch-gutter { color: #6e7681; border-right-color: #30363d; }
    }
  `;

  function initRawViewer(srcPre) {
    const original = srcPre.textContent;
    if (!original.trim()) return;

    injectTheme();
    GM_addStyle(VIEWER_CSS);

    if (!document.querySelector('meta[name="viewport"]')) {
      const m = el('meta', {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      });
      (document.head || document.documentElement).appendChild(m);
    }

    const lang = detectLang(original);
    const canBeautify = BEAUTIFIABLE.includes(lang);
    const state = {
      beautify:
        canBeautify &&
        pref('autoBeautify', true) &&
        original.length <= MAX_AUTO_BEAUTIFY &&
        looksMinified(original),
      wrap: pref('wrap', false),
      raw: false,
    };
    const cache = {};

    // UI
    const bar = el('div', { id: 'rch-bar' });
    const langLabel = el('span', { className: 'rch-lang' });
    const meta = el('span', { className: 'rch-meta' });
    const bBeautify = el('button', { type: 'button' }, 'Beautify');
    const bWrap = el('button', { type: 'button' }, 'Wrap');
    const bCopy = el('button', { type: 'button' }, 'Copy');
    const bRaw = el('button', { type: 'button' }, 'Raw');
    langLabel.appendChild(meta);
    bar.append(langLabel, bBeautify, bWrap, bCopy, bRaw);

    const view = el('div', { id: 'rch-view' });
    const gutter = el('pre', { id: 'rch-gutter' });
    gutter.setAttribute('aria-hidden', 'true');
    const pre = el('pre', { id: 'rch-pre' });
    const code = el('code', {
      className: 'hljs rch-hl' + (lang ? ' language-' + lang : ''),
    });
    pre.appendChild(code);
    view.append(gutter, pre);

    srcPre.style.display = 'none';
    document.body.classList.add('rch-active');
    document.body.prepend(bar);
    srcPre.after(view);

    bBeautify.disabled = !canBeautify;
    let beautifyFailed = false;

    function currentText() {
      if (state.beautify) {
        if (!('b' in cache)) cache.b = beautify(original, lang);
        if (cache.b) return cache.b;
        // Beautify failed or its library didn't load: switch it off so the
        // button doesn't sit in a state it can't show.
        state.beautify = false;
        beautifyFailed = true;
        bBeautify.disabled = true;
      }
      return original;
    }

    function highlight(text, key) {
      if (cache['h' + key]) return cache['h' + key];
      let html,
        note = '';
      if (text.length > MAX_HIGHLIGHT) {
        html = escapeHTML(text);
        note = 'too large to highlight';
      } else {
        try {
          html = lang
            ? hljs.highlight(text, { language: lang, ignoreIllegals: true })
                .value
            : escapeHTML(text);
        } catch (e) {
          html = escapeHTML(text);
          note = 'highlight failed';
        }
      }
      let lines = 1;
      for (let i = 0; i < text.length; i++)
        if (text.charCodeAt(i) === 10) lines++;
      if (text.endsWith('\n')) lines--;
      const nums = new Array(lines);
      for (let i = 0; i < lines; i++) nums[i] = i + 1;
      return (cache['h' + key] = {
        html,
        note,
        lines,
        gutter: nums.join('\n'),
      });
    }

    function render() {
      langLabel.firstChild &&
        langLabel.firstChild.nodeType === 3 &&
        langLabel.firstChild.remove();
      langLabel.insertBefore(document.createTextNode('Highlighting…'), meta);

      // Beautify and highlight only after the label has painted: both can
      // take seconds on a large file.
      requestAnimationFrame(() =>
        setTimeout(() => {
          const text = currentText();
          const key = text === original ? 'o' : 'b';
          const h = highlight(text, key);
          setHTML(code, h.html, text);
          gutter.textContent = h.gutter;

          const name = lang
            ? hljs.getLanguage(lang).name || lang
            : 'Plain text';
          langLabel.firstChild.textContent = name;
          meta.textContent =
            `${h.lines.toLocaleString()} lines` +
            (h.note ? ` · ${h.note}` : '');

          bBeautify.setAttribute(
            'aria-pressed',
            String(state.beautify && !!cache.b),
          );
          bWrap.setAttribute('aria-pressed', String(state.wrap));
          view.classList.toggle('rch-wrap', state.wrap);
        }, 0),
      );
    }

    bBeautify.addEventListener('click', () => {
      state.beautify = !state.beautify;
      render();
    });

    bWrap.addEventListener('click', () => {
      state.wrap = !state.wrap;
      setPref('wrap', state.wrap);
      view.classList.toggle('rch-wrap', state.wrap);
      bWrap.setAttribute('aria-pressed', String(state.wrap));
    });

    bCopy.addEventListener('click', async () => {
      const ok = await copyText(state.raw ? original : currentText());
      bCopy.textContent = ok ? 'Copied' : 'Copy failed';
      setTimeout(() => {
        bCopy.textContent = 'Copy';
      }, 1400);
    });

    bRaw.addEventListener('click', () => {
      state.raw = !state.raw;
      srcPre.style.display = state.raw ? '' : 'none';
      view.style.display = state.raw ? 'none' : '';
      bRaw.setAttribute('aria-pressed', String(state.raw));
      bBeautify.disabled = state.raw || !canBeautify || beautifyFailed;
      bWrap.disabled = state.raw;
    });

    GM_registerMenuCommand(
      (pref('autoBeautify', true) ? 'Disable' : 'Enable') +
        ' auto-beautify for minified files',
      () => {
        setPref('autoBeautify', !pref('autoBeautify', true));
        location.reload();
      },
    );

    render();
  }

  // ---------------------------------------------------------------------------
  // Code blocks on regular pages (opt-in per site, or on demand)
  // ---------------------------------------------------------------------------
  // The page's own block is never rewritten: frameworks such as React keep
  // references to the text nodes in it, and would go on updating nodes that
  // are no longer shown. Instead the highlighted code goes in a copy next to
  // it, and the original is hidden while the copy is up to date.
  // block -> { text, copy, hidden }
  const shown = new Map();
  // Text each block had on the last auto pass, to wait until it settles.
  const lastSeen = new WeakMap();
  let retryTimer = null;

  // The block's code, or null if it holds elements other than line breaks:
  // the copy would lose links, copy buttons or one-element-per-line layouts.
  function codeText(node) {
    let text = '';
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) text += child.data;
      else if (child.nodeName === 'BR') text += '\n';
      else if (child.nodeType === Node.ELEMENT_NODE) return null;
    }
    return text;
  }

  // A new element that looks like the page's, without its id or data.
  function emptyCopy(node) {
    const copy = el(node.tagName, { className: node.className });
    copy.style.cssText = node.style.cssText;
    return copy;
  }

  function showCopy(node, text, code) {
    // Copy the whole <pre> when the block is all there is in it. Then the
    // page's <pre> still holds the code once, for the site's copy button.
    const pre = node.parentElement;
    const whole =
      node.tagName === 'CODE' &&
      pre?.tagName === 'PRE' &&
      [...pre.childNodes].every(
        (n) => n === node || (n.nodeType !== 1 && !n.textContent.trim()),
      );
    const hidden = whole ? pre : node;
    let copy = code;
    if (whole) {
      copy = emptyCopy(pre);
      copy.append(code);
    }
    copy.dataset.rchCopy = '';
    hidden.after(copy);
    hidden.dataset.rchHidden = '';
    shown.set(node, { text, copy, hidden });
    watchShown();
  }

  function removeCopy(node) {
    const { copy, hidden } = shown.get(node);
    shown.delete(node);
    copy.remove();
    delete hidden.dataset.rchHidden;
    delete node.dataset.rch;
  }

  // When the page changes a block that is shown as a copy, show the page's
  // version again right away, and highlight that once it settles.
  let shownWatcher = null;
  function watchShown() {
    if (shownWatcher) return;
    GM_addStyle('[data-rch-hidden] { display: none !important; }');
    shownWatcher = new MutationObserver((records) => {
      const changed = new Set();
      let removed = false;
      for (const { target, removedNodes } of records) {
        if (removedNodes.length) removed = true;
        for (let n = target; n; n = n.parentNode)
          if (shown.has(n)) changed.add(n);
      }
      if (removed)
        for (const [node, { copy }] of shown)
          if (!node.isConnected || !copy.isConnected) changed.add(node);
      for (const node of changed) {
        removeCopy(node);
        if (node.isConnected) highlightBlock(node, true);
      }
    });
    shownWatcher.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // Blocks to look at again once their text has had time to settle.
  const waiting = new Set();
  function retryLater(node) {
    waiting.add(node);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      const nodes = [...waiting];
      waiting.clear();
      for (const n of nodes) if (n.isConnected) highlightBlock(n, true);
    }, 800);
  }

  // auto: not asked for by the user. Then a block is only highlighted once
  // its text is the same on two passes, so blocks that a page is still
  // filling in (streamed answers, framework re-renders) are left alone until
  // they are done. Returns whether it highlighted the block.
  function highlightBlock(node, auto) {
    if (node.dataset.rch !== undefined) return false; // already decided
    if (node.closest('[data-rch-copy]')) return false; // our own copy
    if (node.tagName === 'PRE' && node.querySelector('code')) return false;
    // Never touch code the user is editing.
    if (node.isContentEditable || node.closest('textarea')) return false;
    if (node.classList.contains('hljs') || node.querySelector('span[class]')) {
      node.dataset.rch = 'skip'; // site already highlights
      return false;
    }

    const text = codeText(node);
    if (text === null || !text.trim()) return false; // may change later
    if (text.length > 200000) {
      node.dataset.rch = 'skip';
      return false;
    }
    if (auto && lastSeen.get(node) !== text) {
      lastSeen.set(node, text);
      retryLater(node);
      return false;
    }

    const hint = (
      (node.className || '') +
      ' ' +
      ((node.parentElement && node.parentElement.className) || '')
    )
      .match(/(?:^|\s)(?:lang(?:uage)?-)([\w+#-]+)/i)?.[1]
      .toLowerCase();

    try {
      const lang = PLAIN_HINTS.includes(hint)
        ? 'plaintext'
        : hint && hljs.getLanguage(hint)
          ? hint
          : guessLang(text);
      const html = lang
        ? hljs.highlight(text, { language: lang, ignoreIllegals: true }).value
        : escapeHTML(text);
      const code = emptyCopy(node);
      code.classList.add('hljs', 'rch-hl');
      if (!setHTML(code, html)) {
        node.dataset.rch = 'skip'; // Trusted Types blocked it
        return false;
      }
      injectTheme();
      node.dataset.rch = lang || 'plain';
      showCopy(node, text, code);
      return true;
    } catch (e) {
      node.dataset.rch = 'skip';
      return false;
    }
  }

  function highlightPageBlocks({ auto = false } = {}) {
    let count = 0;
    document.querySelectorAll('pre code, pre').forEach((node) => {
      if (highlightBlock(node, auto)) count++;
    });
    return count;
  }

  // Debounced, with a maximum wait so a page that never stops changing
  // still gets highlighted.
  function watchPage() {
    let timer = null;
    let first = 0;
    new MutationObserver(() => {
      const now = Date.now();
      if (timer === null) first = now;
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          timer = null;
          highlightPageBlocks({ auto: true });
        },
        now - first > 2000 ? 0 : 400,
      );
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // ---------------------------------------------------------------------------
  // Main
  // ---------------------------------------------------------------------------
  const rawPre = findRawPre();
  if (rawPre) {
    initRawViewer(rawPre);
    return;
  }

  const host = location.hostname || 'local files';
  const autoSites = pref('autoSites', []);
  const isAuto = autoSites.includes(host);

  if (isAuto && document.body) {
    highlightPageBlocks({ auto: true });
    watchPage();
  }

  GM_registerMenuCommand('Highlight code blocks on this page', () => {
    const n = highlightPageBlocks();
    console.info(`[Raw Code Highlighter] highlighted ${n} block(s).`);
  });

  GM_registerMenuCommand(
    (isAuto ? 'Stop auto-highlighting code on ' : 'Always highlight code on ') +
      host,
    () => {
      const list = pref('autoSites', []);
      setPref(
        'autoSites',
        isAuto ? list.filter((h) => h !== host) : [...list, host],
      );
      location.reload();
    },
  );
})();
