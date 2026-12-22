// Bezpieczny most: strona może tylko wysyłać komendy UCI do Stockfisha i odbierać jego odpowiedzi.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nativeEngine', {
  start: () => ipcRenderer.invoke('engine:start'),
  send: cmd => ipcRenderer.send('engine:send', String(cmd)),
  kill: () => ipcRenderer.send('engine:kill'),
  onLines: cb => { const f = (_e, lines) => cb(lines); ipcRenderer.on('engine:lines', f); return () => ipcRenderer.removeListener('engine:lines', f); },
  onExit: cb => { const f = (_e, code) => cb(code); ipcRenderer.on('engine:exit', f); return () => ipcRenderer.removeListener('engine:exit', f); },
});
