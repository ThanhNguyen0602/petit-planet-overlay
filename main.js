// Petit Planet Overlay - tiến trình chính (Electron main process)
const { app, BrowserWindow, globalShortcut, ipcMain, screen, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

const STATE_FILE = () => path.join(app.getPath('userData'), 'overlay-state.json');
const WIN_W = 380;
const WIN_H = 560;
const MARGIN = 16;

let win = null;
let clickThrough = false;

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8'));
  } catch {
    return null;
  }
}

function writeState(state) {
  // Ghi ra file tạm rồi đổi tên để không bị hỏng file nếu app tắt giữa chừng
  const tmp = STATE_FILE() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE());
}

function createWindow() {
  const saved = readState();
  const { workArea } = screen.getPrimaryDisplay();
  const bounds = saved?.window || {
    width: WIN_W,
    height: WIN_H,
    x: workArea.x + workArea.width - WIN_W - MARGIN,
    y: workArea.y + MARGIN,
  };

  win = new BrowserWindow({
    ...bounds,
    minWidth: 280,
    minHeight: 220,
    frame: false,
    transparent: true,
    resizable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Mức 'screen-saver' giúp cửa sổ nằm trên game chạy borderless/windowed
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  const saveBounds = () => {
    if (!win || win.isDestroyed()) return;
    const state = readState() || {};
    state.window = win.getBounds();
    writeState(state);
  };
  win.on('moved', saveBounds);
  win.on('resized', saveBounds);
}

function setClickThrough(on) {
  clickThrough = on;
  // forward: true để chuột vẫn đi xuyên xuống game
  win.setIgnoreMouseEvents(on, { forward: true });
  win.webContents.send('click-through', on);
}

function registerShortcuts() {
  // Ẩn/hiện overlay
  globalShortcut.register('CommandOrControl+Shift+O', () => {
    if (win.isVisible()) win.hide();
    else win.showInactive();
  });
  // Mở ô tìm kiếm nhanh (tự tắt chế độ xuyên chuột)
  globalShortcut.register('CommandOrControl+Shift+F', () => {
    if (clickThrough) setClickThrough(false);
    win.show();
    win.focus();
    win.webContents.send('focus-search');
  });
  // Bật/tắt chế độ xuyên chuột (click không bị overlay chặn)
  globalShortcut.register('CommandOrControl+Shift+L', () => setClickThrough(!clickThrough));
  // Thoát app
  globalShortcut.register('CommandOrControl+Shift+Q', () => app.quit());
}

ipcMain.handle('state:load', () => readState());
ipcMain.handle('state:save', (_e, data) => {
  const state = readState() || {};
  state.data = data;
  writeState(state);
  return true;
});
ipcMain.handle('win:opacity', (_e, v) => win.setOpacity(Math.min(1, Math.max(0.2, v))));
ipcMain.handle('win:minimize', () => win.hide());
ipcMain.handle('win:quit', () => app.quit());
ipcMain.handle('win:clickthrough', (_e, on) => setClickThrough(!!on));
ipcMain.handle('file:export', async (_e, json) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: 'petit-planet-du-lieu.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, json, 'utf8');
  return true;
});
ipcMain.handle('file:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths[0]) return null;
  return fs.readFileSync(filePaths[0], 'utf8');
});

app.whenReady().then(() => {
  createWindow();
  registerShortcuts();
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
