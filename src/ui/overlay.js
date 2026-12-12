'use strict';
/* global Icons, playSound */
// Renders every popup. Main decides the view's bounds; we fill it.
(() => {
  const api = window.coffee;
  const root = document.getElementById('root');
  let current = null; // { type, data }
  let keyHandler = null;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (payload) => api.send('overlay:pick', payload);
  const close = () => api.send('overlay:close');

  function panel(cls, instant) {
    root.textContent = '';
    const p = document.createElement('div');
    p.className = `panel ${cls}${instant ? ' instant' : ''}`;
    root.appendChild(p);
    return p;
  }

  // ---------- menu ----------
  function renderMenu(data, reopen) {
    // Reopened in place (e.g. after a zoom step): no slide-in again.
    const p = panel('menu', reopen);
    let sel = -1;
    const rows = [];
    let kids = null; // the unfolded row's own items, on a panel of their own
    data.items.forEach((it, i) => {
      if (!it.kid) kids = null;
      if (it.sep) { p.insertAdjacentHTML('beforeend', '<div class="msep"></div>'); return; }
      if (it.zoom) { p.appendChild(zoomRow(it, i)); return; }
      if (it.buttons) { p.appendChild(buttonRow(it, i)); return; }
      const r = document.createElement('div');
      r.className = `mi${it.disabled ? ' disabled' : ''}${it.checked ? ' checked' : ''}${it.fold === 'open' ? ' open' : ''}`;
      // A tick for on/off items, otherwise the item's icon.
      const lead = it.checked ? Icons.check : (it.icon && Icons[it.icon]) || '';
      r.innerHTML = `<span class="check">${lead}</span><span class="label">${esc(it.label)}</span>${it.accel ? `<span class="accel">${esc(it.accel)}</span>` : ''}${it.fold ? `<span class="fold">${Icons.down}</span>` : ''}`;
      r.addEventListener('mouseenter', () => setSel(rows.indexOf(entry)));
      r.addEventListener('mouseup', (e) => { if (e.button !== 1 && !it.disabled) pick({ index: i, keepOpen: !!it.fold }); });
      const entry = { r, i, it };
      rows.push(entry);
      if (it.kid && !kids) { kids = document.createElement('div'); kids.className = 'mkids'; p.appendChild(kids); }
      (kids || p).appendChild(r);
    });
    if (data.selected >= 0) setSel(rows.findIndex((x) => x.i === data.selected)); // just folded or unfolded
    function setSel(n) {
      if (sel >= 0 && rows[sel]) rows[sel].r.classList.remove('sel');
      sel = n;
      if (sel >= 0 && rows[sel]) rows[sel].r.classList.add('sel');
    }
    keyHandler = (e) => {
      const enabled = rows.map((x, k) => (x.it.disabled ? -1 : k)).filter((k) => k >= 0);
      if (!enabled.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const pos = enabled.indexOf(sel);
        const next = e.key === 'ArrowDown'
          ? enabled[(pos + 1) % enabled.length]
          : enabled[(pos - 1 + enabled.length) % enabled.length];
        setSel(pos < 0 && e.key === 'ArrowUp' ? enabled[enabled.length - 1] : next);
      } else if (e.key === 'Enter' && sel >= 0) {
        e.preventDefault();
        pick({ index: rows[sel].i, keepOpen: !!rows[sel].it.fold });
      }
    };
  }

  /** A row of icon buttons (Back, Forward, Reload, Bookmark). */
  function buttonRow(it, i) {
    const r = document.createElement('div');
    r.className = 'mi mbtns';
    it.buttons.forEach((b, n) => {
      const x = document.createElement('button');
      x.innerHTML = Icons[b.icon];
      x.title = b.title;
      x.setAttribute('aria-label', b.title);
      x.disabled = b.disabled;
      x.addEventListener('mouseup', (e) => { if (e.button === 0) pick({ index: i, button: n }); });
      r.appendChild(x);
    });
    return r;
  }

  /** "Zoom  − 100% +  ⛶": the steps keep the menu open; full screen closes it. */
  function zoomRow(it, i) {
    const r = document.createElement('div');
    r.className = 'mi mzoom';
    r.innerHTML = `<span class="check">${Icons.zoom}</span><span class="label">Zoom</span>
      <button class="zb" data-a="out" title="Zoom out (Ctrl+-)">${Icons.minus}</button>
      <button class="zv" data-a="reset" title="Reset to 100% (Ctrl+0)">${esc(it.zoom.value)}%</button>
      <button class="zb" data-a="in" title="Zoom in (Ctrl++)">${Icons.plus}</button>
      <span class="zsep"></span>
      <button class="zb" data-a="fullscreen" title="Full screen (F11)">${it.zoom.fullscreen ? Icons.restore : Icons.fullscreen}</button>`;
    for (const b of r.querySelectorAll('button')) {
      b.addEventListener('mouseup', (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const action = b.dataset.a;
        pick({ index: i, action, keepOpen: action !== 'fullscreen' });
      });
    }
    return r;
  }

  // ---------- omnibox suggestions ----------
  const kindIcon = { search: Icons.search, url: Icons.globe, bookmark: Icons.starFilled, history: Icons.history, tab: Icons.swap };
  function renderSuggest(data, reopen) {
    const p = panel('suggest', reopen);
    data.items.forEach((it, i) => {
      const r = document.createElement('div');
      r.className = `si${i === data.selected ? ' sel' : ''}`;
      if (reopen) r.style.animation = 'none';
      else r.style.animationDelay = `${i * 14}ms`;
      const icon = it.favicon && it.kind !== 'search'
        ? `<img src="${encodeURI(it.favicon)}" alt="">`
        : kindIcon[it.kind] || Icons.globe;
      r.innerHTML = `<span class="ic">${icon}</span><span class="t">${esc(it.title)}</span><span class="s">${esc(it.sub)}</span>`;
      if (it.kind === 'tab') r.classList.add('si-tab');
      const img = r.querySelector('img');
      if (img) img.onerror = () => { img.outerHTML = kindIcon[it.kind] || Icons.globe; };
      // mousedown, not click: the omnibox blurs as soon as focus moves here.
      r.addEventListener('mousedown', (e) => { e.preventDefault(); pick({ url: it.url, newTab: e.button === 1, tab: it.tab }); });
      p.appendChild(r);
    });
  }

  // ---------- find in page: all matches ----------
  // Every match with the words around it, grouped under the heading it sits
  // in. Click one to jump there; the current match follows Enter / arrows.
  let fl = null; // { rows, list, head, data }
  function renderFindList(data, reopen) {
    const p = panel('findlist', reopen);
    p.innerHTML = '<div class="fl-head"></div><div class="fl-list"></div>';
    fl = { rows: [], list: p.lastChild, head: p.firstChild, data };
    if (!data.items.length) fl.list.innerHTML = '<div class="fl-empty">No matches</div>';
    let section = null;
    data.items.forEach((it, i) => {
      if (it.section !== section) {
        section = it.section;
        const n = data.items.filter((x) => x.section === section).length;
        fl.list.insertAdjacentHTML('beforeend', `<div class="fl-sec"><span>${esc(section || 'Top of page')}</span><b>${n}</b></div>`);
      }
      const r = document.createElement('div');
      r.className = 'fl-row';
      r.innerHTML = `<span class="fl-n">${i + 1}</span><span class="fl-t"><span class="fl-pre"><bdi dir="ltr">${esc(it.pre.replace(/ $/, ' '))}</bdi></span><mark>${esc(it.hit)}</mark><span class="fl-post">${esc(it.post)}</span></span>`;
      // mousedown, not click: keeps typing in the find box (see renderSuggest).
      r.addEventListener('mousedown', (e) => { e.preventDefault(); if (e.button === 0) pick({ index: i, keepOpen: true }); });
      fl.rows.push(r);
      fl.list.appendChild(r);
    });
    setFindActive(data.active, data.matches);
  }
  function setFindActive(active, matches) {
    if (!fl) return;
    if (matches !== undefined) fl.data.matches = matches;
    const total = fl.data.matches ?? fl.data.items.length;
    const more = total > fl.data.items.length ? ` · showing the first ${fl.data.items.length}` : '';
    fl.head.textContent = `${total} match${total === 1 ? '' : 'es'}${more}`;
    fl.rows.forEach((r, i) => r.classList.toggle('sel', i === active - 1));
    const cur = fl.rows[active - 1];
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  // ---------- tab search (Ctrl+Shift+A) ----------
  // Every open tab, most recently used first. Type to filter; Enter or click
  // switches to it; the × (or middle-click, or Shift+Delete) closes it.
  let tsr = null; // { items, sel, list, input }
  function tabSearchMatches() {
    const words = tsr.input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return tsr.items;
    return tsr.items.filter((t) => {
      const hay = `${t.title} ${t.url.replace(/^https?:\/\/(www\.)?/, '')} ${t.win}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }
  function renderTabSearchList() {
    const shown = tabSearchMatches();
    tsr.shown = shown;
    tsr.sel = Math.max(0, Math.min(tsr.sel, shown.length - 1));
    const list = tsr.list;
    list.textContent = '';
    if (!shown.length) {
      list.innerHTML = '<div class="tsr-empty">No open tabs match</div>';
      return;
    }
    shown.forEach((t, i) => {
      const r = document.createElement('div');
      r.className = `tsr-row${i === tsr.sel ? ' sel' : ''}${t.active ? ' current' : ''}`;
      let host = '';
      try { host = t.url ? new URL(t.url).host.replace(/^www\./, '') : ''; } catch { host = t.url; }
      const icon = t.favicon ? `<img src="${encodeURI(t.favicon)}" alt="">` : t.newtab ? Icons.sparkle : Icons.globe;
      const notes = [
        t.active ? 'Current tab' : '',
        t.audible ? 'Playing audio' : t.muted ? 'Muted' : '',
        t.private ? 'Private' : '',
        t.win ? `Window: ${t.win}` : '',
      ].filter(Boolean);
      r.innerHTML = `<span class="ic">${icon}</span><span class="tx"><span class="t"></span><span class="s"></span></span>`
        + `<button class="x" title="Close tab">${Icons.close}</button>`;
      r.querySelector('.t').textContent = t.title || 'New Tab';
      r.querySelector('.s').textContent = [host, ...notes].filter(Boolean).join(' · ');
      const img = r.querySelector('img');
      if (img) img.onerror = () => { img.outerHTML = Icons.globe; };
      r.addEventListener('mousemove', () => { if (tsr.sel !== i) { tsr.sel = i; markSel(); } });
      r.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (e.target.closest('.x') || e.button === 1) pick({ close: t.id, keepOpen: true });
        else if (e.button === 0) pick({ id: t.id });
      });
      list.appendChild(r);
    });
  }
  function markSel() {
    [...tsr.list.querySelectorAll('.tsr-row')].forEach((r, i) => r.classList.toggle('sel', i === tsr.sel));
    const r = tsr.list.children[tsr.sel];
    if (r) r.scrollIntoView({ block: 'nearest' });
  }
  function renderTabSearch(data) {
    const p = panel('tabsearch');
    p.innerHTML = `<div class="tsr-head"><span class="ic">${Icons.search}</span><input class="tsr-input" placeholder="Search open tabs" spellcheck="false"><span class="tsr-key">Ctrl+Shift+A</span></div><div class="tsr-list"></div>`;
    tsr = { items: data.items, sel: 0, list: p.querySelector('.tsr-list'), input: p.querySelector('.tsr-input') };
    // Start on the tab you were on before this one, so Enter flips back to it.
    if (tsr.items.length > 1 && tsr.items[0].active) tsr.sel = 1;
    tsr.input.addEventListener('input', () => { tsr.sel = 0; renderTabSearchList(); });
    tsr.input.addEventListener('keydown', (e) => {
      const n = tsr.shown.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (n) { tsr.sel = (tsr.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; markSel(); }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (tsr.shown[tsr.sel]) pick({ id: tsr.shown[tsr.sel].id });
      } else if (e.key === 'Delete' && e.shiftKey) {
        e.preventDefault();
        if (tsr.shown[tsr.sel]) pick({ close: tsr.shown[tsr.sel].id, keepOpen: true });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });
    renderTabSearchList();
    requestAnimationFrame(() => tsr.input.focus());
  }

  // ---------- downloads ----------
  const fmtBytes = (n) => {
    if (!n || n < 0) return '0 B';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
    return `${(n / 1024 ** i).toFixed(i < 2 ? 0 : 1)} ${u[i]}`;
  };
  const fmtTime = (s) => (s < 60 ? `${Math.ceil(s)}s` : s < 3600 ? `${Math.ceil(s / 60)} min` : `${(s / 3600).toFixed(1)} h`);

  function dlStatus(d) {
    if (d.state === 'progressing') {
      if (d.paused) return `Paused · ${fmtBytes(d.received)}${d.total ? ` of ${fmtBytes(d.total)}` : ''}`;
      const left = d.total && d.speed > 0 ? ` · ${fmtTime((d.total - d.received) / d.speed)} left` : '';
      return `${fmtBytes(d.received)}${d.total ? ` of ${fmtBytes(d.total)}` : ''}${d.speed ? ` · ${fmtBytes(d.speed)}/s` : ''}${left}`;
    }
    if (d.state === 'completed') return `${fmtBytes(d.total || d.received)} · ${new URL(d.url).hostname.replace(/^www\./, '')}`;
    if (d.state === 'cancelled') return 'Cancelled';
    return 'Failed';
  }

  const DL_TYPES = { image: 'Images', music: 'Music', video: 'Videos', document: 'Documents', archive: 'Compressed', program: 'Programs' };
  const DL_ICONS = { ...Object.fromEntries(Object.keys(DL_TYPES).map((t) => [t, Icons[t]])), program: Icons.window };
  let dl = null; // the open full list: { open: Map(group -> bool), q, type, find, ask }

  const act = (a, title, icon) => `<button class="act" data-a="${a}" title="${title}" aria-label="${title}">${icon}</button>`;

  function dlRow(d, i, animate) {
    const r = document.createElement('div');
    const failed = d.state === 'cancelled' || d.state === 'interrupted';
    r.className = `dl ${d.state}${failed ? ' failed' : ''}`;
    if (!animate) r.style.animation = 'none';
    else r.style.animationDelay = `${i * 25}ms`;
    let acts = '';
    if (d.state === 'progressing') acts = act(d.paused ? 'resume' : 'pause', d.paused ? 'Resume' : 'Pause', d.paused ? Icons.play : Icons.pause) + act('cancel', 'Cancel', Icons.close);
    else acts = (d.state === 'completed' ? act('show', 'Show in folder', Icons.folder) : '') + act('remove', 'Remove from list', Icons.close);
    const retry = failed && /^https?:/i.test(d.url) ? '<button class="dl-retry" data-a="retry">Try again</button>' : '';
    const bar = d.state === 'progressing' ? `<div class="bar${d.total ? '' : ' ind'}"><i></i></div>` : '';
    r.innerHTML = `<div class="fi">${DL_ICONS[d.type] || Icons.file}</div>`
      + `<div class="meta"><div class="name" title="${esc(d.filename)}">${esc(d.filename)}</div><div class="status"></div>${bar}</div>`
      + `${retry}<div class="acts">${acts}</div>`;
    if (d.state === 'completed') {
      // Main starts a native drag so the file can be dropped into Explorer or another app.
      r.draggable = true;
      r.ondragstart = (e) => { e.preventDefault(); api.send('downloads:drag', { id: d.id }); };
    }
    r.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      if (a) api.send('downloads:action', { id: d.id, what: a.dataset.a });
      else if (d.state === 'completed') api.send('downloads:action', { id: d.id, what: 'open' });
    });
    return r;
  }

  function dlGroup(name, count, open, locked) {
    const h = document.createElement('button');
    h.className = 'dl-group';
    h.setAttribute('aria-expanded', open);
    h.innerHTML = `<span></span>${locked ? '' : Icons.down}`;
    h.firstChild.textContent = open ? name : `${name} · ${count} ${count === 1 ? 'file' : 'files'}`;
    if (!locked) h.onclick = () => { dl.open.set(name, !open); fillDownloads(); };
    return h;
  }

  /** Fill the list, keeping rows that only moved along (so progress can't swallow a click). */
  function fillDownloads(animate = false) {
    const list = root.querySelector('.dl-list');
    const { items, recent } = current.data;
    const old = new Map([...list.children].map((n) => [n.key, n]));
    const nodes = [];
    const put = (key, make) => {
      const n = old.get(key) || make();
      n.key = key;
      nodes.push(n);
      return n;
    };
    const row = (d) => {
      const n = put(['row', d.id, d.state, d.paused, d.filename, !!d.total].join('|'), () => dlRow(d, nodes.length, animate));
      n.querySelector('.status').textContent = dlStatus(d);
      const bar = n.querySelector('.bar i');
      if (bar) bar.style.transform = `scaleX(${d.total ? d.received / d.total : 1})`;
    };
    if (recent) items.forEach(row);
    else {
      const q = dl.q.trim().toLowerCase();
      const looking = !!(q || dl.type);
      const hits = items.filter((d) => (!dl.type || d.type === dl.type) && (!q || `${d.filename} ${d.state === 'completed' ? dlStatus(d) : ''}`.toLowerCase().includes(q)));
      const groups = ['Downloading', 'Today', 'Yesterday', 'Earlier'].map((g) => [g, hits.filter((d) => d.group === g)]).filter(([, l]) => l.length);
      groups.forEach(([name, l], i) => {
        // New downloads are in view; older ones wait behind their day, unless there's nothing newer.
        const open = looking || (dl.open.get(name) ?? (name === 'Downloading' || name === 'Today' || i === 0));
        put(['group', name, open, looking, open || l.length].join('|'), () => dlGroup(name, l.length, open, looking));
        if (open) l.forEach(row);
      });
      if (!nodes.length) put('none', () => Object.assign(document.createElement('div'), { className: 'dl-none', textContent: 'No downloads match' }));
    }
    if (nodes.length !== list.children.length || nodes.some((n, i) => n !== list.children[i])) list.replaceChildren(...nodes);
  }

  /** The search box with its type filters, or the question before clearing, above the list. */
  function dlTools(p) {
    const box = p.querySelector('.dl-tools');
    box.replaceChildren();
    for (const [sel, on] of [['[data-find]', dl.find], ['[data-clear]', dl.ask]]) p.querySelector(sel).setAttribute('aria-pressed', on);
    if (dl.ask) {
      box.innerHTML = `<div class="dl-ask"><b>Clear this list?</b><p>Your files stay on your computer.</p>
        <div class="row"><button class="btn">Cancel</button><button class="btn danger">Clear</button></div></div>`;
      const [no, yes] = box.querySelectorAll('.btn');
      no.onclick = () => { dl.ask = false; dlTools(p); };
      yes.onclick = () => { dl.ask = false; dlTools(p); api.send('downloads:action', { what: 'clear' }); };
      no.focus();
    } else if (dl.find) {
      box.innerHTML = '<input class="field" placeholder="Search downloads" aria-label="Search downloads" spellcheck="false"><div class="dl-types"></div>';
      const input = box.firstChild;
      input.oninput = () => { dl.q = input.value; fillDownloads(); };
      for (const t of Object.keys(DL_TYPES).filter((x) => current.data.items.some((d) => d.type === x))) {
        const b = Object.assign(document.createElement('button'), { textContent: DL_TYPES[t] });
        b.setAttribute('aria-pressed', false);
        b.onclick = () => {
          dl.type = dl.type === t ? '' : t;
          for (const c of b.parentNode.children) c.setAttribute('aria-pressed', c === b && !!dl.type);
          fillDownloads();
        };
        box.lastChild.appendChild(b);
      }
      input.focus();
    }
  }

  function renderDownloads(data, update) {
    const count = (...states) => data.items.filter((d) => states.includes(d.state)).length;
    const n = data.items.length;
    const title = !data.recent ? 'Downloads'
      : count('completed') === n ? 'Download complete' : count('interrupted', 'cancelled') === n ? 'Download failed' : 'Recent downloads';
    const shown = root.querySelector('.downloads');
    if (update && shown && shown.dataset.title === title && n && shown.querySelector('.dl-list')) return fillDownloads();
    const p = panel('downloads');
    p.dataset.title = title;
    if (data.recent) {
      p.onmouseenter = () => api.send('downloads:hover', { on: true });
      p.onmouseleave = () => api.send('downloads:hover', { on: false });
    }
    const btn = (attr, label, icon) => `<button class="icon-btn dl-folder" ${attr} title="${label}" aria-label="${label}">${icon}</button>`;
    const full = n && !data.recent;
    p.innerHTML = `<div class="dl-head"><h1>${title}</h1>${full ? btn('data-find', 'Search and filter', Icons.search) : ''}${btn('data-folder', 'Open downloads folder', Icons.folder)}${full ? btn('data-clear', 'Clear list', Icons.trash) : ''}</div>`;
    p.querySelector('[data-folder]').onclick = () => api.send('downloads:folder');
    if (!n) {
      p.insertAdjacentHTML('beforeend', `<div class="empty">${Icons.download}<span>No downloads yet</span></div>`);
      return;
    }
    p.insertAdjacentHTML('beforeend', '<div class="dl-tools"></div><div class="dl-list"></div>');
    dl = { open: new Map(), q: '', type: '', find: false, ask: false };
    if (full) {
      p.querySelector('[data-find]').onclick = () => { Object.assign(dl, { find: !dl.find || dl.ask, ask: false, q: '', type: '' }); dlTools(p); fillDownloads(); };
      p.querySelector('[data-clear]').onclick = () => { Object.assign(dl, { ask: !dl.ask, find: false, q: '', type: '' }); dlTools(p); fillDownloads(); };
    }
    fillDownloads(true);
  }

  // ---------- bookmark editor ----------
  function renderBookmark(data) {
    const p = panel('form');
    p.innerHTML = `<h1>${Icons.starFilled}${data.created ? 'Bookmark added' : 'Edit bookmark'}</h1>
      <input class="field" id="bm-title" maxlength="300">
      <div class="sub-url"></div>
      <label class="field-label">Folder</label>
      <select class="field" id="bm-folder"></select>
      <div class="row"><button class="btn" id="bm-remove">Remove</button><button class="btn primary" id="bm-done">Done</button></div>`;
    const field = p.querySelector('#bm-title');
    const folder = p.querySelector('#bm-folder');
    field.value = data.title || '';
    p.querySelector('.sub-url').textContent = data.url;
    // Folder picker: the bar, then every folder indented by depth.
    const opts = [{ id: '', title: 'Bookmarks bar', depth: 0 }, ...(data.folders || []).map((f) => ({ ...f, depth: f.depth + 1 }))];
    for (const f of opts) {
      const o = document.createElement('option');
      o.value = f.id;
      o.textContent = `${'\u2003'.repeat(f.depth)}${f.title}`;
      folder.appendChild(o);
    }
    folder.value = data.parent || '';
    const save = (withFolder) => {
      const msg = { id: data.id, title: field.value.trim() || data.url };
      if (withFolder) msg.parent = folder.value || null;
      api.send('bookmark:update', msg);
    };
    p.querySelector('#bm-done').onclick = () => { save(true); close(); };
    p.querySelector('#bm-remove').onclick = () => api.send('bookmark:remove', { id: data.id });
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { save(true); close(); } });
    field.addEventListener('input', () => save(false));
    folder.addEventListener('change', () => save(true));
    requestAnimationFrame(() => { field.focus(); field.select(); });
  }

  // ---------- bookmark folder dropdown ----------
  function renderFolder(data, reopen) {
    const p = panel('menu bmf', reopen);
    let html = '';
    if (data.back) html += `<div class="mi bmf-back" data-nav="${esc(data.back.id)}"><span class="check">${Icons.back}</span><span class="label">${esc(data.back.title)}</span></div><div class="msep"></div>`;
    if (!data.items.length) html += `<div class="mi disabled"><span class="check"></span><span class="label">${data.root ? 'No bookmarks yet. Press Ctrl+D to add one' : 'This folder is empty'}</span></div>`;
    p.innerHTML = `${html}<div class="bmf-list"></div>`;
    const list = p.querySelector('.bmf-list');
    for (const b of data.items) {
      const r = document.createElement('div');
      r.className = `mi bmf-item${b.type === 'folder' ? ' bmf-sub' : ''}`;
      const icon = b.type === 'folder' ? `<span class="bmf-ico bmf-folder">${Icons.folder}</span>`
        : b.favicon ? `<img class="bmf-ico" src="${encodeURI(b.favicon)}" alt="">` : `<span class="bmf-ico">${Icons.globe}</span>`;
      r.innerHTML = `${icon}<span class="label"></span>${b.type === 'folder' ? `<span class="accel">${Icons.forward}</span>` : ''}`;
      r.querySelector('.label').textContent = b.title || b.url;
      r.title = b.type === 'folder' ? b.title : `${b.title}\n${b.url}`;
      const img = r.querySelector('img');
      if (img) img.onerror = () => { img.outerHTML = `<span class="bmf-ico">${Icons.globe}</span>`; };
      if (b.type === 'folder') {
        r.addEventListener('click', () => api.send('bmfolder:nav', { id: b.id }));
      } else {
        r.addEventListener('click', (e) => api.send('bookmark:open', { id: b.id, newTab: e.shiftKey, background: e.ctrlKey }));
        r.addEventListener('auxclick', (e) => { if (e.button === 1) api.send('bookmark:open', { id: b.id, background: true, keepOpen: true }); });
      }
      list.appendChild(r);
    }
    if (data.items.some((b) => b.type === 'bookmark')) {
      p.insertAdjacentHTML('beforeend', `<div class="msep"></div><div class="mi bmf-all"><span class="check"></span><span class="label">Open all in new tabs</span></div>`);
      p.querySelector('.bmf-all').onclick = () => api.send('bmfolder:openall', { id: data.id });
    }
    const back = p.querySelector('.bmf-back');
    if (back) back.onclick = () => api.send('bmfolder:nav', { id: back.dataset.nav });
    for (const r of p.querySelectorAll('.mi:not(.disabled)')) {
      r.addEventListener('mouseenter', () => r.classList.add('sel'));
      r.addEventListener('mouseleave', () => r.classList.remove('sel'));
    }
  }

  // ---------- folder name editor ----------
  function renderFolderEditor(data) {
    const p = panel('form');
    p.innerHTML = `<h1>${Icons.folder}${data.rename ? 'Rename folder' : 'New folder'}</h1>
      <input class="field" id="fd-title" maxlength="120" placeholder="Folder name">
      <div class="row"><button class="btn" id="fd-cancel">Cancel</button><button class="btn primary" id="fd-save">${data.rename ? 'Save' : 'Create'}</button></div>`;
    const field = p.querySelector('#fd-title');
    field.value = data.title || '';
    const save = () => pick({ title: field.value });
    p.querySelector('#fd-save').onclick = save;
    p.querySelector('#fd-cancel').onclick = close;
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    requestAnimationFrame(() => { field.focus(); field.select(); });
  }

  // ---------- extensions panel ----------
  function renderExtensions(data) {
    const p = panel('menu extp');
    p.innerHTML = `<div class="extp-head">Extensions</div><div class="extp-list"></div>
      <div class="msep"></div><div class="mi extp-store"><span class="check">${Icons.plus}</span><span class="label">Get extensions from the Chrome Web Store</span></div>`;
    const list = p.querySelector('.extp-list');
    if (!data.list.length) {
      list.innerHTML = '<div class="extp-empty">No extensions yet</div>';
    }
    for (const e of data.list) {
      const r = document.createElement('div');
      r.className = 'extp-item';
      const icon = new Image();
      icon.className = 'extp-ico';
      icon.alt = '';
      icon.src = `crx://extension-icon/${encodeURIComponent(e.id)}/32/2?partition=persist:web`;
      icon.onerror = () => { icon.replaceWith(Object.assign(document.createElement('span'), { className: 'extp-ico extp-letter', textContent: (e.name || '?').charAt(0).toUpperCase() })); };
      const meta = document.createElement('div');
      meta.className = 'extp-meta';
      meta.innerHTML = '<div class="extp-name"></div><div class="extp-ver"></div>';
      meta.firstChild.textContent = e.name;
      meta.lastChild.textContent = `Version ${e.version}`;
      r.title = e.description || e.name;
      const acts = document.createElement('div');
      acts.className = 'extp-acts';
      if (e.options) {
        const o = Object.assign(document.createElement('button'), { className: 'act', title: 'Options', innerHTML: Icons.settings });
        o.onclick = () => api.send('ext:options', { id: e.id });
        acts.appendChild(o);
      }
      const rm = Object.assign(document.createElement('button'), { className: 'act', title: 'Remove', innerHTML: Icons.trash });
      rm.onclick = () => api.send('ext:remove', { id: e.id }); // asks first
      acts.appendChild(rm);
      r.append(icon, meta, acts);
      list.appendChild(r);
    }
    const store = p.querySelector('.extp-store');
    store.onclick = () => api.send('ext:store');
    store.addEventListener('mouseenter', () => store.classList.add('sel'));
    store.addEventListener('mouseleave', () => store.classList.remove('sel'));
  }

  // ---------- extension install confirmation ----------
  function renderExtInstall(data) {
    const p = panel('form extinstall');
    p.innerHTML = `<h1><span class="exti-ico"></span><span class="exti-title"></span></h1>
      <p class="exti-lead"></p><ul class="exti-perms"></ul>
      <div class="row"><button class="btn" id="exti-cancel">Cancel</button><button class="btn primary" id="exti-ok">Add extension</button></div>`;
    const ico = p.querySelector('.exti-ico');
    if (data.icon) ico.appendChild(Object.assign(new Image(), { src: data.icon, alt: '' }));
    else ico.innerHTML = Icons.puzzle;
    p.querySelector('.exti-title').textContent = `Add “${data.name}”?`;
    p.querySelector('.exti-lead').textContent = data.permissions.length ? 'It will be able to:' : 'It doesn’t ask for any special access.';
    const ul = p.querySelector('.exti-perms');
    for (const perm of data.permissions) ul.appendChild(Object.assign(document.createElement('li'), { textContent: perm }));
    p.querySelector('#exti-ok').onclick = () => pick({ ok: true });
    p.querySelector('#exti-cancel').onclick = close;
    requestAnimationFrame(() => p.querySelector('#exti-cancel').focus());
  }

  // ---------- confirmation ----------
  function renderConfirm(data) {
    const p = panel('form');
    p.innerHTML = `<h1>${Icons[data.icon] || Icons.trash}<span></span></h1><p></p>
      <div class="row"><button class="btn" id="cf-cancel">Cancel</button><button class="btn danger" id="cf-ok"></button></div>`;
    p.querySelector('h1 span').textContent = data.title;
    p.querySelector('p').textContent = data.message;
    p.querySelector('#cf-ok').textContent = data.confirm || 'OK';
    p.querySelector('#cf-ok').onclick = () => pick({ ok: true });
    p.querySelector('#cf-cancel').onclick = close;
    requestAnimationFrame(() => p.querySelector('#cf-cancel').focus());
  }

  // ---------- permission prompt ----------
  function renderPermission(data) {
    const p = panel('form');
    p.innerHTML = `<h1>${Icons.shield}Permission request</h1>
      <p><b></b> wants to <span class="what"></span>.</p>
      <div class="row"><button class="btn" id="pm-block">Block</button><button class="btn primary" id="pm-allow">Allow</button></div>`;
    p.querySelector('b').textContent = data.host;
    p.querySelector('.what').textContent = data.what;
    p.querySelector('#pm-allow').onclick = () => pick({ allow: true });
    p.querySelector('#pm-block').onclick = () => pick({ allow: false });
    requestAnimationFrame(() => p.querySelector('#pm-allow').focus());
  }

  // ---------- compact sidebar peek ----------
  let peekStrip = null;
  let peekLeave = null;
  function renderSidebar(data) {
    const p = panel('peek');
    p.innerHTML = `<div class="peek-scroll"><div class="peek-tabs"></div>
        <button class="peek-btn peek-new">${Icons.plus}<span>New tab</span></button></div>
      <div class="peek-foot"><button class="peek-btn peek-settings">${Icons.settings}<span>Settings</span></button></div>`;
    const titles = data.titles !== false;
    p.classList.toggle('peek-icons', !titles);
    peekStrip = new window.TabStrip(p.querySelector('.peek-tabs'), { api, orientation: 'vertical', titles });
    peekStrip.render(data);
    p.querySelector('.peek-new').onclick = () => api.send('tab:new');
    p.querySelector('.peek-settings').onclick = () => api.send('settings:open');
    p.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.tab')) return;
      e.preventDefault();
      api.send('sidebar:menu', { x: e.clientX, y: e.clientY });
    });
    // Slide away shortly after the mouse leaves (not mid-drag).
    p.addEventListener('mouseleave', () => {
      clearTimeout(peekLeave);
      peekLeave = setTimeout(() => { if (!peekStrip || !peekStrip.dragging) close(); }, 280);
    });
    p.addEventListener('mouseenter', () => clearTimeout(peekLeave));
  }

  // ---------- split view divider drag ----------
  // Covers both tabs while the divider is dragged, so pointer moves over the
  // pages still reach us. Main closes it once the drag is done.
  function renderSplitDrag(data) {
    root.textContent = '';
    const sheet = document.createElement('div');
    sheet.className = 'splitdrag';
    root.appendChild(sheet);
    let raf = 0;
    let done = false;
    const ratio = (x) => (x - data.gap / 2) / Math.max(1, data.width - data.gap);
    const finish = (e) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      api.send('split:resize', { ratio: ratio(e.clientX), done: true });
    };
    sheet.addEventListener('pointermove', (e) => {
      if (!(e.buttons & 1)) { finish(e); return; } // the button was released somewhere else
      const r = ratio(e.clientX);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => api.send('split:resize', { ratio: r }));
    });
    sheet.addEventListener('pointerup', finish);
    sheet.addEventListener('pointerdown', finish);
  }

  // ---------- print (Ctrl+P) ----------
  // The choices on the right; main puts the finished pages in a view of their
  // own over .print-view, which only shows while there's nothing to see there.
  let pr = null; // { update(data) }
  function renderPrint(data) {
    root.textContent = '';
    const p = document.createElement('div');
    p.className = 'print';
    p.innerHTML = `<div class="print-view" role="status"></div>
      <form class="print-opts">
        <h1>Print</h1><div class="print-count"></div>
        <label class="po"><span>Send to</span><select class="field" name="dest"><option value="pdf">Save as PDF</option></select></label>
        <label class="po"><span>Pages</span><select class="field" name="pages"><option value="all">All</option><option value="some">Choose pages</option></select></label>
        <label class="po" data-for="range" hidden><span>Which pages</span><input class="field" name="range" placeholder="1-3, 5" autocomplete="off"></label>
        <label class="po" data-for="copies" hidden><span>Copies</span><input class="field num" name="copies" type="number" min="1" max="99" value="1"></label>
        <div class="po"><span>Layout</span><div class="seg" role="group" aria-label="Layout">
          <label><input type="radio" name="layout" value="up" checked><i>Upright</i></label><label><input type="radio" name="layout" value="side"><i>Sideways</i></label></div></div>
        <div class="po" data-for="color" hidden><span>Color</span><div class="seg" role="group" aria-label="Color">
          <label><input type="radio" name="color" value="color" checked><i>Color</i></label><label><input type="radio" name="color" value="gray"><i>Gray</i></label></div></div>
        <details class="opts"><summary>More options${Icons.down}</summary>
          <label class="po"><span>Paper</span><select class="field" name="paper"></select></label>
          <label class="po"><span>Margins</span><select class="field" name="margins"><option value="normal">Normal</option><option value="narrow">Narrow</option><option value="none">None</option></select></label>
          <label class="po"><span>Colors and pictures behind text</span><input type="checkbox" name="background" checked></label>
          <label class="po"><span>Title, address and page number</span><input type="checkbox" name="header"></label>
        </details>
        <div class="print-go"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary" data-go></button></div>
        <button type="button" class="print-sys" data-sys>Use the Windows print window instead</button>
      </form>`;
    root.appendChild(p);
    const $ = (s) => p.querySelector(s);
    const form = $('form');
    const f = form.elements;
    for (const x of data.papers) f.paper.add(new Option(x, x, false, x === data.paper));
    const options = () => ({
      dest: f.dest.value, pages: f.pages.value, range: f.range.value, copies: f.copies.value,
      landscape: f.layout.value === 'side', gray: f.color.value === 'gray',
      paper: f.paper.value, margins: f.margins.value, background: f.background.checked, header: f.header.checked,
    });
    let timer = 0;
    const tell = () => { clearTimeout(timer); timer = 0; pick({ what: 'options', options: options(), keepOpen: true }); };
    const show = () => {
      const pdf = f.dest.value === 'pdf';
      $('[data-for=range]').hidden = f.pages.value !== 'some';
      $('[data-for=copies]').hidden = pdf;
      $('[data-for=color]').hidden = pdf;
      $('[data-go]').textContent = pdf ? 'Save PDF' : 'Print';
    };
    const state = { busy: true, error: '', pages: 0 };
    const status = () => {
      $('.print-view').textContent = state.error || (state.busy ? 'Getting your pages ready…' : '');
      $('.print-count').textContent = state.error || (state.busy ? 'Getting ready…' : `${state.pages} ${state.pages === 1 ? 'page' : 'pages'}`);
      $('.print-count').classList.toggle('bad', !!state.error);
      $('[data-go]').disabled = state.busy || !!state.error || !!timer;
    };
    form.addEventListener('change', (e) => {
      show();
      if (e.target === f.pages && f.pages.value === 'some' && !f.range.value) { f.range.focus(); return; } // wait for the numbers
      tell(); status();
    });
    // The preview follows a moment after you stop typing.
    f.range.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(tell, 500); status(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); if (!$('[data-go]').disabled) pick({ what: 'go', keepOpen: true }); });
    $('[data-cancel]').onclick = close;
    $('[data-sys]').onclick = () => pick({ what: 'system', keepOpen: true });
    pr = { update: (d) => {
      if (d.printers) {
        const was = f.dest.value;
        f.dest.replaceChildren(new Option('Save as PDF', 'pdf'), ...d.printers.map((x) => new Option(x.label, x.name)));
        f.dest.value = was;
        return;
      }
      if (d.busy) state.error = '';
      Object.assign(state, d);
      status();
    } };
    show();
    status();
    f.dest.focus();
  }

  // ---------- screenshot (Ctrl+Shift+S) ----------
  // A sheet over the page: drag out an area, or pick one of the buttons.
  let sh = null; // { update(data) }
  function renderShot(data) {
    root.textContent = '';
    const p = document.createElement('div');
    p.className = 'shot';
    p.innerHTML = `<div class="shot-sel" hidden><b></b></div>
      <div class="shot-bar shot-modes">
        <button data-mode="area">${Icons.crop}<span>Area</span></button><button data-mode="seen">${Icons.window}<span>What I see</span></button><button data-mode="whole">${Icons.file}<span>Whole page</span></button>
        <i></i><button data-close title="Close (Esc)" aria-label="Close">${Icons.close}</button></div>
      <div class="shot-bar shot-acts" hidden>
        <div class="shot-row"><button class="pri" data-act="copy">${Icons.copy}<span>Copy</span></button><button data-act="save">${Icons.download}<span>Save</span></button><button data-more title="Save options" aria-label="Save options" aria-expanded="false">${Icons.down}</button></div>
        <div class="shot-more" hidden>
          <label class="so"><span>Name</span><input class="field" data-name placeholder="Screenshot, date and time" maxlength="120" autocomplete="off"></label>
          <div class="so"><span>Save to</span><b data-dir></b><button data-reset title="Save with your other images" aria-label="Save with your other images">${Icons.close}</button><button class="btn" data-folder>Change</button></div>
          <div class="so"><span>File type</span><div class="seg" role="group" aria-label="File type">
            <label title="Sharpest, best for text"><input type="radio" name="shot-type" value="png"><i>PNG</i></label><label title="Smaller, best for photos"><input type="radio" name="shot-type" value="jpg"><i>JPG</i></label></div></div>
          <button data-act="saveas">${Icons.folder}<span>Save as…</span></button>
        </div>
      </div>
      <div class="shot-hint">Drag over the part you want</div>`;
    root.appendChild(p);
    const $ = (s) => p.querySelector(s);
    const sel = $('.shot-sel');
    const acts = $('.shot-acts');
    let mode = 'area';
    let box = null; // { x, y, width, height }
    let from = null; // where the drag began
    const draw = () => {
      const all = mode !== 'area';
      const W = p.clientWidth;
      const H = p.clientHeight;
      const b = all ? { x: 2, y: 2, width: W - 4, height: H - 4 } : box;
      for (const x of p.querySelectorAll('[data-mode]')) x.setAttribute('aria-pressed', x.dataset.mode === mode);
      p.classList.toggle('dim', !b);
      $('.shot-hint').hidden = !!b || !!from;
      sel.hidden = !b;
      acts.hidden = !b || !!from;
      if (!b) return;
      Object.assign(sel.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.width}px`, height: `${b.height}px` });
      sel.querySelector('b').textContent = all ? '' : `${Math.round(b.width)} × ${Math.round(b.height)}`;
      sel.classList.toggle('inside', b.y < 26);
      if (acts.hidden) return;
      // Under the area when there's room, else above it, else inside.
      const a = acts.getBoundingClientRect();
      const under = b.y + b.height + 10;
      const above = b.y - a.height - 10;
      acts.style.left = `${all ? (W - a.width) / 2 : Math.max(8, Math.min(W - a.width - 8, b.x + b.width - a.width))}px`;
      acts.style.top = `${under + a.height + 8 <= H ? under : above >= 64 ? above : Math.max(64, Math.min(H - a.height - 8, b.y + b.height - a.height - 14))}px`;
    };
    const at = (e) => ({ x: Math.max(0, Math.min(p.clientWidth, e.clientX)), y: Math.max(0, Math.min(p.clientHeight, e.clientY)) });
    p.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.shot-bar')) return;
      from = at(e);
      mode = 'area';
      box = null;
      p.setPointerCapture(e.pointerId);
      draw();
    });
    p.addEventListener('pointermove', (e) => {
      if (!from) return;
      const t = at(e);
      box = { x: Math.min(t.x, from.x), y: Math.min(t.y, from.y), width: Math.abs(t.x - from.x), height: Math.abs(t.y - from.y) };
      draw();
    });
    const done = () => {
      if (!from) return;
      from = null;
      if (box && (box.width < 8 || box.height < 8)) box = null; // a click, not a drag
      draw();
      if (box) $('[data-act=copy]').focus();
    };
    p.addEventListener('pointerup', done);
    p.addEventListener('pointercancel', done);
    for (const b of p.querySelectorAll('[data-mode]')) {
      b.onclick = () => { mode = b.dataset.mode; box = null; draw(); if (mode !== 'area') $('[data-act=copy]').focus(); };
    }
    for (const b of p.querySelectorAll('[data-act]')) b.onclick = () => pick({ act: b.dataset.act, mode, name: $('[data-name]').value, ...box });
    $('[data-name]').onkeydown = (e) => { if (e.key === 'Enter') $('[data-act=save]').click(); };
    $('[data-close]').onclick = close;
    // Save options: folded until asked for.
    $('[data-more]').onclick = () => {
      const open = $('.shot-more').hidden;
      $('.shot-more').hidden = !open;
      $('[data-more]').setAttribute('aria-expanded', open);
      draw();
    };
    $('[data-folder]').onclick = () => pick({ set: 'folder', keepOpen: true });
    $('[data-reset]').onclick = () => pick({ set: 'reset', keepOpen: true });
    for (const r of p.querySelectorAll('[name=shot-type]')) r.onchange = () => pick({ set: 'type', type: r.value, keepOpen: true });
    sh = { update: (d) => {
      $('[data-dir]').textContent = d.name;
      $('[data-dir]').title = d.dir;
      $('[data-reset]').hidden = !d.own;
      $(`[name=shot-type][value=${d.type}]`).checked = true;
      $('[data-act=save]').title = `Save to ${d.dir}`;
    } };
    sh.update(data);
    draw();
    $('[data-mode=area]').focus();
  }

  // ---------- new reminder ----------
  let rem = null; // { update(data) }
  function renderRemind(data) {
    root.textContent = '';
    const p = document.createElement('div');
    p.className = 'remind';
    const seg = (name, list, now) => `<div class="seg" role="group">${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === now ? ' checked' : ''}><i>${t}</i></label>`).join('')}</div>`;
    p.innerHTML = `<form class="remind-box">
        <h1>${Icons.bell}<span>${data.url ? 'Remind me about this page' : 'New reminder'}</span></h1>
        <input class="field" name="text" maxlength="120" required autocomplete="off" aria-label="Reminder" placeholder="What should Coffee remind you about?">
        <div class="chips" role="group" aria-label="When">${[['5', '5 min'], ['30', '30 min'], ['60', '1 hour'], ['at', 'At a time']].map(([v, t]) => `<label><input type="radio" name="when" value="${v}"${v === '30' ? ' checked' : ''}><i>${t}</i></label>`).join('')}</div>
        <div class="po" data-at hidden><span>Time</span><div class="when"><input class="field" type="date" name="day" aria-label="Day"><input class="field" type="time" name="time" aria-label="Time"></div></div>
        <details class="opts"><summary><span>More options</span>${Icons.down}</summary>
          <label class="po"><span>Page</span><input class="field" name="url" placeholder="Optional address" spellcheck="false" autocomplete="off"></label>
          <label class="po"><span>Open the page for me</span><input type="checkbox" name="open"></label>
          <div class="po"><span>Repeat</span>${seg('repeat', [['none', 'Never'], ['daily', 'Daily'], ['weekdays', 'Weekdays']], 'none')}</div>
          <div class="po"><span>Sound</span>${seg('sound', [['none', 'None'], ['chime', 'Chime'], ['bell', 'Bell'], ['soft', 'Soft']], data.sound)}</div>
        </details>
        <div class="remind-err" role="alert"></div>
        <div class="print-go"><button type="button" class="btn" data-cancel>Cancel</button><button class="btn primary">Remind me</button></div>
      </form>`;
    root.appendChild(p);
    const f = p.querySelector('form');
    const err = p.querySelector('.remind-err');
    f.text.value = data.text || '';
    f.url.value = data.url || '';
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const soon = new Date(Math.ceil((Date.now() + 6e5) / 9e5) * 9e5); // the next quarter of an hour or so
    f.day.value = iso(soon);
    f.day.min = iso(new Date());
    f.time.value = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
    for (const r of f.elements.when) r.onchange = () => { p.querySelector('[data-at]').hidden = f.elements.when.value !== 'at'; err.textContent = ''; };
    for (const r of f.elements.sound) r.onclick = () => playSound(r.value);
    f.onsubmit = (e) => {
      e.preventDefault();
      let at = Date.now() + Number(f.elements.when.value) * 60000;
      if (f.elements.when.value === 'at') {
        at = new Date(`${f.day.value}T${f.time.value}`).getTime();
        if (!(at > Date.now())) { err.textContent = 'That time has already passed. Pick a later one.'; return; }
      }
      pick({ text: f.text.value, at, url: f.url.value, open: f.open.checked, repeat: f.elements.repeat.value, sound: f.elements.sound.value, keepOpen: true });
    };
    p.querySelector('[data-cancel]').onclick = close;
    p.onmousedown = (e) => { if (e.target === p) close(); };
    keyHandler = (e) => { if (e.key === 'Escape') close(); };
    rem = { update: (d) => { err.textContent = d.error || ''; if (d.error && /address/.test(d.error)) p.querySelector('details').open = true; } };
    requestAnimationFrame(() => { f.text.focus(); f.text.select(); });
  }

  const renderers = {
    remind: renderRemind,
    print: renderPrint,
    shot: renderShot,
    splitdrag: renderSplitDrag,
    sidebar: renderSidebar,
    bmfolder: renderFolder,
    folder: renderFolderEditor,
    confirm: renderConfirm,
    extensions: renderExtensions,
    extinstall: renderExtInstall,
    menu: renderMenu,
    suggest: renderSuggest,
    findlist: renderFindList,
    downloads: renderDownloads,
    tabsearch: renderTabSearch,
    bookmark: renderBookmark,
    permission: renderPermission,
  };

  function dropPeek() {
    clearTimeout(peekLeave);
    if (peekStrip) { peekStrip.destroy(); peekStrip = null; }
  }

  api.on('overlay:show', ({ type, data, reopen }) => {
    keyHandler = null;
    dropPeek();
    document.body.className = `t-${type}`;
    current = { type, data };
    const fn = renderers[type];
    if (fn) fn(data, reopen);
  });
  api.on('overlay:update', ({ type, data }) => {
    if (!current || current.type !== type) return;
    current.data = data;
    if (type === 'downloads') renderDownloads(data, true);
    if (type === 'print' && pr) pr.update(data);
    if (type === 'shot' && sh) sh.update(data);
    if (type === 'remind' && rem) rem.update(data);
    if (type === 'sidebar' && peekStrip) peekStrip.render(data);
    if (type === 'tabsearch' && tsr) { tsr.items = data.items; renderTabSearchList(); }
    if (type === 'findlist') setFindActive(data.active, data.matches);
  });
  api.on('overlay:hide', () => {
    dropPeek();
    fl = null;
    pr = null;
    sh = null;
    rem = null;
    current = null;
    keyHandler = null;
    root.textContent = '';
  });

  document.addEventListener('keydown', (e) => { if (keyHandler) keyHandler(e); });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
})();
