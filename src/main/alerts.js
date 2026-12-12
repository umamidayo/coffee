'use strict';
// The card that says a reminder's time has come. It's a small window of its
// own that stays on top, so it shows over other apps too, and no menu or page
// in Coffee can cover it. It never takes the keyboard from what you're doing.
const path = require('path');
const { BrowserWindow, screen } = require('electron');

const WIDTH = 384; // with room for the shadow, as in ui/alert.css
let win = null;
let list = [];
let ready = false;
let low = false;         // it sits in the bottom corner of the screen, so it grows upwards
let anchor = () => null; // bounds of the Coffee window in use, if any

const owns = (wc) => !!win && !win.isDestroyed() && wc === win.webContents;

function create() {
  ready = false;
  win = new BrowserWindow({
    width: WIDTH, height: 10, show: false, frame: false, transparent: true, resizable: false, maximizable: false, minimizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, title: 'Coffee reminder',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'ui.js'), sandbox: true, contextIsolation: true, nodeIntegration: false,
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', // the sound plays without a click
    },
  });
  win.setAlwaysOnTop(true, 'pop-up-menu');
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('did-finish-load', () => { ready = true; send(); });
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, '..', 'ui', 'alert.html'));
}

function send() {
  if (win && !win.isDestroyed() && ready) win.webContents.send('ev:alerts', list);
}

/** Show these reminders ([] puts the card away). */
function show(reminders, getAnchor) {
  if (getAnchor) anchor = getAnchor;
  list = reminders;
  if (!win || win.isDestroyed()) { if (list.length) create(); return; }
  send();
}

/** The card measured itself: place it and show it, or close it when it's empty. */
function size(height) {
  if (!win || win.isDestroyed()) return;
  if (!list.length) return win.close();
  if (win.isVisible()) {
    // Already showing: stay put, so it doesn't jump from under the pointer.
    const b = win.getBounds();
    const h = Math.max(10, Math.round(Number(height) || 0));
    win.setBounds({ x: b.x, y: low ? b.y + b.height - h : b.y, width: WIDTH, height: h });
    return;
  }
  const over = anchor();
  low = !over;
  const area = screen.getDisplayMatching(over || screen.getPrimaryDisplay().bounds).workArea;
  const h = Math.min(Math.max(10, Math.round(Number(height) || 0)), area.height);
  // Inside Coffee's window when it's in front, otherwise in the corner of the screen.
  const x = over ? over.x + over.width - WIDTH - 4 : area.x + area.width - WIDTH;
  const y = over ? over.y + 84 : area.y + area.height - h;
  win.setBounds({
    x: Math.round(Math.max(area.x, Math.min(x, area.x + area.width - WIDTH))),
    y: Math.round(Math.max(area.y, Math.min(y, area.y + area.height - h))),
    width: WIDTH, height: h,
  });
  win.showInactive();
}

function setTheme(theme) {
  if (win && !win.isDestroyed()) win.webContents.send('ev:theme', theme);
}

module.exports = { owns, show, size, setTheme };
