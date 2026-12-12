'use strict';
// Checks reminders (times, repeats, snooze, missed ones) and what the new tab
// page may save. Run: node scripts/test-reminders.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Reminders, clean, nextAt } = require('../src/main/reminders');
const newtab = require('../src/main/newtab');

const MIN = 60000;
const t = (...a) => new Date(...a).getTime();
let now = t(2026, 11, 11, 9, 0); // a Friday
const make = (data = []) => {
  const rung = [];
  const store = { data, save() {} };
  const r = new Reminders(store, { ring: (items) => rung.push(...items), changed() {}, now: () => now });
  return { r, rung, store };
};

// --- what's accepted ---
assert.equal(clean({ text: '  ', at: now + MIN }, now), null);
assert.equal(clean({ text: 'x', at: 'soon' }, now), null);
assert.equal(clean({ text: 'x', at: now + 1e15 }, now), null);
assert.equal(clean({ text: 'x', at: now + MIN, url: 'javascript:alert(1)' }, now).url, '');
assert.equal(clean({ text: 'x', at: now + MIN, url: 'coffee://settings/' }, now).url, '');
assert.equal(clean({ text: 'x', at: now + MIN, open: true }, now).open, false, 'nothing to open without a page');
assert.equal(clean({ text: 'x', at: now + MIN, sound: '../x', repeat: 'hourly' }, now).sound, 'none');

// --- repeats keep the time of day, over weekends and clock changes ---
assert.equal(nextAt(t(2026, 11, 11, 9), 'weekdays', now), t(2026, 11, 14, 9), 'Friday, then Monday');
assert.equal(nextAt(t(2026, 11, 11, 9), 'daily', now), t(2026, 11, 12, 9));
assert.equal(nextAt(t(2026, 2, 7, 9), 'daily', t(2026, 2, 7, 9)), t(2026, 2, 8, 9), 'a clock change');
assert.equal(nextAt(t(2026, 0, 1, 9), 'daily', now), t(2026, 11, 12, 9), 'catches up in one go');
assert.equal(clean({ text: 'x', at: t(2026, 11, 12, 9), repeat: 'weekdays' }, now).at, t(2026, 11, 14, 9), 'not on a Saturday');

// --- ringing, snoozing, done ---
{
  const { r, rung } = make();
  const a = r.add({ text: 'Tea', at: now + 5 * MIN, url: 'https://tea.test/', open: true });
  r.tick();
  assert.equal(rung.length, 0);
  now += 5 * MIN;
  r.tick();
  r.tick();
  assert.equal(rung.length, 1, 'rings once');
  assert.equal(rung[0].late, false);
  r.snooze(a.id);
  assert.equal(r.waiting[0].at, now + 5 * MIN);
  assert.equal(r.waiting[0].open, false, "doesn't open the page twice");
  now += 5 * MIN;
  r.tick();
  assert.equal(rung.length, 2);
  r.remove(a.id);
  assert.equal(r.store.data.length, 0);
  clearTimeout(r.timer);
}
// --- a repeating one goes on, and unanswered copies don't pile up ---
{
  const { r, rung } = make();
  r.add({ text: 'Stand up', at: now + MIN, repeat: 'daily' });
  for (let i = 0; i < 4; i++) { now += 24 * 60 * MIN; r.tick(); }
  assert.equal(rung.length, 4);
  assert.equal(r.ringing.length, 1);
  assert.equal(r.waiting.length, 1);
  assert.ok(r.waiting[0].at > now);
  clearTimeout(r.timer);
}
// --- missed while Coffee was closed, or never answered ---
{
  const { r, rung } = make([
    { id: 'a', text: 'Missed', at: now - 60 * MIN, repeat: 'none', sound: 'none' },
    { id: 'b', text: 'Unanswered', at: now - 90 * MIN, repeat: 'none', ringing: true, sound: 'none' },
    { broken: true }, null,
  ]);
  r.start();
  assert.deepEqual(rung.map((x) => [x.id, x.late]), [['b', true], ['a', true]]);
  clearTimeout(r.timer);
}

// --- the new tab page's settings and notes ---
const look = newtab.clean({ bg: '../../x', dim: 999, name: 'x'.repeat(99), count: 5, junk: 1, own: { file: '../a' }, mine: [1], clock: 0 });
assert.equal(look.bg, 'plain');
assert.equal(look.dim, 70);
assert.equal(look.name.length, 30);
assert.equal(look.count, 8);
assert.equal(look.clock, false);
assert.equal(look.own, null);
assert.deepEqual(look.mine, []);
assert.ok(!('junk' in look));
const notes = [{ id: '1', t: 'a', c: 0 }, { id: '3', t: 'c', c: 0 }];
assert.ok(newtab.saveNote(notes, { id: '2', t: 'b', c: 7, at: 1 }));
assert.deepEqual(notes.map((n) => n.id + n.c), ['10', '22', '30']);
assert.equal(newtab.saveNote(notes, { t: 'no id' }), false);

// --- a background of your own ---
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-bg-'));
  const keep = path.join(dir, 'kept');
  const file = path.join(dir, 'a.mp4');
  fs.writeFileSync(file, '0123456789');
  const { own } = await newtab.keepBackground(file, keep);
  assert.equal(own.type, 'video');
  const get = async (range) => { const r = await newtab.serveBackground(own, keep, range); return [r.status, await r.text(), r.headers.get('content-range')]; };
  assert.deepEqual(await get(), [200, '0123456789', null]);
  assert.deepEqual(await get('bytes=2-4'), [206, '234', 'bytes 2-4/10']);
  assert.deepEqual(await get('bytes=7-'), [206, '789', 'bytes 7-9/10']);
  assert.deepEqual(await get('bytes=-2'), [206, '89', 'bytes 8-9/10']);
  assert.equal((await get('bytes=50-'))[0], 416);
  assert.equal((await newtab.serveBackground({ file: '../a.mp4' }, keep)).status, 404);
  fs.writeFileSync(path.join(dir, 'b.svg'), 'x');
  assert.ok((await newtab.keepBackground(path.join(dir, 'b.svg'), keep)).error);
  fs.truncateSync(file, 201 * 1024 * 1024);
  assert.match((await newtab.keepBackground(file, keep)).error, /too big/);
  assert.deepEqual(fs.readdirSync(keep), [own.file], 'a refused file leaves the last one in place');
  fs.rmSync(dir, { recursive: true });
  console.log('reminders and new tab page: ok');
})();
