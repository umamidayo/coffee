'use strict';
// Self-check: with extensions on, only an extension asking for it closes or switches
// tabs; sleeping, waking, or opening one in the background must not. Run: npx electron scripts/test-extension-tabs.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { app, BrowserWindow, WebContentsView, session } = require('electron');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'coffee-test-'))); // before data.js reads it
const ext = require('../src/main/extensions');
const { TabManager } = require('../src/main/tabs');

app.whenReady().then(async () => {
  try {
    const ses = session.fromPartition('test');
    const win = new BrowserWindow({ show: false });
    const noop = () => {};
    const tabs = new TabManager(win, ses, new Proxy({
      radius: () => 0, themeBg: () => '#fff', activated: (t) => ext.tabSelected(t),
      viewCreated: (t) => ext.tabCreated(t, win),
      viewDestroyed: (t) => ext.tabRemoved(t),
    }, { get: (o, k) => o[k] || noop }));
    const api = await ext.init({
      ses, uiSession: session.defaultSession, win: () => win, tabs: () => tabs, windows: () => [{ win, tabs }],
      findTab: (wc) => tabs.byWebContents(wc), newWindow: noop, confirmInstall: noop,
    });
    const early = tabs.create({ url: 'about:blank' });
    const open = () => tabs.create({ url: 'about:blank', background: true });
    const [slept, swapped, handed, removed] = [open(), open(), open(), open()];
    assert.strictEqual(tabs.active, early, 'a background tab stays in the background');
    assert.strictEqual(api.ctx.store.getActiveTabFromWindow(win), early.wc, 'and extensions are told so');
    tabs.create({ url: 'about:blank' });
    const front = tabs.active;

    slept.sleep();
    assert.ok(tabs.get(slept.id), 'a tab put to sleep stays open');
    tabs.setKeepActive(slept, true);
    assert.strictEqual(tabs.active, front, 'waking a tab does not switch to it');
    swapped.takeView(new WebContentsView({ webPreferences: { session: ses } })); // Glance, "Back to tab"
    assert.ok(tabs.get(swapped.id), 'a tab given another page stays open');
    handed.handoff({ url: 'about:blank#next' }); // leaving a page with a popped-out video
    assert.ok(tabs.get(handed.id), 'a tab that hands off its page stays open');
    api.ctx.store.removeTab(removed.wc); // what chrome.tabs.remove() runs
    assert.ok(!tabs.get(removed.id), 'an extension can still close a tab');
    api.ctx.store.setActiveTab(slept.wc); // what chrome.tabs.update({ active: true }) runs
    assert.strictEqual(tabs.active, slept, 'an extension can still switch tabs');
    assert.strictEqual(tabs.tabs.length, 5);
    console.log('extension tabs: ok');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  app.exit(process.exitCode || 0);
});
