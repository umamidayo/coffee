'use strict';
// Self-check for popups.js: popups need a click, always show their address and a
// title bar, and sites can't reach coffee:// pages. Run: npx electron scripts/test-popups.js
const http = require('http');
const assert = require('assert');
const { app, BrowserWindow, ipcMain, protocol, session } = require('electron');
const popups = require('../src/main/popups');

protocol.registerSchemesAsPrivileged([{ scheme: 'coffee', privileges: { standard: true, secure: true } }]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const POPUP = "window.open('/child', '', 'width=420,height=320,frame=no,alwaysOnTop=yes,transparent=yes,skipTaskbar=yes,opacity=0.1,closable=no')";

app.on('window-all-closed', () => {});
ipcMain.on('theme:sync', (e) => { e.returnValue = null; }); // the popup's bar asks for it, and waits
app.whenReady().then(async () => {
  const srv = http.createServer((q, r) => {
    if (q.url === '/redir') { r.writeHead(302, { location: 'coffee://settings/' }); return r.end(); }
    r.setHeader('content-type', 'text/html; charset=utf-8');
    const frame = `<iframe src="http://127.0.0.1:${srv.address().port}/button" style="border:0;width:300px;height:200px"></iframe>`;
    r.end(q.url === '/button' ? `<body style="margin:0"><button style="width:300px;height:200px" onclick="${POPUP};${POPUP}">x</button>`
      : q.url === '/child' ? '<title>‮accounts.google.com</title>' : `<body style="margin:0">${frame}`);
  });
  await new Promise((r) => srv.listen(0, r));
  const site = `http://localhost:${srv.address().port}`;
  const blocked = [];
  const tabs = [];
  try {
    const ses = session.fromPartition('test');
    ses.protocol.handle('coffee', () => new Response('internal'));
    const w = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { session: ses } });
    const wc = w.webContents;
    popups.guard(wc, { session: ses, openTab: (d) => tabs.push(d.url), blocked: (url) => { blocked.push(url); return false; } });
    const others = () => BrowserWindow.getAllWindows().filter((x) => x !== w);

    await wc.loadURL(`${site}/`);
    await wc.executeJavaScript(`${POPUP}; window.open('/child'); 0`);
    await wait(500);
    assert.strictEqual(others().length + tabs.length, 0, 'nothing opens without a click');
    assert.strictEqual(blocked.length, 2, 'and Coffee is told');

    wc.debugger.attach();
    for (const type of ['mousePressed', 'mouseReleased']) await wc.debugger.sendCommand('Input.dispatchMouseEvent', { type, x: 60, y: 60, button: 'left', clickCount: 1 });
    await wait(1500);
    assert.strictEqual(others().length, 1, 'a click (here inside an embedded frame) opens one popup, not two');
    const [child] = others();
    assert.ok(!child.isAlwaysOnTop() && child.getOpacity() === 1 && child.isClosable(), 'the site only picks size and place');
    const page = child.contentView.children[0].webContents;
    const view = child.contentView.children[0].getBounds();
    assert.ok(view.y >= 30 && view.height === 320, 'the page gets the size it asked for, below the bar');
    assert.strictEqual(await child.webContents.executeJavaScript("document.getElementById('address').textContent"), `http://127.0.0.1:${srv.address().port}`, 'the bar shows the address');
    assert.strictEqual(child.getTitle(), `http://127.0.0.1:${srv.address().port} — accounts.google.com`, 'which starts with the real address');
    await page.executeJavaScript(`${POPUP}; 0`);
    await wait(500);
    assert.strictEqual(others().length, 1, 'a popup needs a click too');

    for (const p of [wc, page]) {
      const before = p.getURL();
      await p.executeJavaScript(`location.href = '${site}/redir'; 0`);
      await wait(700);
      assert.strictEqual(p.getURL(), before, 'a redirect to a coffee:// page goes nowhere');
      await p.executeJavaScript("location.href = 'coffee://settings/'; 0");
      await wait(400);
      assert.strictEqual(p.getURL(), before, 'nor does a link');
    }
    await page.executeJavaScript('window.close(); 0').catch(() => {});
    await wait(400);
    assert.strictEqual(others().length, 0, 'a page closing itself closes its window');
    assert.strictEqual(popups.addressOf(`https://accounts.google.com.${'a'.repeat(50)}.evil.test/`).slice(-9), 'evil.test', 'a long address keeps its real end');
    console.log('popups: ok');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
  app.exit(process.exitCode || 0);
});
