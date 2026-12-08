// Filter the script list and copy install URLs. The page works without this.
(() => {
  const input = document.getElementById('filter');
  const cards = [...document.querySelectorAll('.card')];
  const empty = document.getElementById('empty');
  const emptyQ = document.getElementById('empty-q');
  const toast = document.getElementById('toast');

  const filter = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const hit = !q || card.dataset.search.includes(q);
      card.hidden = !hit;
      if (hit) shown++;
    }
    empty.hidden = shown > 0;
    emptyQ.textContent = input.value.trim();
  };
  input.addEventListener('input', filter);

  document.addEventListener('keydown', (e) => {
    const typing = /^(input|textarea|select)$/i.test(e.target.tagName);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      input.focus();
    } else if (e.key === 'Escape' && e.target === input) {
      input.value = '';
      filter();
      input.blur();
    }
  });

  let timer;
  const say = (text) => {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 1800);
  };

  for (const btn of document.querySelectorAll('[data-copy]')) {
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
})();
