// Petit Planet Overlay - tiến trình chính (Electron main process)
const {
  app, BrowserWindow, globalShortcut, ipcMain, screen, dialog, shell, net, session, desktopCapturer, Tray, Menu, nativeImage,
} = require('electron');
const fs = require('fs');
const path = require('path');

const WEB_ORIGIN = 'https://gameta.gg';
// Dữ liệu game lấy từ GitHub; sửa file data/game-data.json trên repo và tăng "version" là app tự cập nhật
const REMOTE_DATA_URL = 'https://raw.githubusercontent.com/ThanhNguyen0602/petit-planet-overlay/main/data/game-data.json';
const BUNDLED_DATA = () => path.join(__dirname, 'data', 'game-data.json');
const CACHED_DATA = () => path.join(app.getPath('userData'), 'game-data.cache.json');
const STATE_FILE = () => path.join(app.getPath('userData'), 'overlay-state.json');
const REFS_FILE = () => path.join(app.getPath('userData'), 'refs.json');
// Kích thước mặc định (cũng dùng khi chọn "Đưa overlay về góc màn hình" ở khay hệ thống)
const WIN_W = 388;
const WIN_H = 243;
const MARGIN = 16;
const LARGE = { width: 560, heightRatio: 0.88 };

let win = null;
let tray = null;
let clickThrough = false;
let compactBounds = null; // kích thước gọn trước khi phóng to để đọc web
const failedShortcuts = [];

// Mã ứng dụng cho Windows: taskbar hiện đúng tên và icon của app (không phải icon Electron)
if (process.platform === 'win32') app.setAppUserModelId('local.petitplanet.overlay');

// Chỉ cho chạy một bản: mở file .exe lần nữa sẽ hiện lại overlay đang chạy thay vì tạo bản thứ hai
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showOverlay(true));
  app.whenReady().then(() => {
    // getDisplayMedia trong giao diện (quét nhận dạng): tự chọn màn hình chính, không hiện hộp thoại chọn
    session.defaultSession.setDisplayMediaRequestHandler(async (_req, callback) => {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      const primaryId = String(screen.getPrimaryDisplay().id);
      callback({ video: sources.find((s) => s.display_id === primaryId) || sources[0] });
    });
    createWindow();
    registerShortcuts();
    createTray();
    // Kiểm tra dữ liệu game mới sau khi mở và mỗi 6 giờ
    win.webContents.once('did-finish-load', () => checkRemoteData());
    setInterval(checkRemoteData, 6 * 3600e3);
  });
}

// ---------- Đọc/ghi file ----------
function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
// Ghi ra file tạm rồi đổi tên để không bị hỏng file nếu app tắt giữa chừng.
// Trả về true/false thay vì ném lỗi, để giao diện báo được cho người dùng.
function writeJson(file, obj, pretty = false) {
  const tmp = file + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(obj, null, pretty ? 2 : 0), 'utf8');
    fs.renameSync(tmp, file);
    return true;
  } catch (e) {
    console.error('Không ghi được file', file, e);
    return false;
  }
}
const readState = () => readJson(STATE_FILE());
const writeState = (state) => writeJson(STATE_FILE(), state, true);

// ---------- Cửa sổ ----------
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

function defaultBounds() {
  const { workArea } = screen.getPrimaryDisplay();
  return { width: WIN_W, height: WIN_H, x: workArea.x + workArea.width - WIN_W - MARGIN, y: workArea.y + MARGIN };
}

