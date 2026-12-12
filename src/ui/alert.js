'use strict';
/* global Icons, playSound */
// The reminder card: what it was about, and what to do now.
(() => {
  const api = window.coffee;
  const box = document.getElementById('cards');
  const SHOWN = 3; // the rest wait their turn
  const cards = new Map(); // reminder id → card

  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const when = (t) => new Date(t).toLocaleString([], {
    ...(new Date(t).toDateString() === new Date().toDateString() ? {} : { weekday: 'short' }), hour: 'numeric', minute: '2-digit',
  });

  function card(r) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<div class="top"><div class="bell" aria-hidden="true">${Icons.bell}</div><div><b></b><p></p></div></div><div class="acts"></div>`;
    el.querySelector('b').textContent = r.text;
    el.querySelector('p').textContent = [
      r.late ? `You missed this at ${when(r.at)}` : '',
      host(r.url),
      r.opened ? 'opened in a new tab' : '',
    ].filter(Boolean).join(' · ') || "It's time";
    const button = (label, act, main) => {
      const b = document.createElement('button');
      b.textContent = label;
      if (main) b.className = 'pri';
      b.onclick = () => { el.classList.add('out'); setTimeout(() => api.send('alert:act', { id: r.id, act }), 200); };
      el.querySelector('.acts').append(b);
    };
    const page = r.url && !r.opened;
    if (page) button('Open page', 'open', true);
    else button('Done', 'done', true);
    button('In 5 min', 'snooze');
    if (page) button('Done', 'done');
    return el;
  }

  api.on('alerts', (list) => {
    const ids = new Set(list.map((r) => r.id));
    for (const [id, el] of cards) if (!ids.has(id)) { el.remove(); cards.delete(id); }
    const fresh = list.slice(0, SHOWN).filter((r) => !cards.has(r.id));
    for (const r of fresh) { const el = card(r); cards.set(r.id, el); box.append(el); }
    box.querySelector('.more')?.remove();
    if (list.length > SHOWN) box.insertAdjacentHTML('beforeend', `<div class="more">${list.length - SHOWN} more</div>`);
    // One sound, however many ring together.
    const loud = fresh.find((r) => r.sound !== 'none');
    if (loud) playSound(loud.sound);
    api.send('alert:size', { height: box.offsetHeight });
  });
})();
