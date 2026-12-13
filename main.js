// Petit Planet Overlay - tiến trình chính (Electron main process)
const { app, BrowserWindow, globalShortcut, ipcMain, screen, dialog, Tray, Menu, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const STATE_FILE = () => path.join(app.getPath('userData'), 'overlay-state.json');
const WIN_W = 380;
const WIN_H = 560;
const MARGIN = 16;

let win = null;
let tray = null;
let clickThrough = false;
const failedShortcuts = [];

// Chỉ cho chạy một bản: mở file .exe lần nữa sẽ hiện lại overlay đang chạy thay vì tạo bản thứ hai
// Mã ứng dụng cho Windows: taskbar hiện đúng tên và icon của app (không phải icon Electron)
if (process.platform === 'win32') app.setAppUserModelId('local.petitplanet.overlay');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showOverlay(true));
  app.whenReady().then(() => {
    createWindow();
    registerShortcuts();
    createTray();
  });
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8'));
  } catch {
    return null;
  }
}

// Ghi ra file tạm rồi đổi tên để không bị hỏng file nếu app tắt giữa chừng.
// Trả về true/false thay vì ném lỗi, để giao diện báo được cho người dùng.
function writeState(state) {
  const tmp = STATE_FILE() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, STATE_FILE());
    return true;
  } catch (e) {
    console.error('Không lưu được dữ liệu:', e);
    return false;
  }
}

// Vị trí đã lưu chỉ dùng lại nếu cửa sổ còn nằm trong một màn hình đang cắm
// (tránh trường hợp rút màn hình phụ ra khiến overlay nằm ngoài vùng nhìn thấy)
function isVisibleOnSomeDisplay(b) {
  if (!b || ![b.x, b.y, b.width, b.height].every(Number.isFinite)) return false;
  return screen.getAllDisplays().some(({ workArea: a }) => {
    const w = Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x);
    const h = Math.min(b.y + b.height, a.y + a.height) - Math.max(b.y, a.y);
    return w >= 100 && h >= 50;
  });
}

function createWindow() {
  const saved = readState();
  const { workArea } = screen.getPrimaryDisplay();
  const bounds = isVisibleOnSomeDisplay(saved?.window)
    ? saved.window
    : {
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
    skipTaskbar: false, // có nút trên taskbar: bấm để thu nhỏ / hiện lại
    alwaysOnTop: true,
    hasShadow: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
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
  for (const ev of ['show', 'hide', 'minimize', 'restore']) win.on(ev, updateTrayMenu);
  // Sau khi hiện lại từ taskbar, đặt lại mức "luôn trên cùng" để không bị game che
  win.on('restore', () => win.setAlwaysOnTop(true, 'screen-saver'));
}

// Đang hiện trên màn hình (không bị ẩn, không bị thu nhỏ xuống taskbar)
const isShown = () => win.isVisible() && !win.isMinimized();

function showOverlay(focus = false) {
  if (!win) return;
  if (focus) {
    if (win.isMinimized()) win.restore();
    if (clickThrough) setClickThrough(false);
    win.show();
    win.focus();
  } else {
    // showInactive cũng đưa cửa sổ lên lại khi đang thu nhỏ, mà không lấy focus khỏi game
    win.showInactive();
  }
  win.setAlwaysOnTop(true, 'screen-saver');
}

// Thu nhỏ xuống taskbar thay vì ẩn hẳn, để luôn bấm lại được từ taskbar
function toggleOverlay() {
  if (isShown()) win.minimize();
  else showOverlay();
}

function setClickThrough(on) {
  clickThrough = on;
  // forward: true để chuột vẫn đi xuyên xuống game
  win.setIgnoreMouseEvents(on, { forward: true });
  win.webContents.send('click-through', on);
  updateTrayMenu();
}

function registerShortcuts() {
  const shortcuts = [
    ['CommandOrControl+Shift+O', 'ẩn/hiện overlay', toggleOverlay],
    ['CommandOrControl+Shift+F', 'tra cứu nhanh', () => {
      showOverlay(true);
      win.webContents.send('focus-search');
    }],
    ['CommandOrControl+Shift+L', 'bật/tắt xuyên chuột', () => setClickThrough(!clickThrough)],
    ['CommandOrControl+Shift+Q', 'thoát', () => app.quit()],
  ];
  for (const [accel, label, fn] of shortcuts) {
    // register trả về false khi phím đã bị app khác giữ: ghi lại để báo lên giao diện
    let ok = false;
    try { ok = globalShortcut.register(accel, fn); } catch { ok = false; }
    if (!ok) failedShortcuts.push({ accel: accel.replace('CommandOrControl', 'Ctrl'), label });
  }
}

// Icon ở khay hệ thống: luôn có đường để hiện lại hoặc thoát, kể cả khi phím tắt không dùng được
function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png'));
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('Petit Planet Overlay');
  tray.on('click', toggleOverlay);
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray || !win || win.isDestroyed()) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: isShown() ? 'Thu nhỏ overlay' : 'Hiện overlay', click: toggleOverlay },
    { label: 'Tra cứu nhanh', click: () => { showOverlay(true); win.webContents.send('focus-search'); } },
    { label: 'Xuyên chuột', type: 'checkbox', checked: clickThrough, click: (item) => setClickThrough(item.checked) },
    { type: 'separator' },
    { label: 'Đưa overlay về góc màn hình', click: resetPosition },
    { type: 'separator' },
    { label: 'Thoát', click: () => app.quit() },
  ]));
}

function resetPosition() {
  const { workArea } = screen.getPrimaryDisplay();
  win.setBounds({ width: WIN_W, height: WIN_H, x: workArea.x + workArea.width - WIN_W - MARGIN, y: workArea.y + MARGIN });
  showOverlay();
}

ipcMain.handle('state:load', () => readState());
ipcMain.handle('state:save', (_e, data) => {
  const state = readState() || {};
  state.data = data;
  return writeState(state);
});
ipcMain.handle('shortcuts:failed', () => failedShortcuts);
ipcMain.handle('win:opacity', (_e, v) => win.setOpacity(Math.min(1, Math.max(0.2, Number(v) || 1))));
ipcMain.handle('win:minimize', () => win.minimize());
ipcMain.handle('win:quit', () => app.quit());
ipcMain.handle('win:clickthrough', (_e, on) => setClickThrough(!!on));
ipcMain.handle('file:export', async (_e, json) => {
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: 'petit-planet-du-lieu.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return false;
  try {
    fs.writeFileSync(filePath, json, 'utf8');
    return true;
  } catch {
    return 'error';
  }
});
ipcMain.handle('file:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths[0]) return null;
  try {
    return fs.readFileSync(filePaths[0], 'utf8');
  } catch {
    return '';
  }
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