function createWindow() {
  const saved = readState();
  const bounds = isVisibleOnSomeDisplay(saved?.window) ? saved.window : defaultBounds();

  win = new BrowserWindow({
    ...bounds,
    minWidth: 260,
    minHeight: 180,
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
      webviewTag: true,
    },
  });

  // Ép webview luôn ở chế độ an toàn, chỉ cho nhúng gameta.gg
  win.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    if (!params.src.startsWith(WEB_ORIGIN)) event.preventDefault();
  });

  // Mức 'screen-saver' giúp cửa sổ nằm trên game chạy borderless/windowed
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  const saveBounds = () => {
    if (!win || win.isDestroyed() || compactBounds) return; // không lưu kích thước khi đang phóng to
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

function openWeb() {
  showOverlay(true);
  win.webContents.send('open-web');
}

function registerShortcuts() {
  const shortcuts = [
    ['CommandOrControl+Shift+O', 'ẩn/hiện overlay', toggleOverlay],
    ['CommandOrControl+Shift+F', 'tra cứu nhanh', () => { showOverlay(true); win.webContents.send('focus-search'); }],
    ['CommandOrControl+Shift+L', 'bật/tắt xuyên chuột', () => setClickThrough(!clickThrough)],
    ['CommandOrControl+Shift+W', 'mở gameta.gg', openWeb],
    ['CommandOrControl+Shift+C', 'quét nhận dạng', () => win.webContents.send('scan-now')],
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
    { label: 'Mở gameta.gg', click: openWeb },
    { label: 'Quét nhận dạng một lần', click: () => win.webContents.send('scan-now') },
    { label: 'Cập nhật dữ liệu game', click: () => { showOverlay(true); win.webContents.send('check-data'); } },
    { label: 'Xuyên chuột', type: 'checkbox', checked: clickThrough, click: (item) => setClickThrough(item.checked) },
    { type: 'separator' },
    { label: 'Đưa overlay về góc màn hình', click: resetPosition },
    { type: 'separator' },
    { label: 'Thoát', click: () => app.quit() },
  ]));
}

function resetPosition() {
  compactBounds = null;
  win.setBounds(defaultBounds());
  win.webContents.send('size-reset');
  showOverlay();
}

// Đổi giữa cửa sổ gọn và cửa sổ lớn (để đọc web), giữ mép phải cố định
function setSize(mode) {
  const b = win.getBounds();
  const { workArea } = screen.getDisplayMatching(b);
  if (mode === 'large') {
    if (b.width >= LARGE.width) return;
    compactBounds = b;
    const width = Math.min(LARGE.width, workArea.width - 20);
    const height = Math.round(workArea.height * LARGE.heightRatio);
    const right = b.x + b.width;
    win.setBounds({
      width,
      height,
      x: Math.max(workArea.x, Math.min(right, workArea.x + workArea.width) - width),
      y: Math.max(workArea.y, Math.min(b.y, workArea.y + workArea.height - height)),
    });
  } else if (compactBounds) {
    win.setBounds(compactBounds);
    compactBounds = null;
  }
}

// Link ngoài gameta.gg trong webview thì mở bằng trình duyệt mặc định
app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() !== 'webview') return;
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (ev, url) => {
    if (!url.startsWith(WEB_ORIGIN)) {
      ev.preventDefault();
      if (/^https?:/.test(url)) shell.openExternal(url);
    }
  });
});

