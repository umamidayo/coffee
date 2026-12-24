'use strict';
// Self-check: the client hint headers say the same as navigator.userAgentData
// (an Electron upgrade can change either), and only Google sign-in and YouTube
// get the honest identity. Run: npx electron scripts/test-client-hints.js
const http = require('http');
const assert = require('assert');
const { app, BrowserWindow } = require('electron');
const { CLIENT_HINTS, HONEST_HOSTS } = require('../src/main/compat');

app.whenReady().then(async () => {
  try {
    for (const h of ['accounts.google.com', 'accounts.youtube.com', 'youtube.com', 'www.youtube.com', 'music.youtube.com', 'www.youtube-nocookie.com', 'rr4---sn-abc.googlevideo.com']) assert(HONEST_HOSTS.test(h), h);
    for (const h of ['', 'www.google.com', 'notyoutube.com', 'youtube.com.example.org', 'myaccounts.google.com']) assert(!HONEST_HOSTS.test(h), h);
    // Pages only see userAgentData on a secure origin; this computer counts as one.
    const server = http.createServer((_q, r) => r.end()).listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    const win = new BrowserWindow({ show: false });
    await win.loadURL(`http://127.0.0.1:${server.address().port}/`);
    const seen = await win.webContents.executeJavaScript('navigator.userAgentData.toJSON()');
    assert.deepStrictEqual(CLIENT_HINTS, {
      'sec-ch-ua': seen.brands.map((b) => `"${b.brand}";v="${b.version}"`).join(', '),
      'sec-ch-ua-mobile': seen.mobile ? '?1' : '?0',
      'sec-ch-ua-platform': `"${seen.platform}"`,
    });
    console.log('client hints: ok', CLIENT_HINTS['sec-ch-ua']);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  app.exit(process.exitCode || 0);
});
