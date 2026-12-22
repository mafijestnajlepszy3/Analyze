// Aplikacja desktopowa: ta sama strona co na GitHub Pages + natywny Stockfish 19 (dużo szybszy niż WASM).
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

let win = null;
let sf = null;

function enginePath() {
  const dir = app.isPackaged ? path.join(process.resourcesPath, 'engine') : path.join(__dirname, 'engine');
  const file = path.join(dir, process.platform === 'win32' ? 'stockfish.exe' : 'stockfish');
  return fs.existsSync(file) ? file : null;
}

function stopEngine() {
  if (!sf) return;
  try { sf.stdin.write('quit\n'); } catch { }
  const p = sf; sf = null;
  setTimeout(() => { try { p.kill(); } catch { } }, 500);
}

ipcMain.handle('engine:start', () => {
  stopEngine();
  const exe = enginePath();
  if (!exe) return { ok: false, error: 'brak pliku silnika' };
  try {
    sf = spawn(exe, [], { cwd: path.dirname(exe), windowsHide: true });
  } catch (e) {
    return { ok: false, error: String(e && e.message || e) };
  }
  const proc = sf;
  let buf = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', chunk => {
    buf += chunk;
    const parts = buf.split(/\r?\n/);
    buf = parts.pop();
    if (parts.length && win && !win.isDestroyed()) win.webContents.send('engine:lines', parts);
  });
  proc.on('exit', code => { if (sf === proc) sf = null; if (win && !win.isDestroyed()) win.webContents.send('engine:exit', code); });
  proc.on('error', e => { if (win && !win.isDestroyed()) win.webContents.send('engine:exit', String(e.message || e)); });
  return { ok: true, cpus: os.cpus().length, memMB: Math.round(os.totalmem() / 1048576) };
});
ipcMain.on('engine:send', (_e, cmd) => { if (sf) { try { sf.stdin.write(String(cmd) + '\n'); } catch { } } });
ipcMain.on('engine:kill', () => stopEngine());

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 600,
    title: 'Analizator partii', backgroundColor: '#302e2b', autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  // linki (np. do partii na chess.com) otwieramy w zwykłej przeglądarce
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.on('closed', () => { win = null; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { stopEngine(); app.quit(); });
app.on('before-quit', stopEngine);