// ---------- Dữ liệu game: bản kèm app, bản cache, bản mới trên GitHub ----------
function isValidGameData(d) {
  return d && Number.isFinite(d.version) && ['creatures', 'recipes', 'neighbors'].every((k) => Array.isArray(d[k]));
}
// Lấy bản có version cao nhất giữa bản kèm app và bản đã tải về
function localGameData() {
  const bundled = readJson(BUNDLED_DATA());
  const cached = readJson(CACHED_DATA());
  if (isValidGameData(cached) && (!isValidGameData(bundled) || cached.version > bundled.version)) return cached;
  return bundled;
}
async function checkRemoteData() {
  const current = localGameData();
  try {
    const res = await net.fetch(REMOTE_DATA_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return { ok: false, reason: 'HTTP ' + res.status, version: current?.version };
    const remote = await res.json();
    if (!isValidGameData(remote)) return { ok: false, reason: 'File dữ liệu không hợp lệ', version: current?.version };
    if (current && remote.version <= current.version) return { ok: true, updated: false, version: current.version };
    writeJson(CACHED_DATA(), remote);
    win?.webContents.send('data-updated', remote);
    return { ok: true, updated: true, version: remote.version };
  } catch {
    return { ok: false, reason: 'Không kết nối được GitHub', version: current?.version };
  }
}
ipcMain.handle('data:get', () => localGameData());
ipcMain.handle('data:check', () => checkRemoteData());

// ---------- Ảnh mẫu để nhận dạng (lưu riêng trên máy bạn, không đưa lên GitHub) ----------
ipcMain.handle('refs:load', () => readJson(REFS_FILE()) || { icons: {}, learned: {} });
ipcMain.handle('refs:save', (_e, refs) => writeJson(REFS_FILE(), refs));
// Tải ảnh thu nhỏ từ gameta.gg, trả về data URL (để canvas không bị chặn cross-origin)
ipcMain.handle('refs:fetch', async (_e, url) => {
  if (typeof url !== 'string' || !url.startsWith(WEB_ORIGIN + '/')) throw new Error('URL không hợp lệ');
  const res = await net.fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const type = res.headers.get('content-type') || 'image/webp';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
});

// ---------- Đọc chữ (OCR) bằng Tesseract, chạy ngay trên máy, không cần mạng ----------
// Dữ liệu ngôn ngữ đóng gói sẵn trong node_modules/@tesseract.js-data. Worker tạo khi cần lần đầu.
let ocrWorker = null;
let ocrLang = null;
let ocrChain = Promise.resolve(); // xếp hàng: mỗi lúc chỉ đọc một ảnh
async function getOcrWorker(lang) {
  if (ocrWorker && ocrLang === lang) return ocrWorker;
  if (ocrWorker) await ocrWorker.terminate().catch(() => {});
  const { createWorker } = require('tesseract.js');
  const data = require(`@tesseract.js-data/${lang}`);
  ocrWorker = await createWorker(lang, 1, {
    langPath: data.langPath,
    gzip: data.gzip,
    cachePath: path.join(app.getPath('userData'), 'ocr-cache'),
  });
  // 6 = khối chữ nhiều dòng (khi nhiều thông báo xếp chồng)
  await ocrWorker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
  ocrLang = lang;
  return ocrWorker;
}
ipcMain.handle('ocr:recognize', (_e, dataUrl) => {
  const lang = 'vie'; // game đang dùng tiếng Việt
  const job = ocrChain.then(async () => {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) return { error: 'Ảnh không hợp lệ' };
    try {
      const worker = await getOcrWorker(lang);
      const { data } = await worker.recognize(Buffer.from(dataUrl.split(',')[1], 'base64'));
      return { text: data.text || '', confidence: data.confidence };
    } catch (e) {
      return { error: String(e?.message || e) };
    }
  });
  ocrChain = job.catch(() => {});
  return job;
});
app.on('will-quit', () => { ocrWorker?.terminate().catch(() => {}); });

// ---------- Quét màn hình ----------
// Ẩn overlay khỏi ảnh chụp màn hình để nó không lẫn vào vùng quét (Windows 10 2004 trở lên)
ipcMain.handle('scan:protect', (_e, on) => win.setContentProtection(!!on));

// Cửa sổ chọn vùng quét: phủ toàn màn hình chính, kéo chuột để chọn
let regionResolve = null;
ipcMain.handle('region:select', () => new Promise((resolve) => {
  const d = screen.getPrimaryDisplay();
  const sel = new BrowserWindow({
    ...d.bounds,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    fullscreenable: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  sel.setAlwaysOnTop(true, 'screen-saver');
  sel.loadFile(path.join(__dirname, 'renderer', 'select.html'));
  regionResolve = (rect) => {
    regionResolve = null;
    if (!sel.isDestroyed()) sel.close();
    // Lưu dạng tỉ lệ so với màn hình để không phụ thuộc độ phân giải/DPI
    resolve(rect ? { x: rect.x / d.bounds.width, y: rect.y / d.bounds.height, w: rect.w / d.bounds.width, h: rect.h / d.bounds.height } : null);
  };
  sel.on('closed', () => regionResolve && regionResolve(null));
}));
ipcMain.on('region:done', (_e, rect) => regionResolve && regionResolve(rect));

// ---------- Trạng thái và cửa sổ ----------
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
ipcMain.handle('win:size', (_e, mode) => setSize(mode));
ipcMain.handle('open-external', (_e, url) => {
  if (typeof url === 'string' && url.startsWith(WEB_ORIGIN)) shell.openExternal(url);
});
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
