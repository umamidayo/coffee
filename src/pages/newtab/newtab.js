'use strict';
/* global Scenes */
(() => {
  const api = window.coffee;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    close: svg('<path d="M7 7l10 10M17 7L7 17"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    left: svg('<path d="M15 18l-6-6 6-6"/>'),
    right: svg('<path d="M9 18l6-6-6-6"/>'),
    down: svg('<path d="M6 9l6 6 6-6"/>', 'arrow'),
    picture: svg('<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M4 17l5-5 4 4 2.5-2.5L20 17"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    grid: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'),
    bell: svg('<path d="M12 3.5a6 6 0 0 0-6 6c0 5.5-2 7-2 7h16s-2-1.5-2-7a6 6 0 0 0-6-6z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>'),
  };

  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const systemH24 = !new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

  let d = null; // everything the page shows, from the main process (see newtab.js there)

  // ---------- clock ----------
  const h24 = () => (d && d.h24 !== null ? d.h24 : systemH24);
  function paintClock() {
    const now = new Date();
    const h = now.getHours();
    const min = String(now.getMinutes()).padStart(2, '0');
    $('clock').textContent = h24() ? `${String(h).padStart(2, '0')}:${min}` : `${h % 12 || 12}:${min}`;
    const part = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    $('greeting').textContent = `${part}${d && d.name ? `, ${d.name}` : ''} · ${day.format(now)}`;
  }
  function tick() {
    paintClock();
    if (d) { paintBackground(); renderReminders(); }
    // Wake exactly at the next minute boundary instead of polling.
    const now = new Date();
    setTimeout(tick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 20);
  }

  // A tab in a private window: an explanation instead of shortcuts (and nothing of yours shown).
  if (new URLSearchParams(location.search).has('private')) {
    document.body.classList.add('private');
    document.title = 'Private window';
    $('private-note').hidden = false;
    tick();
    return;
  }

  // ---------- background ----------
  const PLAIN = 'radial-gradient(80% 60% at 50% -10%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 70%), var(--surface)';
  const COLORS = {
    plain: ['Plain', PLAIN],
    warm: ['Warm glow', 'linear-gradient(150deg, #5a3524, #2a1b1c 60%, #1b1418)'],
    dusk: ['Dusk', 'linear-gradient(160deg, #3b3a63, #59405c 55%, #8a5550)'],
    green: ['Deep green', 'linear-gradient(160deg, #1f3b34, #16241f)'],
  };
  const STILL = { hills: 'Sunset hills', sea: 'Morning sea', night: 'Night hills' };
  const MOVING = { waves: 'Rolling waves', stars: 'Starry night', rain: 'Rain on the window', aurora: 'Northern lights', forest: 'Fireflies' };
  const thumb = (k) => (COLORS[k] ? COLORS[k][1] : `url(${Scenes.thumb(k)}) center / cover`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const moves = () => (d.move === null ? !calm.matches : d.move);

  function background() {
    if (!d.day) return d.bg;
    const h = new Date().getHours();
    return h >= 5 && h < 11 ? 'sea' : h >= 11 && h < 17 ? 'waves' : h >= 17 && h < 20 ? 'hills' : 'stars';
  }
  const ownMoves = () => !!d.own && (d.own.type === 'video' || /\.(gif|webp|avif)$/.test(d.own.file));
  const canMove = () => d.day || !!MOVING[d.bg] || (d.bg === 'own' && ownMoves());

  let bgKey = '';
  let stopScene = null;
  let ownError = '';
  function paintBackground() {
    const bg = background();
    const el = $('bg');
    el.style.setProperty('--dim', COLORS[bg] ? 0 : d.dim / 100);
    const key = `${bg}|${moves()}|${bg === 'own' ? d.own.v : ''}`;
    if (key === bgKey) return;
    bgKey = key;
    document.body.classList.toggle('pic', bg !== 'plain');
    if (stopScene) stopScene();
    stopScene = null;
    ownError = '';
    el.textContent = '';
    el.style.background = COLORS[bg] ? COLORS[bg][1] : '#17120e';
    if (COLORS[bg]) return;
    if (bg !== 'own') {
      const canvas = document.createElement('canvas');
      el.append(canvas);
      stopScene = Scenes.show(canvas, bg, moves());
      return;
    }
    const src = `/own-background?v=${d.own.v}`;
    const failed = () => {
      if (key !== bgKey) return;
      el.textContent = '';
      el.style.background = PLAIN;
      document.body.classList.remove('pic');
      ownError = `Coffee can't show that ${d.own.type === 'video' ? 'video' : 'picture'}. Try another one.`;
      renderPanel();
    };
    if (d.own.type === 'video') {
      const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src });
      v.onerror = failed;
      el.append(v);
      const play = () => { if (moves() && !document.hidden) v.play().catch(() => {}); else v.pause(); };
      document.addEventListener('visibilitychange', play);
      stopScene = () => { document.removeEventListener('visibilitychange', play); v.onerror = null; v.removeAttribute('src'); v.load(); };
      play();
      return;
    }
    const img = new Image();
    img.onerror = failed;
    img.onload = () => {
      if (key !== bgKey || !ownMoves() || moves()) return;
      // Movement is off: a GIF's first picture, held still.
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      img.replaceWith(c);
    };
    img.alt = '';
    img.src = src;
    el.append(img);
  }
  calm.addEventListener('change', () => { if (d) { paintBackground(); renderPanel(); } });

  // ---------- shortcuts ----------
  function tile(it, i) {
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = it.url;
    a.style.animationDelay = `${120 + i * 35}ms`;
    const face = document.createElement('div');
    face.className = 'face';
    const letter = () => {
      face.textContent = '';
      const s = document.createElement('span');
      s.className = 'letter';
      s.textContent = (it.title || host(it.url)).charAt(0).toUpperCase();
      face.appendChild(s);
    };
    if (it.favicon) {
      const img = document.createElement('img');
      img.src = it.favicon;
      img.alt = '';
      img.onerror = letter;
      face.appendChild(img);
    } else letter();
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = it.title || host(it.url);
    // Remove from the new tab page (doesn't touch history or bookmarks).
    const remove = document.createElement('button');
    remove.className = 'remove';
    remove.title = 'Remove';
    remove.setAttribute('aria-label', `Remove ${name.textContent}`);
    remove.innerHTML = ICON.close;
    remove.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (d.mode === 'mine') {
        api.send('newtab:remove-mine', { url: it.url });
        offerUndo('Shortcut removed', () => api.invoke('newtab:add-mine', { url: it.url, title: it.title }));
      } else api.send('newtab:hide', { url: it.url });
      a.classList.add('removing');
      a.addEventListener('animationend', () => { a.remove(); load(); }, { once: true });
    });
    a.append(remove, face, name);
    return a;
  }

  let shown = null; // what the tiles were last drawn from
  function renderTiles() {
    const box = $('tiles');
    box.classList.toggle('round', d.round);
    const key = d.show ? `${d.mode}|${d.shortcuts.map((s) => `${s.url} ${s.title}`).join('|')}` : '';
    if (key === shown) return;
    const before = new Set([...box.querySelectorAll('a')].map((a) => a.href));
    const first = shown === null;
    shown = key;
    box.textContent = '';
    if (!d.show) return;
    d.shortcuts.forEach((it, i) => {
      const t = tile(it, i);
      if (!first && before.has(t.href)) t.style.animation = 'none';
      box.append(t);
    });
    if (d.mode === 'mine') {
      const add = document.createElement('button');
      add.className = 'tile add';
      add.innerHTML = `<div class="face">${ICON.plus}</div><div class="name">Add</div>`;
      add.onclick = () => { adding = true; openPanel(); $('rows').querySelector('[data-row=shortcuts]').open = true; $('add-url').focus(); };
      if (!first) add.style.animation = 'none';
      box.append(add);
    }
  }

  // ---------- undo ----------
  let undoTimer = 0;
  function offerUndo(text, undo) {
    const el = $('undo');
    el.querySelector('span').textContent = text;
    el.hidden = false;
    el.querySelector('button').onclick = () => { el.hidden = true; undo(); };
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { el.hidden = true; }, 7000);
  }

  // ---------- notes ----------
  const NOTE_COLORS = ['#c89b6b', '#7fae8d', '#7f9fc9', '#c98291', '#a58cc9'];
  const PER_PAGE = 3;
  // Full addresses, and names that end like a website's ("shop.com/sale"), but not an email's.
  const LINK = /(?<![\w@.-])(?:https?:\/\/[^\s<>"]+|(?:[a-z0-9-]+\.)+(?:com|org|net|io|co|gov|edu|dev|app|tv|shop|store|info|ca|uk|au|de|fr|nl|eu|jp)(?![\w-]|\.\w)(?:[/?#][^\s<>"]*)?)/gi;

  /** A note's text with its web addresses as links. Null if it has none. */
  function linked(text) {
    const out = document.createDocumentFragment();
    let end = 0;
    for (const m of text.matchAll(LINK)) {
      const found = m[0].replace(/[.,;:!?'*]+$/, '').replace(/^([^(]*)\)+$/, '$1'); // the sentence's, not the link's
      let url;
      try { url = new URL(/^https?:/i.test(found) ? found : `https://${found}`); } catch { continue; }
      const a = document.createElement('a');
      a.href = url.href;
      a.title = url.href;
      const short = found.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
      a.textContent = short.length > 24 ? `${short.slice(0, 23)}…` : short;
      out.append(text.slice(end, m.index), a);
      end = m.index + found.length;
    }
    if (!end) return null;
    out.append(text.slice(end));
    return out;
  }

  let notePage = 0;
  const unsaved = new Map(); // note → timer
  function saveNote(n, now) {
    clearTimeout(unsaved.get(n));
    unsaved.delete(n);
    const send = () => { unsaved.delete(n); api.send('note:save', { id: n.id, t: n.t, c: n.c }); };
    if (now) send(); else unsaved.set(n, setTimeout(send, 300));
  }
  const saveAllNotes = () => { for (const n of [...unsaved.keys()]) saveNote(n, true); };
  addEventListener('pagehide', saveAllNotes);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveAllNotes(); });

  function noteCard(n, i) {
    const el = document.createElement('div');
    el.className = 'nt';
    el.style.setProperty('--c', NOTE_COLORS[n.c] || NOTE_COLORS[0]);
    el.innerHTML = `<textarea placeholder="Write a note or paste a link…" maxlength="4000" spellcheck="false" aria-label="Note ${i + 1}"></textarea><div class="links"></div>
      <button class="nx" title="Delete" aria-label="Delete note ${i + 1}">${ICON.close}</button><button class="nc" title="Change color" aria-label="Change the color of note ${i + 1}"></button>`;
    const text = el.querySelector('textarea');
    const view = el.querySelector('.links');
    // While it isn't being written, a note with links is shown with them clickable
    // (over the text box, which still takes every click that isn't on a link).
    const show = () => {
      const links = linked(n.t);
      el.classList.toggle('linked', !!links);
      view.replaceChildren(...(links ? [links] : []));
      view.scrollTop = text.scrollTop;
    };
    text.value = n.t;
    text.oninput = () => { n.t = text.value; saveNote(n); };
    text.onblur = show;
    text.onscroll = () => { view.scrollTop = text.scrollTop; };
    show();
    el.querySelector('.nc').onclick = () => { n.c = (n.c + 1) % NOTE_COLORS.length; el.style.setProperty('--c', NOTE_COLORS[n.c]); saveNote(n, true); };
    el.querySelector('.nx').onclick = () => {
      clearTimeout(unsaved.get(n));
      unsaved.delete(n);
      const at = d.notes.indexOf(n);
      d.notes = d.notes.filter((x) => x !== n);
      api.send('note:remove', { id: n.id });
      renderNotes();
      if (n.t.trim()) offerUndo('Note deleted', () => { d.notes.splice(at, 0, n); api.send('note:save', { ...n, at }); renderNotes(); });
    };
    return el;
  }

  function renderNotes({ focus = null, from = 0 } = {}) {
    const box = $('notes');
    box.hidden = !d.note;
    box.textContent = '';
    if (!d.note) return;
    const pages = Math.max(1, Math.ceil(d.notes.length / PER_PAGE));
    if (focus !== null) notePage = Math.floor(focus / PER_PAGE);
    notePage = Math.max(0, Math.min(notePage, pages - 1));
    if (d.notes.length) {
      const row = document.createElement('div');
      row.className = `nrow${from || focus !== null ? ' in' : ''}`;
      row.style.setProperty('--from', `${from * 40}px`);
      d.notes.forEach((n, i) => { if (Math.floor(i / PER_PAGE) === notePage) row.append(noteCard(n, i)); });
      box.append(row);
      if (focus !== null) row.lastChild.querySelector('textarea').focus();
    }
    const add = document.createElement('button');
    add.className = 'nadd';
    add.textContent = d.notes.length ? '+' : '+ New note';
    add.title = 'New note';
    add.setAttribute('aria-label', 'New note');
    add.onclick = () => {
      if (d.notes.length >= 60) return; // as many as Coffee keeps
      const n = { id: crypto.randomUUID(), t: '', c: d.notes.length % NOTE_COLORS.length };
      d.notes.push(n);
      saveNote(n, true);
      renderNotes({ focus: d.notes.length - 1 });
    };
    box.append(add);
    if (pages === 1) return;
    const nav = document.createElement('div');
    nav.className = 'npg';
    const go = (to, label, html, from, dot) => {
      const b = document.createElement('button');
      b.innerHTML = html;
      b.setAttribute('aria-label', label);
      if (dot) { b.className = 'dot'; b.setAttribute('aria-current', to === notePage); }
      b.onclick = () => { notePage = to; renderNotes({ from }); box.querySelector(`[aria-label="${label}"]`)?.focus({ focusVisible: false }); };
      nav.append(b);
    };
    go((notePage + pages - 1) % pages, 'Previous notes', ICON.left, -1);
    for (let i = 0; i < pages; i++) go(i, `Notes page ${i + 1} of ${pages}`, '', i < notePage ? -1 : 1, true);
    go((notePage + 1) % pages, 'More notes', ICON.right, 1);
    box.append(nav);
  }

  // ---------- reminders ----------
  let allReminders = false;
  function when(r) {
    const min = Math.ceil((r.at - Date.now()) / 60000);
    if (min < 60) return min <= 1 ? 'in a minute' : `in ${min} min`;
    const at = new Date(r.at);
    const time = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hourCycle: h24() ? 'h23' : 'h12' });
    const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    if (days === 0) return time;
    return `${days === 1 ? 'tomorrow' : at.toLocaleDateString([], days < 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' })} ${time}`;
  }
  function renderReminders() {
    const box = $('rem');
    box.hidden = !d.rem;
    if (!d.rem) return;
    const list = allReminders ? d.reminders : d.reminders.slice(0, 3);
    box.innerHTML = list.map((r, i) => {
      const repeat = { daily: 'daily', weekdays: 'weekdays' }[r.repeat] || '';
      // One about a page opens it: no need to wait for its time.
      const name = r.url
        ? `<a href="${esc(r.url)}" title="Open ${esc(host(r.url))}">${esc(r.text)} <small><u>${esc(host(r.url))}</u>${repeat ? ` · ${repeat}` : ''}</small></a>`
        : `<div title="${esc(r.text)}">${esc(r.text)} <small>${repeat}</small></div>`;
      return `<div class="ri">${ICON.bell}${name}<time>${esc(when(r))}</time><button data-i="${i}" title="Remove" aria-label="Remove ${esc(r.text)}">${ICON.close}</button></div>`;
    }).join('')
      + (d.reminders.length > 3 ? `<button data-all>${allReminders ? 'Show fewer' : `Show all ${d.reminders.length}`}</button>` : '')
      + '<button data-new>+ New reminder</button>';
    for (const b of box.querySelectorAll('[data-i]')) {
      b.onclick = () => {
        const r = list[b.dataset.i];
        api.send('reminder:remove', { id: r.id });
        offerUndo('Reminder removed', () => api.send('reminder:add', r));
      };
    }
    box.querySelector('[data-new]').onclick = () => api.send('reminder:new');
    const all = box.querySelector('[data-all]');
    if (all) all.onclick = () => { allReminders = !allReminders; renderReminders(); };
  }

  // ---------- customize ----------
  const ORIGINAL = { bg: 'plain', dim: 20, day: false, clock: true, font: 'light', greet: true, search: false, show: true, count: 8, round: false, note: false };
  const LOOKS = {
    simple: ['Simple', 'plain', {}],
    cozy: ['Cozy', 'hills', { bg: 'hills', font: 'serif', search: true, count: 4, round: true }],
    focus: ['Focus', 'warm', { bg: 'warm', show: false, note: true }],
  };
  let adding = false; // the "add a shortcut" form is open
  let addError = '';

  const toggle = (k, label, on = d[k]) => `<div class="r"><span>${label}</span><button class="sw" role="switch" aria-checked="${on}" aria-label="${label}" data-t="${k}"></button></div>`;
  const choose = (k, label, list, now = d[k]) => `<div class="r"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${list.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(now) === v}">${t}</button>`).join('')}</div></div>`;

  function renderPanel() {
    if ($('panel').hidden) return;
    const rows = $('rows');
    const open = new Set([...rows.querySelectorAll('details[open]')].map((x) => x.dataset.row));
    // Drawn again after every change: keep the keyboard where it was.
    const at = document.activeElement;
    const ring = at.matches(':focus-visible');
    const spot = !$('panel').contains(at) ? '' : at.dataset.t ? `[data-t="${at.dataset.t}"]` : at.dataset.k ? `[data-k="${at.dataset.k}"][data-v="${at.dataset.v}"]`
      : at.dataset.look ? `[data-look="${at.dataset.look}"]` : at.id ? `#${at.id}` : at.tagName === 'SUMMARY' ? `[data-row="${at.parentNode.dataset.row}"] summary` : '';

    $('looks').innerHTML = Object.entries(LOOKS).map(([k, [name, bg]]) => `<button class="look" data-look="${k}" aria-pressed="${d.look === k}"><i style="background:${thumb(bg)}"></i>${name}</button>`).join('');
    const row = (id, icon, name, now, body) => `<details data-row="${id}"${open.has(id) ? ' open' : ''}><summary>${icon}<div><b>${name}</b><span>${esc(now)}</span></div>${ICON.down}</summary><div class="in">${body}</div></details>`;
    const swatches = (list, cls = '') => `<div class="bgs">${list.map(([k, name]) => `<button class="${cls}" data-k="bg" data-v="${k}" title="${name}" aria-label="${name}" aria-pressed="${!d.day && d.bg === k}" style="background:${thumb(k)}"></button>`).join('')}</div>`;
    const bgName = d.day ? 'Changes with the day' : d.bg === 'own' ? `Your ${d.own.type === 'video' ? 'video' : 'picture'}` : COLORS[d.bg] ? COLORS[d.bg][0] : STILL[d.bg] || MOVING[d.bg];
    const listed = (...names) => names.filter(Boolean).join(', ');

    rows.innerHTML = row('background', ICON.picture, 'Background', bgName, `
        <div class="sub">Still</div>${swatches([...Object.entries(COLORS).map(([k, v]) => [k, v[0]]), ...Object.entries(STILL)])}
        <div class="sub">Moving</div>${swatches(Object.entries(MOVING), 'mv')}
        <button class="wide" id="choose">Use my own picture or video…</button>
        <div class="bad" role="alert">${esc(ownError)}</div>
        ${d.own && d.bg !== 'own' ? '<button class="wide" data-k="bg" data-v="own">Use my last one again</button>' : ''}
        ${toggle('day', 'Change with the time of day')}
        ${canMove() ? toggle('move', 'Movement', moves()) : ''}
        ${d.day || !COLORS[d.bg] ? `<label class="r"><span>Darken</span><input type="range" id="dim" min="0" max="70" value="${d.dim}"></label>` : ''}`)
      + row('clock', ICON.clock, 'Clock and greeting', listed(d.clock && 'Clock', d.greet && 'Greeting') || 'Hidden', `
        ${toggle('clock', 'Clock')}
        ${d.clock ? choose('font', 'Style', [['light', 'Light'], ['bold', 'Bold'], ['serif', 'Classic']]) + choose('h24', 'Hours', [['false', '12'], ['true', '24']], h24()) : ''}
        ${toggle('greet', 'Greeting and date')}
        ${d.greet ? `<label class="r"><span>Your name</span><input class="f" id="name" maxlength="30" placeholder="Optional" autocomplete="off" spellcheck="false" value="${esc(d.name)}"></label>` : ''}`)
      + row('shortcuts', ICON.grid, 'Shortcuts', !d.show ? 'Hidden' : d.mode === 'mine' ? 'Your own' : 'Sites you visit most', `
        ${toggle('show', 'Show shortcuts')}
        ${d.show ? `${choose('mode', 'Show', [['auto', 'Most visited'], ['mine', 'My own']])}
          ${d.mode === 'auto' ? choose('count', 'How many', [['4', '4'], ['8', '8']]) : ''}
          ${choose('round', 'Shape', [['false', 'Square'], ['true', 'Round']])}
          ${d.mode === 'mine' ? (adding ? `<form id="add"><input class="f" name="url" id="add-url" placeholder="Address, like example.com" aria-label="Address" required autocomplete="off" spellcheck="false"><input class="f" name="title" id="add-title" placeholder="Name (optional)" aria-label="Name" maxlength="40" autocomplete="off"><div class="bad" role="alert">${esc(addError)}</div><button class="wide">Add shortcut</button></form>` : '<button class="wide" id="add-open">Add a shortcut</button>') : ''}` : ''}`)
      + row('extras', ICON.plus, 'Extras', listed(d.search && 'Search box', d.note && 'Notes', d.rem && 'Reminders') || 'None', `
        ${toggle('search', 'Search box')}${toggle('note', 'Quick notes')}${toggle('rem', 'Reminders')}`);
    if (spot) $('panel').querySelector(spot)?.focus({ focusVisible: ring, preventScroll: true });
  }

  function openPanel() {
    $('panel').hidden = false;
    renderPanel();
    void $('panel').offsetWidth; // so it slides in the first time too
    document.body.classList.add('open');
  }
  function closePanel() {
    document.body.classList.remove('open');
    adding = false;
    $('edit').focus({ focusVisible: false });
  }

  async function change(patch) {
    Object.assign(d, patch);
    render();
    const next = await api.invoke('newtab:set', patch);
    if (next) update(next);
  }

  $('edit').onclick = openPanel;
  $('done').onclick = closePanel;
  // Back to how it came. Your name, shortcuts, notes and reminders are kept.
  $('reset').onclick = () => change({ ...ORIGINAL, look: 'simple', mode: 'auto', h24: null, move: null, rem: d.reminders.length > 0 });
  $('panel').addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { t, k, v, look } = b.dataset;
    if (look) change({ ...ORIGINAL, ...LOOKS[look][2], look });
    else if (t === 'move') change({ move: !moves() });
    else if (t) change({ [t]: !d[t], look: '' });
    else if (k) change({ [k]: v === 'true' ? true : v === 'false' ? false : k === 'count' ? Number(v) : v, look: '', ...(k === 'bg' ? { day: false } : {}) });
    else if (b.id === 'add-open') { adding = true; addError = ''; renderPanel(); $('add-url').focus(); }
    else if (b.id === 'choose') {
      const r = await api.invoke('newtab:choose-background');
      if (r && r.error) { ownError = r.error; renderPanel(); }
    }
  });
  $('panel').addEventListener('input', (e) => {
    if (e.target.id === 'dim') { d.dim = Number(e.target.value); paintBackground(); }
    if (e.target.id === 'name') { d.name = e.target.value.trim(); paintClock(); }
  });
  $('panel').addEventListener('change', (e) => {
    if (e.target.id === 'dim') change({ dim: Number(e.target.value) });
    if (e.target.id === 'name') change({ name: e.target.value });
  });
  $('panel').addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = $('add-url').value;
    const title = $('add-title').value;
    const r = await api.invoke('newtab:add-mine', { url, title });
    addError = (r && r.error) || '';
    adding = !!addError;
    document.activeElement.blur(); // so the panel may be drawn again
    await load();
    if (addError) { $('add-url').value = url; $('add-title').value = title; $('add-url').focus(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('open')) closePanel(); });
  $('search').onsubmit = (e) => { e.preventDefault(); if ($('q').value.trim()) api.send('nav:go', { url: $('q').value }); };

  // ---------- everything ----------
  function render() {
    const at = document.activeElement;
    paintBackground();
    paintClock();
    $('clock').hidden = !d.clock;
    $('clock').className = `clock f-${d.font}`;
    $('greeting').hidden = !d.greet;
    $('search').hidden = !d.search;
    renderTiles();
    // Never draw over a note being written, or a name or address being typed.
    if (!d.note || at.tagName !== 'TEXTAREA') renderNotes();
    renderReminders();
    if (!at.matches('#rows input:not([type=range])')) renderPanel();
  }
  function update(next) {
    // Text not saved yet, or being written, is newer than what came in.
    if (d && (unsaved.size || document.activeElement.tagName === 'TEXTAREA')) next.notes = d.notes;
    d = next;
    render();
  }
  async function load() {
    const next = await api.invoke('newtab:data');
    if (next) update(next);
  }

  api.on('newtab', update);
  // Pick up new shortcuts when you come back to this tab.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  tick();
  load().then(() => {
    $('edit').hidden = false;
    if (new URLSearchParams(location.search).has('customize')) openPanel();
  });
})();
