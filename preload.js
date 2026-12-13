// Cầu nối an toàn giữa giao diện và tiến trình chính
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  loadState: () => ipcRenderer.invoke('state:load'),
  saveState: (data) => ipcRenderer.invoke('state:save', data),
  setOpacity: (v) => ipcRenderer.invoke('win:opacity', v),
  minimize: () => ipcRenderer.invoke('win:minimize'),
  quit: () => ipcRenderer.invoke('win:quit'),
  setClickThrough: (on) => ipcRenderer.invoke('win:clickthrough', on),
  exportJson: (json) => ipcRenderer.invoke('file:export', json),
  importJson: () => ipcRenderer.invoke('file:import'),
  failedShortcuts: () => ipcRenderer.invoke('shortcuts:failed'),
  onFocusSearch: (cb) => ipcRenderer.on('focus-search', cb),
  onClickThrough: (cb) => ipcRenderer.on('click-through', (_e, on) => cb(on)),
});
