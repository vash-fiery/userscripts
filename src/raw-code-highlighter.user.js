// ==UserScript==
// @name         Raw Code Highlighter
// @namespace    https://vashfx.org/
// @version      1.1.0
// @description  Syntax-highlights raw code files (CSS, JS, JSON, XML, YAML, etc.) on any site, with beautify, line numbers, wrap, and copy. Can also highlight code blocks on regular pages.
// @author       Vash Fiery
// @license      GPL-3.0-or-later
// @match        https://assets.vashfx.org/*
// @match        *://*/*
// @match        file:///*
// @noframes
// @run-at       document-end
// @require      https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/highlight.min.js#sha256=ircesJxR9QHl4lFX2c/xAORswpvL/HRNC3RtRR/Kf1M=
// @require      https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify.min.js#sha256=QHif3jniOXeXbW5cp/bZ7ClLuwRi9eZWPmQAG3a4Aus=
// @require      https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify-css.min.js#sha256=yWX7slPaD3KjwdKDJS/ZLrM3K2VeqPrCZf8PoWC8eSo=
// @require      https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.15.4/beautify-html.min.js#sha256=agVezrVgOPjGjUabucjLuhOzLYsGdCRQjXyR0x4N8kI=
// @resource     HLJS_DARK  https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/styles/github-dark.min.css#sha256=nyCNAiECsdDHrr/s2OQsp5l9XeY2ZJ0rMepjCT2AkBk=
// @resource     HLJS_LIGHT https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.12.0/styles/github.min.css#sha256=Oppd74ucMR5a5Dq96FxjEzGF7tTw2fZ/6ksAqDCM8GY=
// @grant        GM_getResourceText
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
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
  };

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

  const setHTML = (el, html) => {
    try {
      el.innerHTML = ttPolicy ? ttPolicy.createHTML(html) : html;
    } catch (e) {
      el.textContent = el.textContent;
    } // Trusted Types blocked; leave plain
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
      `@media (prefers-color-scheme: light){${light}}\n` +
        `@media (prefers-color-scheme: dark){${dark}}`,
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
    let lang = TYPE_MAP[contentType()] || EXT_MAP[extOf(location.href)] || '';

    if (!lang) {
      const t = text.trimStart();
      if (/^[[{]/.test(t)) {
        try {
          JSON.parse(text);
          lang = 'json';
        } catch (e) {
          /* not JSON */
        }
      }
    }
    if (!lang) {
      try {
        const r = hljs.highlightAuto(text.slice(0, 20000), AUTO_LANGS);
        if (r.language && r.relevance >= 5) lang = r.language;
      } catch (e) {
        /* ignore */
      }
    }
    return lang && hljs.getLanguage(lang) ? lang : '';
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
        return js_beautify(text, opts);
      if (lang === 'xml' && typeof html_beautify === 'function')
        return html_beautify(text, opts);
    } catch (e) {
      console.warn('[Raw Code Highlighter] beautify failed:', e);
    }
    return null;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      /* fall through */
    }
    try {
      GM_setClipboard(text, 'text');
      return true;
    } catch (e) {
      /* ignore */
    }
    return false;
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
      // A real HTML page: only treat it as raw if it's literally just one <pre>.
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
      className: 'hljs' + (lang ? ' language-' + lang : ''),
    });
    pre.appendChild(code);
    view.append(gutter, pre);

    srcPre.style.display = 'none';
    document.body.classList.add('rch-active');
    document.body.prepend(bar);
    srcPre.after(view);

    bBeautify.disabled = !canBeautify;

    function currentText() {
      if (state.beautify) {
        if (!('b' in cache)) cache.b = beautify(original, lang);
        if (cache.b) return cache.b;
        // Beautify failed or its library didn't load: switch it off so the
        // button doesn't sit in a state it can't show.
        state.beautify = false;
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
      const text = currentText();
      const key = text === original ? 'o' : 'b';
      langLabel.firstChild &&
        langLabel.firstChild.nodeType === 3 &&
        langLabel.firstChild.remove();
      langLabel.insertBefore(document.createTextNode('Highlighting…'), meta);

      requestAnimationFrame(() =>
        setTimeout(() => {
          const h = highlight(text, key);
          setHTML(code, h.html);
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
      bBeautify.disabled = state.raw || !canBeautify;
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
  function highlightPageBlocks(root = document) {
    injectTheme();
    let count = 0;
    root.querySelectorAll('pre code, pre').forEach((node) => {
      if (node.dataset.rch !== undefined) return;
      node.dataset.rch = 'skip';
      if (node.tagName === 'PRE' && node.querySelector('code')) return;
      if (node.classList.contains('hljs') || node.querySelector('span[class]'))
        return; // site already highlights

      const text = node.textContent;
      if (!text.trim() || text.length > 200000) return;

      const hint = (
        (node.className || '') +
        ' ' +
        ((node.parentElement && node.parentElement.className) || '')
      ).match(/(?:^|\s)(?:lang(?:uage)?-)([\w+#-]+)/i);
      const hinted =
        hint && hljs.getLanguage(hint[1].toLowerCase())
          ? hint[1].toLowerCase()
          : null;

      try {
        const r = hinted
          ? hljs.highlight(text, { language: hinted, ignoreIllegals: true })
          : hljs.highlightAuto(text, AUTO_LANGS);
        setHTML(node, r.value);
        node.classList.add('hljs');
        node.dataset.rch = r.language || 'plain';
        count++;
      } catch (e) {
        /* leave as-is */
      }
    });
    return count;
  }

  function watchPage() {
    let timer;
    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => highlightPageBlocks(), 400);
    }).observe(document.body, { childList: true, subtree: true });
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
    highlightPageBlocks();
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
