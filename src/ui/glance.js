'use strict';
/* global Icons */
// Glance's backdrop and bar. Main places the preview page inside #frame (below
// the bar) and tells us where that is; clicks outside it close Glance.
(() => {
  const api = window.coffee;
  const $ = (id) => document.getElementById(id);
  $('tab').innerHTML = `${Icons.window}<span>Open as tab</span>`;
  $('more').innerHTML = Icons.menu;
  $('close').innerHTML = Icons.close;
  $('back').innerHTML = Icons.back;

  let closing = false;
  const send = (what, p) => { if (!closing) api.send(`glance:${what}`, p); };
  $('tab').onclick = () => send('expand');
  $('close').onclick = () => send('close');
  $('back').onclick = () => send('back');
  $('more').onclick = () => { const r = $('more').getBoundingClientRect(); send('more', { x: r.right, y: r.bottom + 4 }); };
  $('backdrop').addEventListener('mousedown', (e) => { if (e.button === 0) send('close'); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') send('close');
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send('expand');
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  /** Where the preview sits (this view's coordinates): the frame wraps it, the bar sits on top. */
  api.on('glance:place', (r) => {
    const f = $('frame');
    f.style.left = `${r.x - r.edge}px`;
    f.style.top = `${r.y - r.bar}px`;
    f.style.width = `${r.width + 2 * r.edge}px`;
    f.style.height = `${r.height + r.bar + r.edge}px`;
  });
  api.on('glance:page', (p) => {
    $('what').textContent = p.host || 'Loading…'; // the site, so you always know whose page this is
    $('what').title = p.title || '';
    document.body.classList.toggle('loading', !!p.loading);
    $('back').hidden = !p.canGoBack;
    const ico = $('ico');
    if (p.favicon && ico.dataset.src !== p.favicon) {
      ico.dataset.src = p.favicon;
      ico.innerHTML = '';
      const img = new Image();
      img.alt = '';
      img.src = p.favicon;
      img.onerror = () => { ico.innerHTML = Icons.globe; };
      ico.appendChild(img);
    } else if (!p.favicon && ico.dataset.src !== '') {
      ico.dataset.src = '';
      ico.innerHTML = Icons.globe;
    }
  });
  api.on('glance:show', () => { closing = false; document.body.className = 'open'; });
  api.on('glance:hide', () => { closing = true; document.body.classList.add('closing'); });
})();
