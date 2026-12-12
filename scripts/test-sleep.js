'use strict';
// Self-check for tab sleeping: idle time counts from when you leave a tab, and
// "Keep active" tabs never sleep. Run: npx electron scripts/test-sleep.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { app, BrowserWindow, session } = require('electron');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-test-'))); // before data.js reads it
const data = require('../src/main/data');
const { TabManager } = require('../src/main/tabs');

app.whenReady().then(() => {
  try {
    const noop = () => {};
    const hooks = new Proxy({ radius: () => 0, themeBg: () => '#fff' }, { get: (o, k) => o[k] || noop });
    const tabs = new TabManager(new BrowserWindow({ show: false }), session.fromPartition('test'), hooks);
    const open = (init) => tabs.create({ url: 'about:blank', background: true, init });
    const hourAgo = () => Date.now() - 60 * 60 * 1000;
    data.settings.data.sleepMinutes = 30;

    const read = tabs.create({ url: 'about:blank' });
    const beside = open();
    tabs.split(beside.id);
    const idle = open();
    const kept = open();
    tabs.setKeepActive(kept, true);
    for (const t of tabs.tabs) t.lastActive = hourAgo(); // an hour spent on the split
    tabs.create({ url: 'about:blank' }); // leave it
    tabs.sleepIdle();
    assert.ok(read.wc, 'a tab you just left is awake');
    assert.ok(beside.wc, 'so is the one beside it in a split');
    assert.ok(!idle.wc, 'a tab idle past the limit sleeps');
    assert.ok(kept.wc, 'a "Keep active" tab stays awake');

    read.lastActive = hourAgo();
    tabs.sleepIdle();
    assert.ok(!read.wc, 'a tab left long ago sleeps');
    tabs.setKeepActive(read, true);
    assert.ok(read.wc, 'keeping a sleeping tab active wakes it');

    read.audible = true;
    read.lastActive = hourAgo();
    tabs.setKeepActive(read, false);
    tabs.sleepIdle();
    read.audible = false;
    tabs.sleepIdle();
    assert.ok(read.wc, 'idle time starts over once the sound stops');
    tabs.setKeepActive(read, true);

    const saved = JSON.parse(JSON.stringify(tabs.sessionData().tabs));
    assert.deepStrictEqual(saved.map((t) => !!t.keepActive), [true, false, false, true, false], 'saved with the session');
    assert.ok(open(saved[0]).wc, 'restored awake');
    assert.ok(!open(saved[1]).wc, 'other tabs still wait until opened');
    tabs.close(kept.id);
    assert.ok(tabs.reopenClosed().keepActive, 'kept when reopened');
    console.log('tab sleep: ok');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  app.exit(process.exitCode || 0);
});
