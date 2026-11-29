'use strict';
// Download tracking. Files go straight into the download folder (no dialog),
// with Chrome-style "name (1).ext" de-duplication.
const fs = require('fs');
const path = require('path');
const { shell } = require('electron');
const Store = require('./store');

const store = new Store('downloads', [], 1000);
const items = new Map(); // id -> live DownloadItem
let seq = Date.now();
let onChange = () => {};
let throttle = null;

// Anything left "progressing" from a previous run was interrupted.
for (const d of store.data) if (d.state === 'progressing') d.state = 'interrupted';

// Downloads from private tabs: listed while private browsing lasts, never saved.
let privateEntries = [];
const allEntries = () => [...privateEntries, ...store.data].sort((a, b) => b.started - a.started);

function list() {
  return store.data;
}

function changed() {
  store.save(); // debounced; scheduled now so a quit right after still writes it
  if (throttle) return;
  throttle = setTimeout(() => {
    throttle = null;
    onChange(summary());
  }, 120);
}

function summary() {
  const all = allEntries();
  const active = all.filter((d) => d.state === 'progressing');
  let total = 0;
  let received = 0;
  for (const d of active) {
    total += d.total;
    received += d.received;
  }
  return {
    active: active.length,
    progress: active.length && total ? received / total : active.length ? -1 : 0,
    items: all,
  };
}

function uniquePath(dir, filename) {
  const safe = filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'download';
  const ext = path.extname(safe);
  const base = safe.slice(0, safe.length - ext.length);
  let p = path.join(dir, safe);
  for (let i = 1; fs.existsSync(p) || [...items.values()].some((it) => it.getSavePath() === p); i++) {
    p = path.join(dir, `${base} (${i})${ext}`);
  }
  return p;
}

function attach(ses, getDir, notify, onStart, { private: priv = false, onDone = () => {}, ask = () => false } = {}) {
  onChange = notify;
  ses.on('will-download', (_e, item, wc) => {
    const dir = getDir();
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* ignore */ }
    let savePath = uniquePath(dir, item.getFilename());
    // Asking: Chromium shows the Save As dialog; the real path is known once it closes.
    if (ask()) item.setSaveDialogOptions({ title: 'Save as', defaultPath: savePath });
    else item.setSavePath(savePath);

    const id = String(seq++);
    const entry = {
      id,
      filename: path.basename(savePath),
      path: savePath,
      url: item.getURL(),
      total: item.getTotalBytes(),
      received: 0,
      state: 'progressing',
      paused: false,
      started: Date.now(),
      speed: 0,
    };
    items.set(id, item);
    if (priv) {
      entry.private = true;
      privateEntries.unshift(entry);
    } else {
      store.data.unshift(entry);
      if (store.data.length > 200) store.data.length = 200;
    }

    let lastBytes = 0;
    let lastTime = Date.now();
    item.on('updated', (_ev, state) => {
      const now = Date.now();
      entry.received = item.getReceivedBytes();
      entry.total = item.getTotalBytes();
      entry.paused = item.isPaused();
      if (item.getSavePath() && item.getSavePath() !== entry.path) {
        entry.path = item.getSavePath();
        entry.filename = path.basename(entry.path);
      }
      const was = entry.state;
      entry.state = state === 'interrupted' ? 'interrupted' : 'progressing';
      // A dropped connection stalls here as "interrupted" (resumable) without ever reaching 'done'.
      if (entry.state === 'interrupted' && was !== 'interrupted') onDone(entry, wc);
      if (now - lastTime >= 500) {
        entry.speed = ((entry.received - lastBytes) * 1000) / (now - lastTime);
        lastBytes = entry.received;
        lastTime = now;
      }
      changed();
    });
    item.once('done', (_ev, state) => {
      if (state === 'cancelled' && !item.getSavePath()) {
        // Save As was cancelled: nothing was downloaded, so don't list it.
        items.delete(id);
        store.data = store.data.filter((d) => d !== entry);
        privateEntries = privateEntries.filter((d) => d !== entry);
        changed();
        return;
      }
      if (item.getSavePath()) { entry.path = item.getSavePath(); entry.filename = path.basename(entry.path); }
      entry.state = state; // completed | cancelled | interrupted
      entry.received = item.getReceivedBytes();
      entry.speed = 0;
      items.delete(id);
      changed();
      if (state !== 'cancelled') onDone(entry, wc); // finished or failed: both need the user
    });
    changed();
    onStart(entry, wc);
  });
}

/** One download's entry (finished or not), by id. */
function get(id) {
  return allEntries().find((d) => d.id === id);
}

/** Whether a stalled download can pick up where it stopped. */
const resumable = (id) => { const item = items.get(id); return !!item && item.canResume(); };

function action(id, what) {
  const entry = allEntries().find((d) => d.id === id);
  const item = items.get(id);
  switch (what) {
    case 'open':
      if (entry && entry.state === 'completed') shell.openPath(entry.path);
      break;
    case 'show':
      if (entry) shell.showItemInFolder(entry.path);
      break;
    case 'pause':
      if (item) item.pause();
      break;
    case 'resume':
      if (item && item.canResume()) item.resume();
      break;
    case 'cancel':
      if (item) item.cancel();
      break;
    case 'remove':
      if (item) item.cancel();
      store.data = store.data.filter((d) => d.id !== id);
      privateEntries = privateEntries.filter((d) => d.id !== id);
      break;
    case 'clear':
      store.data = store.data.filter((d) => d.state === 'progressing');
      privateEntries = privateEntries.filter((d) => d.state === 'progressing');
      break;
    default:
      return;
  }
  changed();
}

/** Private browsing ended: forget finished private downloads (files stay on disk). */
function clearPrivate() {
  privateEntries = privateEntries.filter((d) => d.state === 'progressing');
  changed();
}

module.exports = { attach, list, summary, action, clearPrivate, get, resumable };
