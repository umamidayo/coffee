'use strict';
// Site compatibility shims.
//
// Google sign-in ("This browser or app may not be secure"): Google rejects
// any browser identity that doesn't match what its scripts observe. Coffee
// presents a clean Chrome user agent everywhere (Electron/app tokens removed),
// and on Google's sign-in pages that disguise is exactly what gets rejected,
// as is a Firefox disguise. The honest identity passes: Electron's own,
// unmodified user agent, and no client hint headers. So on Google's
// sign-in hosts, Coffee says what it really is. See
// https://github.com/stablyai/orca/pull/36519 for measurements of each variant.
//
// YouTube ("Something went wrong. Refresh or try again later."): it runs the same
// kind of check while a video plays, and stops sending video after 60 seconds when
// the check fails, with or without ad blocking. The honest identity passes there
// too, so YouTube and its video servers get it as well. Every other site keeps
// the normal Chrome identity.
//
// Client hints: Chromium sends sec-ch-ua headers with every secure request, but
// Electron leaves them out while still telling pages about them (through
// navigator.userAgentData). Bot checks such as Cloudflare's notice that and get
// stuck on "Verify you are human", so Coffee adds them, saying what pages see.
const path = require('path');
const { app, ipcMain } = require('electron');

// preload/compat.js has the same list.
const HONEST_HOSTS = /^accounts\.google\.com$|(^|\.)(youtube|youtube-nocookie|googlevideo)\.com$/;
const PRELOAD = path.join(__dirname, '..', 'preload', 'compat.js');

function hostOf(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}

// Chromium's own brand list: its name plus a made-up one that changes with each
// version (GetGreasedUserAgentBrandVersion in Chromium's user_agent_utils.cc).
// scripts/test-client-hints.js checks it against the running Chromium.
const major = parseInt(process.versions.chrome, 10);
const odd = [' ', '(', ':', '-', '.', '/', ')', ';', '=', '?', '_'];
const brands = [
  `"Not${odd[major % 11]}A${odd[(major + 1) % 11]}Brand";v="${['8', '99', '24'][major % 3]}"`,
  `"Chromium";v="${major}"`,
];
if (major % 2) brands.reverse();
const CLIENT_HINTS = {
  'sec-ch-ua': brands.join(', '),
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"', // the only system Coffee is built for
};

const sessions = new Set();
let honestUA = '';

/** Install the request and page fixes on a session (normal or private). Idempotent. */
function attach(ses) {
  if (sessions.has(ses)) return;
  sessions.add(ses);
  ses.webRequest.onBeforeSendHeaders({ urls: ['https://*/*'] }, (details, callback) => {
    const headers = details.requestHeaders;
    if (HONEST_HOSTS.test(hostOf(details.url))) headers['User-Agent'] = honestUA;
    else Object.assign(headers, CLIENT_HINTS);
    callback({ requestHeaders: headers });
  });
  ses.registerPreloadScript({ type: 'frame', filePath: PRELOAD });
}

/** One-time setup. @param electronUA the untouched Electron user agent */
function setup(ses, electronUA) {
  honestUA = electronUA;

  // The page's navigator.userAgent must match the header.
  ipcMain.on('compat:identity', (e) => {
    const url = e.senderFrame ? e.senderFrame.url : '';
    e.returnValue = HONEST_HOSTS.test(hostOf(url)) ? { ua: honestUA } : null;
  });

  // Google remembers a rejection in the sign-in site's stored data, so a
  // profile rejected once (e.g. under an older Coffee) keeps being rejected.
  // When the rejection page shows up, wipe that data once and restart sign-in.
  app.on('web-contents-created', (_e, wc) => {
    wc.on('did-navigate', (_ev, url) => {
      if (sessions.has(wc.session) && /^https:\/\/accounts\.google\.com\/(v3\/)?signin\/rejected/.test(url)) recoverSignin(wc.session, wc);
    });
  });

  attach(ses);
}

let lastRecovery = 0;
async function recoverSignin(ses, wc) {
  if (Date.now() - lastRecovery < 10 * 60 * 1000) return; // once per 10 min: never loop
  lastRecovery = Date.now();
  try {
    await ses.clearStorageData({ origin: 'https://accounts.google.com' });
    await ses.clearStorageData({ origin: 'https://accounts.youtube.com' });
    await ses.clearCache();
  } catch { /* best effort */ }
  if (wc.isDestroyed()) return;
  // Go back to where the sign-in started (keeps the "continue" target).
  let restart = 'https://accounts.google.com/signin';
  try {
    const entries = wc.navigationHistory.getAllEntries();
    const start = entries.find((e) => /^https:\/\/accounts\.google\.com\//.test(e.url) && !/\/rejected/.test(e.url));
    if (start) restart = start.url;
  } catch { /* ignore */ }
  wc.loadURL(restart).catch(() => {});
}

module.exports = { setup, attach, HONEST_HOSTS, CLIENT_HINTS };
