// Filters, sorting, source previews and copy buttons. The site works
// without this: every card links to its own page.
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // ---------- Toast + copy ----------
  const toast = $('#toast');
  let toastTimer;
  const say = (text) => {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  };
  for (const btn of $$('[data-copy]')) {
    btn.hidden = !navigator.clipboard;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        say('Install URL copied');
      } catch {
        say('Could not copy. Long-press Install instead.');
      }
    });
  }

  // ---------- Source previews: fetched the first time they open ----------
  for (const peek of $$('details.peek')) {
    peek.addEventListener('toggle', async () => {
      if (!peek.open || peek.dataset.loaded) return;
      peek.dataset.loaded = '1';
      const body = $('.peek-body', peek);
      const fallback = body.innerHTML;
      body.innerHTML = '<p class="peek-msg">Loading…</p>';
      try {
        const res = await fetch(peek.dataset.src);
        if (!res.ok) throw new Error(String(res.status));
        body.innerHTML = await res.text();
      } catch {
        body.innerHTML = fallback;
        peek.dataset.loaded = '';
      }
    });
  }

  // ---------- Filters and sorting (home page only) ----------
  const list = $('#cards');
  if (!list) return;
  const input = $('#filter');
  const sort = $('#sort');
  const tags = $$('.tag');
  const empty = $('#empty');
  const count = $('#count');
  const cards = $$('.card', list);

  const state = { q: '', tag: '', sort: 'name' };
  const params = new URLSearchParams(location.search);
  state.q = params.get('q') ?? '';
  state.tag = params.get('tag') ?? '';
  if ([...sort.options].some((o) => o.value === params.get('sort')))
    state.sort = params.get('sort');
  if (!tags.some((t) => t.dataset.tag === state.tag)) state.tag = '';

  const sorters = {
    name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
    updated: (a, b) =>
      b.dataset.updated.localeCompare(a.dataset.updated) || sorters.name(a, b),
    size: (a, b) => a.dataset.size - b.dataset.size,
  };

  const render = () => {
    const q = state.q.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const hit =
        (!q || card.dataset.search.includes(q)) &&
        (!state.tag || card.dataset.tags.split('|').includes(state.tag));
      card.hidden = !hit;
      if (hit) shown++;
    }
    list.append(...[...cards].sort(sorters[state.sort]));
    for (const t of tags)
      t.setAttribute('aria-pressed', String(t.dataset.tag === state.tag));
    empty.hidden = shown > 0;
    count.textContent =
      shown === cards.length
        ? String(cards.length)
        : `${shown} of ${cards.length}`;

    // Keep the view in the URL so it can be shared.
    const next = new URLSearchParams();
    if (state.q) next.set('q', state.q);
    if (state.tag) next.set('tag', state.tag);
    if (state.sort !== 'name') next.set('sort', state.sort);
    const qs = next.toString();
    history.replaceState(
      null,
      '',
      (qs ? `?${qs}` : location.pathname) + location.hash,
    );
  };

  input.value = state.q;
  sort.value = state.sort;
  input.addEventListener('input', () => {
    state.q = input.value;
    render();
  });
  sort.addEventListener('change', () => {
    state.sort = sort.value;
    render();
  });
  for (const t of tags) {
    t.addEventListener('click', () => {
      state.tag = t.dataset.tag;
      render();
    });
  }
  $('#reset').addEventListener('click', () => {
    state.q = '';
    state.tag = '';
    input.value = '';
    render();
  });

  document.addEventListener('keydown', (e) => {
    const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      input.focus();
    } else if (e.key === 'Escape' && e.target === input) {
      input.value = '';
      state.q = '';
      render();
      input.blur();
    }
  });

  render();
})();
