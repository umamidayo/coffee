'use strict';
// The new tab page: how it looks, its own shortcuts, notes, and a background
// picture or video of your own. Everything stays on this computer.
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');

const BACKGROUNDS = ['plain', 'warm', 'dusk', 'green', 'hills', 'sea', 'night', 'waves', 'stars', 'rain', 'aurora', 'forest'];
const COLORS = 5; // note colors, in newtab.js (the page)
const MAX_NOTES = 60;
const MAX_MINE = 12;
const DEFAULTS = {
  look: 'simple',    // the ready-made look in use ('' = changed by hand)
  bg: 'plain',       // one of BACKGROUNDS, or 'own'
  own: null,         // your background: { file, type: 'image' | 'video', v }
  dim: 20,           // how much pictures are darkened, in percent
  day: false,        // the background follows the time of day
  move: null,        // moving backgrounds move (null = unless Windows has animations off)
  clock: true,
  font: 'light',
  h24: null,         // 24-hour clock (null = as Windows does)
  greet: true,
  name: '',
  search: false,
  mode: 'auto',      // shortcuts: 'auto' (most visited) or 'mine'
  mine: [],          // [{ url, title }]
  count: 8,
  round: false,
  note: false,
  rem: false,
};
const FLAGS = ['day', 'clock', 'greet', 'search', 'round', 'note', 'rem'];

/** `patch` applied to `cur`, with anything that makes no sense left out. */
function clean(patch, cur = DEFAULTS) {
  const p = patch && typeof patch === 'object' ? patch : {};
  const out = { ...DEFAULTS, ...cur };
  const has = (k) => Object.hasOwn(p, k);
  for (const k of FLAGS) if (has(k)) out[k] = !!p[k];
  for (const k of ['move', 'h24']) if (has(k)) out[k] = p[k] === null ? null : !!p[k];
  if (has('look')) out.look = ['simple', 'cozy', 'focus'].includes(p.look) ? p.look : '';
  if (has('bg') && (BACKGROUNDS.includes(p.bg) || (p.bg === 'own' && out.own))) out.bg = p.bg;
  if (has('dim') && Number.isFinite(Number(p.dim))) out.dim = Math.max(0, Math.min(70, Math.round(Number(p.dim))));
  if (has('font') && ['light', 'bold', 'serif'].includes(p.font)) out.font = p.font;
  if (has('name')) out.name = String(p.name || '').trim().slice(0, 30);
  if (has('mode')) out.mode = p.mode === 'mine' ? 'mine' : 'auto';
  if (has('count')) out.count = Number(p.count) === 4 ? 4 : 8;
  return out;
}

/** Add one of your own shortcuts. `url` is already a full address. */
function addMine(cur, url, title) {
  const mine = (cur.mine || []).filter((m) => m.url !== url);
  if (mine.length >= MAX_MINE) return null;
  return { ...cur, mine: [...mine, { url, title: String(title || '').trim().slice(0, 40) || new URL(url).hostname.replace(/^www\./, '') }] };
}

/** Save a note: a new one, or new text or color for one there already. False if there's no room. */
function saveNote(list, p) {
  const id = String((p && p.id) || '').slice(0, 40);
  if (!id) return false;
  const t = String(p.t ?? '').slice(0, 4000);
  const c = Math.abs(Math.trunc(Number(p.c) || 0)) % COLORS;
  const had = list.find((n) => n.id === id);
  if (had) { had.t = t; had.c = c; return true; }
  if (list.length >= MAX_NOTES) return false;
  const at = Number.isInteger(p.at) ? Math.max(0, Math.min(p.at, list.length)) : list.length; // Undo puts it back in place
  list.splice(at, 0, { id, t, c });
  return true;
}

// ---- A background of your own ----------------------------------------------

const IMAGES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp' };
const VIDEOS = { mp4: 'video/mp4', webm: 'video/webm' };
const MAX_IMAGE = 40 * 1024 * 1024;
const MAX_VIDEO = 200 * 1024 * 1024;
const extOf = (file) => path.extname(file).slice(1).toLowerCase();

/** Copy a chosen file into `dir` (so it still works if the original moves). Returns { own } or { error }. */
async function keepBackground(file, dir) {
  const ext = extOf(file);
  const type = IMAGES[ext] ? 'image' : VIDEOS[ext] ? 'video' : null;
  if (!type) return { error: 'Choose a picture, a GIF, or an MP4 or WebM video.' };
  try {
    const { size } = await fs.promises.stat(file);
    const max = type === 'video' ? MAX_VIDEO : MAX_IMAGE;
    if (size > max) return { error: `That ${type === 'video' ? 'video' : 'picture'} is too big. Choose one under ${max / 1024 / 1024} MB.` };
    const v = Date.now();
    const name = `${v}.${ext}`;
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.copyFile(file, path.join(dir, name));
    // Only now is the last one no longer needed.
    for (const old of await fs.promises.readdir(dir)) if (old !== name) await fs.promises.rm(path.join(dir, old), { force: true }).catch(() => {});
    return { own: { file: name, type, v } };
  } catch {
    return { error: "Coffee couldn't open that file." };
  }
}

/** Your background as a response, in parts when asked (videos are read that way). */
async function serveBackground(own, dir, range) {
  const none = () => new Response('Not found', { status: 404 });
  if (!own || !/^\d+\.[a-z0-9]+$/.test(own.file || '')) return none();
  const file = path.join(dir, own.file);
  let size;
  try { ({ size } = await fs.promises.stat(file)); } catch { return none(); }
  const headers = { 'Content-Type': IMAGES[extOf(file)] || VIDEOS[extOf(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || '');
  let start = 0;
  let end = size - 1;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); } else start = Math.max(0, size - Number(m[2]));
    if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = String(end - start + 1);
  return new Response(size ? Readable.toWeb(fs.createReadStream(file, { start, end })) : '', { status: headers['Content-Range'] ? 206 : 200, headers });
}

module.exports = { DEFAULTS, IMAGES, VIDEOS, clean, addMine, saveNote, keepBackground, serveBackground };
