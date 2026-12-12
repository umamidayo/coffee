'use strict';
// node scripts/test-updater.js: when Coffee looks for updates, and that a failed check is tried again soon.
const assert = require('assert');
const { EventEmitter } = require('events');
const { mock } = require('node:test');
const Module = require('module');

let checks = 0;
let result = 'error';
const autoUpdater = Object.assign(new EventEmitter(), {
  checkForUpdates() {
    checks++;
    if (result === 'error') autoUpdater.emit('error', new Error('net::ERR_INTERNET_DISCONNECTED'));
    else autoUpdater.emit(result, { version: '9.9.9' });
    return Promise.resolve();
  },
});
const load = Module._load;
Module._load = (id, ...rest) => (id === 'electron' ? { app: { isPackaged: true } } : id === 'electron-updater' ? { autoUpdater } : load(id, ...rest));
mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
const updater = require('../src/main/updater');

const MIN = 60 * 1000;
updater.init(() => {});
mock.timers.tick(8000);
assert.strictEqual(checks, 1, 'checks by itself shortly after launch');
assert.strictEqual(updater.status.state, 'error');
mock.timers.tick(10 * MIN);
assert.strictEqual(checks, 2, 'a failed check is tried again after 10 minutes');
result = 'update-not-available';
mock.timers.tick(10 * MIN);
assert.strictEqual(checks, 3);
mock.timers.tick(60 * MIN);
assert.strictEqual(checks, 3, 'no more retries once a check works');
result = 'update-downloaded';
mock.timers.tick(240 * MIN);
assert.strictEqual(updater.status.state, 'ready', 'found by the regular check, every 4 hours');
const before = checks;
mock.timers.tick(600 * MIN);
assert.strictEqual(checks, before, 'nothing more to check once an update is ready');
console.log('updater: ok');
process.exit(0);
