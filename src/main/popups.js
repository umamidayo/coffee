'use strict';
// What a web page may open: one popup window or tab per click or key press.
// Popups always have Coffee's bar on top, which starts with their address, and no
// page gets to send itself to Coffee's own coffee:// pages.
const path = require('path');
const { BrowserWindow, WebContentsView } = require('electron');

const GESTURE_MS = 5000; // how long after a click a page may still open something, as in Chrome
const isInternal = (url) => String(url).startsWith('coffee://');

/** A page's address for a title bar. A long one loses its start: the end says whose site it is. */
function addressOf(url) {
  let s = url || 'about:blank';
  try {
    const u = new URL(s);
    if (u.protocol === 'https:') s = u.host;
    else if (u.protocol === 'http:') s = `http://${u.host}`;
  } catch { /* shown as it is */ }
  return s.length > 45 ? `…${s.slice(-44)}` : s;
}

const BAR = 38; // the bar's height, as in ui/popup.html
const open = new Set(); // popup windows
let theme = null;

/** Windows' own buttons, over the bar and in its colors. */
const buttons = () => ({ color: '#00000000', symbolColor: theme ? theme.vars['--frame-text'] : '#efe4d8', height: BAR });

/** Coffee's theme, for popups open now and later. */
function setTheme(t) {
  theme = t;
  for (const win of open) {
    win.setBackgroundColor(theme.vars['--bg']);
    win.setTitleBarOverlay(buttons());
    win.webContents.send('ev:theme', theme);
  }
}

/**
 * The window for an allowed popup: Coffee's bar with the page in a view below
 * it, out of the bar's reach. Of what the site asks for, only size and place count.
 */
function openWindow({ webContents: wc, x, y, width, height }, session) {
  const win = new BrowserWindow({
    x, y, width, height: height + BAR, minWidth: 380, minHeight: 200,
    icon: path.join(__dirname, '..', '..', 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    titleBarStyle: 'hidden', titleBarOverlay: buttons(), backgroundColor: theme ? theme.vars['--bg'] : '#17120e',
    webPreferences: { preload: path.join(__dirname, '..', 'preload', 'ui.js'), sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  open.add(win);
  const view = new WebContentsView({ webContents: wc });
  view.setBackgroundColor('#ffffff');
  win.contentView.addChildView(view);
  const layout = () => {
    const [w, h] = win.getContentSize();
    const top = win.isFullScreen() ? 0 : BAR;
    view.setBounds({ x: 0, y: top, width: w, height: Math.max(0, h - top) });
  };
  for (const ev of ['resize', 'enter-full-screen', 'leave-full-screen']) win.on(ev, layout);
  layout();

  const bar = win.webContents;
  bar.on('will-navigate', (e) => e.preventDefault()); // a file dropped on it
  bar.setWindowOpenHandler(() => ({ action: 'deny' }));
  const show = () => {
    if (win.isDestroyed() || wc.isDestroyed()) return;
    const address = addressOf(wc.getURL());
    // Without the invisible characters that can make text read in another order.
    const title = wc.getTitle().replace(/[‎‏‪-‮⁦-⁩]/g, '');
    win.setTitle(`${address} — ${title}`);
    bar.send('ev:page', { address, title });
  };
  win.on('page-title-updated', (e) => e.preventDefault()); // the bar's own
  for (const ev of ['page-title-updated', 'did-navigate', 'did-navigate-in-page']) wc.on(ev, show);
  bar.on('did-finish-load', () => { if (theme) bar.send('ev:theme', theme); show(); });
  bar.loadFile(path.join(__dirname, '..', 'ui', 'popup.html'));
  show();

  win.on('focus', () => { if (!wc.isDestroyed()) wc.focus(); });
  wc.on('enter-html-full-screen', () => win.setFullScreen(true));
  wc.on('leave-html-full-screen', () => win.setFullScreen(false));
  wc.on('content-bounds-updated', (e, b) => { // the page resizing itself
    e.preventDefault();
    win.setContentSize(Math.max(380, b.width), Math.max(200, b.height + BAR));
  });
  wc.once('destroyed', () => { if (!win.isDestroyed()) win.destroy(); });
  win.once('closed', () => { open.delete(win); if (!wc.isDestroyed()) wc.close(); });
  wc.focus();
  guard(wc, { session });
  return wc;
}

/**
 * Apply the rules to a page.
 *   session          its session, for popups it opens
 *   refuse(url)      true: it may open nothing at all right now
 *   openTab(details) a link for a new tab
 *   blocked(url)     it tried to open `url` without a click; true lets it
 */
function guard(wc, { session, refuse = () => false, openTab = () => {}, blocked = () => false }) {
  let gestureAt = 0;
  const gesture = () => { gestureAt = Date.now(); };
  wc.on('before-mouse-event', (_e, mouse) => { if (mouse.type === 'mouseDown') gesture(); });
  wc.on('before-input-event', (_e, input) => { if (input.type === 'keyDown') gesture(); });
  // shortcut: Electron reports no touches inside embedded frames, so those get the "blocked" question; drop this when it exposes user activation.
  wc.on('input-event', (_e, input) => { if (input.type === 'gestureTap') gesture(); });

  // Only the browser itself opens coffee:// pages. They may still link to each other and to the web.
  const fromWeb = () => !isInternal(wc.getURL());
  wc.on('will-navigate', (e) => { if (isInternal(e.url) && fromWeb()) e.preventDefault(); });
  wc.on('will-frame-navigate', (e) => { if (!e.isMainFrame && isInternal(e.url)) e.preventDefault(); });
  wc.on('will-redirect', (e) => { if (isInternal(e.url)) e.preventDefault(); });

  wc.setWindowOpenHandler((details) => {
    const { url, disposition } = details;
    if (refuse(url) || (isInternal(url) && fromWeb())) return { action: 'deny' };
    if (fromWeb()) {
      const clicked = Date.now() - gestureAt < GESTURE_MS;
      gestureAt = 0; // one click, one window
      if (!clicked && !blocked(url)) return { action: 'deny' };
    }
    // Real popups (OAuth, payment windows) need window.opener, so allow them.
    if (disposition === 'new-window') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { webPreferences: { session, sandbox: true, contextIsolation: true } },
        createWindow: (options) => openWindow(options, session),
      };
    }
    openTab(details);
    return { action: 'deny' };
  });
}

module.exports = { guard, setTheme, addressOf };
