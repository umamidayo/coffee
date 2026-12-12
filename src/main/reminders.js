'use strict';
// Reminders: "tell me at 5 PM", with a page to go back to if there is one.
// They only ring while Coffee is running; ones missed ring at the next start.
const SOUNDS = ['none', 'chime', 'bell', 'soft'];
const REPEATS = ['none', 'daily', 'weekdays'];
const MAX = 100;
const SNOOZE = 5 * 60 * 1000;
const LATE = 2 * 60 * 1000;          // this long after its time, it counts as missed
const CHECK = 30 * 1000;             // look at the clock at least this often: timers stop while the computer sleeps
const FARTHEST = 2 * 366 * 86400000;

const weekend = (t) => [0, 6].includes(new Date(t).getDay());

/** The next time a repeating reminder rings after `now`, at the same time of day. */
function nextAt(at, repeat, now) {
  const d = new Date(at);
  do d.setDate(d.getDate() + 1); while (d.getTime() <= now || (repeat === 'weekdays' && weekend(d)));
  return d.getTime();
}

/** A reminder made of what came in, or null if it has no text or no sensible time. */
function clean(r, now) {
  const text = String((r && r.text) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  let at = Number(r && r.at);
  if (!text || !Number.isFinite(at) || at <= 0 || at > now + FARTHEST) return null;
  const repeat = REPEATS.includes(r.repeat) ? r.repeat : 'none';
  if (repeat === 'weekdays' && weekend(at)) at = nextAt(at, repeat, now);
  let url = '';
  try { const u = new URL(r.url); if (/^https?:$/.test(u.protocol)) url = u.href; } catch { /* no page */ }
  return { text, at, url, repeat, open: !!r.open && !!url, sound: SOUNDS.includes(r.sound) ? r.sound : 'none' };
}

class Reminders {
  /**
   * `store` keeps the list ({ data: [], save() }). `ring(items)` is called with
   * the ones whose time has come; `changed()` after anything in the list changes.
   */
  constructor(store, { ring, changed, now = Date.now }) {
    Object.assign(this, { store, ring, changed, now, timer: null, seq: 0 });
    store.data = store.data.filter((r) => r && r.id && r.text && Number.isFinite(r.at));
  }

  newId() { return `${this.now().toString(36)}${(this.seq++).toString(36)}`; }

  /** Still to come, soonest first. */
  get waiting() { return this.store.data.filter((r) => !r.ringing).sort((a, b) => a.at - b.at); }

  /** Rung, and waiting for an answer. */
  get ringing() { return this.store.data.filter((r) => r.ringing); }

  start() {
    const missed = this.ringing; // Coffee closed before these were answered
    for (const r of missed) r.late = true;
    if (missed.length) this.ring(missed);
    this.tick();
  }

  save() {
    this.store.save();
    this.changed();
    this.schedule();
  }

  schedule() {
    clearTimeout(this.timer);
    const next = this.waiting[0];
    if (next) this.timer = setTimeout(() => this.tick(), Math.max(0, Math.min(CHECK, next.at - this.now())));
  }

  tick() {
    const now = this.now();
    const due = this.waiting.filter((r) => r.at <= now);
    const rang = due.map((r) => {
      const late = now - r.at > LATE;
      if (r.repeat === 'none') return Object.assign(r, { ringing: true, late });
      // A repeating one moves on to its next time, and a copy of it rings (in place of one never answered).
      this.store.data = this.store.data.filter((x) => x.from !== r.id);
      const copy = { ...r, id: this.newId(), from: r.id, repeat: 'none', ringing: true, late };
      this.store.data.push(copy);
      r.at = nextAt(r.at, r.repeat, now);
      return copy;
    });
    if (rang.length) { this.save(); this.ring(rang); } else this.schedule();
  }

  /** Returns the reminder, or null if it isn't one (or there are too many). */
  add(input) {
    const r = clean(input, this.now());
    if (!r || this.store.data.length >= MAX) return null;
    r.id = this.newId();
    this.store.data.push(r);
    this.save();
    return r;
  }

  remove(id) {
    this.store.data = this.store.data.filter((r) => r.id !== id);
    this.save();
  }

  snooze(id) {
    const r = this.ringing.find((x) => x.id === id);
    if (!r) return;
    // It already opened its page once; next time it only reminds.
    Object.assign(r, { at: this.now() + SNOOZE, ringing: false, late: false, open: false });
    this.save();
  }
}

module.exports = { Reminders, clean, nextAt, SOUNDS, MAX };
