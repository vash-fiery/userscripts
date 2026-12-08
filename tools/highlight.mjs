// A small JavaScript highlighter that runs at build time, so the site
// ships highlighted HTML and loads no highlighting library. It tells apart
// comments, strings, template literals, regex literals, numbers, keywords
// and the ==UserScript== metadata keys, which is all a reader needs.

const KEYWORDS = new Set(
  (
    'await break case catch class const continue debugger default delete do ' +
    'else export extends finally for function if import in instanceof let new ' +
    'of return static super switch this throw try typeof var void while with yield async'
  ).split(' '),
);
const LITERALS = new Set([
  'true',
  'false',
  'null',
  'undefined',
  'NaN',
  'Infinity',
]);

const esc = (s) =>
  s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// After these tokens a "/" starts a regex literal, not a division.
const REGEX_AFTER =
  /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\b(?:return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await))\s*$/;

function tokenize(code) {
  const out = [];
  let i = 0;
  let plain = '';
  const flush = () => {
    if (plain) out.push([null, plain]);
    plain = '';
  };
  const push = (type, text) => {
    flush();
    out.push([type, text]);
  };
  const n = code.length;

  while (i < n) {
    const c = code[i];
    const next = code[i + 1];

    if (c === '/' && next === '/') {
      const end = code.indexOf('\n', i);
      const text = code.slice(i, end < 0 ? n : end);
      // Metadata lines: highlight the @key separately from the comment.
      const meta = text.match(/^(\/\/\s*)(@\S+)(.*)$/);
      if (meta) {
        push('c', meta[1]);
        push('m', meta[2]);
        push('mv', meta[3]);
      } else push('c', text);
      i += text.length;
    } else if (c === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end < 0 ? n : end + 2;
      push('c', code.slice(i, stop));
      i = stop;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && code[j] !== c) {
        if (code[j] === '\\') j++;
        else if (c !== '`' && code[j] === '\n') break;
        j++;
      }
      push('s', code.slice(i, j + 1));
      i = j + 1;
    } else if (
      c === '/' &&
      REGEX_AFTER.test(code.slice(Math.max(0, i - 40), i))
    ) {
      let j = i + 1;
      let inClass = false;
      while (j < n && code[j] !== '\n') {
        if (code[j] === '\\') j++;
        else if (code[j] === '[') inClass = true;
        else if (code[j] === ']') inClass = false;
        else if (code[j] === '/' && !inClass) break;
        j++;
      }
      if (code[j] !== '/') {
        plain += c;
        i++;
        continue;
      }
      j++;
      while (/[a-z]/i.test(code[j] ?? '')) j++;
      push('r', code.slice(i, j));
      i = j;
    } else if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(next ?? ''))) {
      const m = code
        .slice(i)
        .match(/^(?:0[xob][\da-f_]+|[\d_]*\.?[\d_]+(?:e[+-]?\d+)?)n?/i);
      push('n', m[0]);
      i += m[0].length;
    } else if (/[A-Za-z_$]/.test(c)) {
      const m = code.slice(i).match(/^[\w$]+/);
      const word = m[0];
      const prev = code.slice(0, i).trimEnd().slice(-1);
      if (prev === '.') plain += word;
      else if (KEYWORDS.has(word)) push('k', word);
      else if (LITERALS.has(word)) push('l', word);
      else if (/^\s*\(/.test(code.slice(i + word.length))) push('f', word);
      else plain += word;
      i += word.length;
    } else {
      plain += c;
      i++;
    }
  }
  flush();
  return out;
}

// Returns one HTML string per source line, so callers can number lines.
// Tokens that span lines (block comments, template literals) are closed
// and reopened at each line break to keep every line well-formed.
export function highlightLines(code) {
  const lines = [''];
  for (const [type, text] of tokenize(code.replace(/\r\n?/g, '\n'))) {
    const parts = text.split('\n');
    parts.forEach((part, k) => {
      if (k > 0) lines.push('');
      if (!part) return;
      lines[lines.length - 1] += type
        ? `<span class="t-${type}">${esc(part)}</span>`
        : esc(part);
    });
  }
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}
