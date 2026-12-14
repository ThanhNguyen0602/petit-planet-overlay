// Petit Planet Overlay - giao diện
(() => {
  'use strict';

  const api = window.api || null; // null khi mở index.html trực tiếp trong trình duyệt
  // Dữ liệu game: lấy từ tiến trình chính (bản kèm app hoặc bản mới tải từ GitHub)
  let SEED = { version: 0, creatures: [], recipes: [], neighbors: [], legacyIds: {} };
  const LS_KEY = 'petit-overlay-data';

  // ---------- Định nghĩa trường cho từng loại dữ liệu ----------
  const CATEGORY_VI = {
    Fish: 'Cá',
    'Freshwater Fish': 'Cá nước ngọt',
    'Saltwater Fish': 'Cá nước mặn',
    Insect: 'Côn trùng',
    'Shore Creature': 'Sinh vật bờ biển',
    'Sea Creature': 'Sinh vật biển',
    Other: 'Khác',
  };

  // Các mục của gameta.gg (tiếng Việt)
  const GAMETA = 'https://gameta.gg/petit-planet/vi/';
  const GAMETA_SECTIONS = [
    ['', 'Trang chủ'], ['fish/', 'Cá'], ['bugs/', 'Côn trùng'], ['shore-creatures/', 'Sinh vật bờ biển'],
    ['recipes/', 'Công thức'], ['neighbors/', 'Hàng xóm'], ['crops/', 'Nông sản'], ['flowers/', 'Hoa'],
    ['flowers/breeding/', 'Lai tạo hoa'], ['flowers/hair-dye/', 'Nhuộm tóc bằng hoa'], ['trees/', 'Cây cối'],
    ['materials/', 'Nguyên liệu'], ['furniture/', 'Nội thất'], ['clothes/', 'Trang phục'], ['outfits/', 'Bộ trang phục'],
    ['starsea-map/', 'Bản đồ Biển Sao'], ['greenmarket/', 'Chợ mỗi ngày'], ['minicorner/', 'Góc phố nhỏ'],
    ['events/', 'Sự kiện'], ['luca-arbor/', 'Cây Luca'], ['codes/', 'Mã quà'], ['blueprint-codes/', 'Mã bản vẽ sao'],
    ['vignettes/', 'Không gian sống'], ['guides/', 'Hướng dẫn'], ['find-friends/', 'Tìm bạn'],
  ];
  // Đoán loại sinh vật theo trang gameta đang mở
  const URL_CATEGORY = [[/\/fish\//, 'Fish'], [/\/bugs\//, 'Insect'], [/\/shore-creatures\//, 'Shore Creature']];

  const DEFAULT_DAILY = [
    'Xem Chợ mỗi ngày (Greenmarket)',
    'Thu hoạch & tưới cây',
    'Kiểm tra sự kiện đang diễn ra',
    'Nấu món buff trước khi đi khai thác',
  ];
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const SEASON_VI = { Spring: 'Xuân', Summer: 'Hạ', Autumn: 'Thu', Winter: 'Đông', 'All year': 'Quanh năm' };
  const TIME_VI = { Day: 'Ban ngày', Night: 'Ban đêm', 'All day': 'Cả ngày' };
  const REGIONS = ['Hexia', 'Taffeh', 'Biển Sao', 'Norvanya'];
  const TIER_VI = { Simple: 'Đơn Giản', Signature: 'Chủ Đạo', Banquet: 'Đãi Khách', Secret: 'Bí Quyết' };
  // Nhập mùa bằng tiếng Việt, lưu bằng mã nội bộ
  const SEASON_IN = { xuan: 'Spring', ha: 'Summer', he: 'Summer', thu: 'Autumn', dong: 'Winter', 'quanh nam': 'All year', 'ca nam': 'All year' };

  const SCHEMAS = {
    creatures: {
      label: 'sinh vật',
      fields: [
        { key: 'name', label: 'Tên *', required: true },
        { key: 'category', label: 'Loại', type: 'select', options: Object.keys(CATEGORY_VI), display: (v) => CATEGORY_VI[v] || v },
        { key: 'habitat', label: 'Nơi sống (Sông, Biển, Hồ vùng cao…)' },
        { key: 'region', label: 'Vùng (Mọi vùng, Hexia, Taffeh, Biển Sao…)' },
        { key: 'time', label: 'Thời gian', type: 'select', options: ['All day', 'Day', 'Night'], display: (v) => TIME_VI[v] },
        { key: 'seasons', label: 'Mùa (Xuân, Hạ, Thu, Đông hoặc Quanh năm)', list: true },
        { key: 'weather', label: 'Thời tiết', type: 'select', options: ['Any', 'Rain'], display: (v) => (v === 'Rain' ? 'Mưa' : 'Bất kỳ') },
        { key: 'price', label: 'Giá bán (Dough)', type: 'number' },
        { key: 'note', label: 'Ghi chú', type: 'textarea' },
      ],
    },
    recipes: {
      label: 'công thức',
      fields: [
        { key: 'name', label: 'Tên món *', required: true },
        { key: 'tier', label: 'Hạng', type: 'select', options: ['Simple', 'Signature', 'Banquet', 'Secret'], display: (v) => TIER_VI[v] || v },
        { key: 'dishType', label: 'Loại món' },
        { key: 'station', label: 'Dụng cụ (Nồi nấu, Lò nướng, Máy xay)' },
        { key: 'ingredients', label: 'Nguyên liệu (nối bằng +)', type: 'textarea' },
        { key: 'strength', label: 'Hồi thể lực', type: 'number' },
        { key: 'buff', label: 'Hiệu ứng' },
        { key: 'sell', label: 'Giá bán', type: 'number' },
        { key: 'unlock', label: 'Mở khóa' },
        { key: 'note', label: 'Ghi chú', type: 'textarea' },
      ],
    },
    neighbors: {
      label: 'hàng xóm',
      fields: [
        { key: 'name', label: 'Tên *', required: true },
        { key: 'role', label: 'Vai trò' },
        { key: 'animal', label: 'Loài' },
        { key: 'galaxy', label: 'Thiên hà' },
        { key: 'birthday', label: 'Sinh nhật' },
        { key: 'loves', label: 'Rất thích (quà)', type: 'textarea' },
        { key: 'likes', label: 'Thích', type: 'textarea' },
        { key: 'dislikes', label: 'Ghét', type: 'textarea' },
        { key: 'meet', label: 'Cách gặp / mời' },
        { key: 'teaches', label: 'Dạy công thức' },
        { key: 'note', label: 'Ghi chú', type: 'textarea' },
      ],
    },
  };

  // ---------- Trạng thái ----------
  const defaultData = () => ({
    caught: {},
    custom: { creatures: [], recipes: [], neighbors: [] },
    overrides: {},
    deleted: {},
    neighborState: {},           // id -> { movedIn, bond }
    dailyTasks: DEFAULT_DAILY.map((t, i) => ({ id: 'd' + i, text: t })),
    daily: { key: '', done: {} }, // tự xóa khi qua giờ reset
    events: [],                  // { id, name, end }
    pickups: [],                 // nhật ký nhặt đồ: { t, text, id }
    ocrFixes: {},                // chữ OCR đọc sai -> id sinh vật đúng (học từ lựa chọn của bạn)
    idVersion: 2, // 2 = mã sinh từ tên (c-calico-koi); bản đầu tiên dùng số thứ tự (c0)
    settings: {
      scan: { mode: 'text', region: null, regionText: null, auto: true, threshold: 0.85, enabled: false },
      resetHour: 4,
      webZoom: 0.8,
      webUrl: GAMETA,
      opacity: 0.95,
      now: { region: '', season: 'Winter', time: 'Day', weather: 'Any' },
      creatureFilter: 'all',
      creatureCategory: '',
      recipeTier: '',
    },
  });

  let data = defaultData();
  let tab = 'today';
  let query = '';
  let throughOn = false;

  async function load() {
    try {
      SEED = (api ? await api.getGameData() : await (await fetch('../data/game-data.json')).json()) || SEED;
    } catch (e) {
      console.warn('Không đọc được dữ liệu game', e);
    }
    try {
      let saved = null;
      if (api) saved = (await api.loadState())?.data;
      else saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (saved) data = mergeDeep(defaultData(), saved);
      if (saved && needsIdMigration(saved)) { migrateIds(); save(); } // dữ liệu lưu từ bản đầu tiên
    } catch (e) {
      console.warn('Không đọc được dữ liệu đã lưu', e);
    }
  }

  const needsIdMigration = (saved) => !(saved.idVersion >= 2) && !(saved.schema >= 2);

  // Bản cũ dùng ID theo thứ tự (c0, r3, n1...); đổi sang ID cố định theo tên để
  // dữ liệu mới chèn thêm mục không làm lệch dấu "đã bắt"
  function migrateIds() {
    const map = SEED.legacyIds || {};
    const remapKeys = (obj, prefix = '') => {
      for (const k of Object.keys(obj || {})) {
        const oldId = k.slice(prefix.length);
        if (k.startsWith(prefix) && map[oldId]) {
          obj[prefix + map[oldId]] = obj[k];
          delete obj[k];
        }
      }
    };
    remapKeys(data.caught);
    remapKeys(data.overrides);
    remapKeys(data.deleted);
    remapKeys(data.neighborState);
    remapKeys(data.daily.done, 'gift-');
    data.idVersion = 2;
    delete data.schema;
    save();
  }

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (api) {
        api.saveState(data).then((ok) => setSaveError(!ok), () => setSaveError(true));
      } else {
        try { localStorage.setItem(LS_KEY, JSON.stringify(data)); setSaveError(false); }
        catch { setSaveError(true); }
      }
    }, 250);
  }

  // ---------- Thanh cảnh báo (lỗi lưu, phím tắt bị chiếm) ----------
  const warnings = { save: '', shortcuts: '' };
  function showWarnings() {
    const bar = document.getElementById('warn-bar');
    const text = [warnings.save, warnings.shortcuts].filter(Boolean).join(' · ');
    // Ngắn gọn trên thanh, chi tiết khi rê chuột
    bar.textContent = [warnings.save && '⚠ Chưa lưu được dữ liệu', warnings.shortcuts && '⚠ Một số phím tắt bị app khác dùng'].filter(Boolean).join(' · ') + (text ? ' (bấm để ẩn)' : '');
    bar.title = text;
    bar.hidden = !text;
  }
  function setSaveError(on) {
    warnings.save = on ? '⚠ Không lưu được dữ liệu. Hãy thử Xuất JSON để sao lưu.' : '';
    showWarnings();
  }

  function mergeDeep(base, extra) {
    for (const k of Object.keys(extra || {})) {
      const v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        base[k] = mergeDeep(base[k], v);
      } else {
        base[k] = v;
      }
    }
    return base;
  }

  // Gộp dữ liệu gốc + chỉnh sửa + mục tự thêm, bỏ mục đã xóa
  function list(type) {
    const seeded = SEED[type].map((x) => ({ ...x, ...(data.overrides[x.id] || {}) }));
    const custom = data.custom[type].map((x) => ({ ...x, custom: true }));
    return [...seeded, ...custom].filter((x) => !data.deleted[x.id]);
  }

  // ---------- Tiện ích ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  const seasonsText = (arr) => (arr || []).map((s) => SEASON_VI[s] || s).join(', ');

  function matches(item, q) {
    if (!q) return true;
    // Chỉ tìm trong chữ và số, bỏ mã nội bộ, để không khớp nhầm 'null'/'true'
    const skip = new Set(['id', 'legacyId', 'custom', 'type']);
    const text = Object.entries(item)
      .filter(([k]) => !skip.has(k))
      .flatMap(([, v]) => v)
      .filter((v) => typeof v === 'string' || typeof v === 'number')
      .join(' ');
    const extra = [CATEGORY_VI[item.category], TIER_VI[item.tier], TIME_VI[item.time], seasonsText(item.seasons)];
    const hay = norm(text + ' ' + extra.filter(Boolean).join(' '));
    return norm(q).split(/\s+/).every((w) => hay.includes(w));
  }

  function canCatchNow(c, now) {
    const seasons = c.seasons || [];
    const seasonOk = seasons.includes('All year') || seasons.includes(now.season);
    const timeOk = !c.time || c.time === 'All day' || c.time === now.time;
    const weatherOk = !c.weather || c.weather === 'Any' || c.weather === now.weather;
    const regionOk = !now.region || /all regions|mọi vùng/i.test(c.region || '') || (c.region || '').includes(now.region);
    return seasonOk && timeOk && weatherOk && regionOk;
  }

  // ---------- Ngày trong game (reset hằng ngày) ----------
  function dayKey(d = new Date()) {
    const t = new Date(d.getTime() - data.settings.resetHour * 3600e3);
    return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
  }
  function checkDailyReset() {
    const k = dayKey();
    if (data.daily.key !== k) {
      data.daily = { key: k, done: {} };
      save();
      return true;
    }
    return false;
  }
  function untilReset() {
    const now = new Date();
    const next = new Date(now);
    next.setHours(data.settings.resetHour, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    const m = Math.round((next - now) / 60000);
    return `${Math.floor(m / 60)} giờ ${m % 60} phút`;
  }
  function daysUntilBirthday(str) {
    const m = /([A-Za-z]{3})[a-z]*\s+(\d{1,2})/.exec(str || '');
    if (!m || MONTHS[m[1].toLowerCase()] === undefined) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let b = new Date(today.getFullYear(), MONTHS[m[1].toLowerCase()], Number(m[2]));
    if (b < today) b = new Date(today.getFullYear() + 1, b.getMonth(), b.getDate());
    return Math.round((b - today) / 86400e3);
  }
  function countdown(end) {
    const ms = new Date(end) - new Date();
    if (isNaN(ms)) return '';
    if (ms <= 0) return 'đã kết thúc';
    const h = Math.floor(ms / 3600e3);
    return h >= 24 ? `còn ${Math.floor(h / 24)} ngày ${h % 24} giờ` : `còn ${h} giờ ${Math.floor((ms % 3600e3) / 60000)} phút`;
  }
  const nState = (id) => (data.neighborState[id] ||= { movedIn: false, bond: 0 });

  function updateProgress() {
    const all = list('creatures');
    const n = all.filter((c) => data.caught[c.id]).length;
    $('#progress').textContent = `${n}/${all.length}`;
  }

  // ---------- Hiển thị từng loại ----------
  // Mỗi mục chỉ một dòng; bấm vào mới mở chi tiết (mỗi lần một mục).
  const PAGE = 20;        // số mục hiện mỗi lần, bấm "Hiện thêm" để xem tiếp
  const SEARCH_PAGE = 5;  // số kết quả mỗi nhóm khi tra cứu
  let openId = null;
  let shown = PAGE;
  const searchMore = new Set();
  const ui = { addTask: false, addEvent: false, showDone: false, sections: new Set() };

  const timeIcon = (c) => (c.time === 'Day' ? '☀' : c.time === 'Night' ? '🌙' : '');
  const TIER_DOT = { Signature: 'sig', Banquet: 'ban', Secret: 'sec' };
  // "Sep 19" -> "19/9"
  const bdayText = (s) => {
    const m = /([A-Za-z]{3})[a-z]*\s+(\d{1,2})/.exec(s || '');
    return m && MONTHS[m[1].toLowerCase()] !== undefined ? `${Number(m[2])}/${MONTHS[m[1].toLowerCase()] + 1}` : s || '';
  };

  function row(type, item, main, side = '', extraClass = '') {
    const open = openId === item.id;
    return `
      <div class="item ${extraClass} ${open ? 'open' : ''}" data-type="${type}" data-id="${esc(item.id)}">
        <div class="row">${main}<span class="side">${side}</span></div>
        ${open ? details(type, item) : ''}
      </div>`;
  }

  function creatureRow(c) {
    const on = !!data.caught[c.id];
    const icon = iconOf(c);
    return row('creatures', c,
      `<span class="check ${on ? 'on' : ''}" data-action="toggle" title="Đánh dấu đã bắt">${on ? '✓' : ''}</span>
       ${icon ? `<img class="thumb" src="${esc(icon)}" alt=""/>` : ''}
       <span class="name">${esc(c.name)}</span>`,
      timeIcon(c) + (c.weather === 'Rain' ? '🌧' : ''), on ? 'caught' : '');
  }

  function recipeRow(r) {
    const dot = TIER_DOT[r.tier];
    return row('recipes', r, `<span class="name">${esc(r.name)}</span>`,
      dot ? `<span class="dot ${dot}" title="${esc(TIER_VI[r.tier])}"></span>` : '');
  }

  function neighborRow(n) {
    const st = data.neighborState[n.id] || {};
    return row('neighbors', n, `<span class="name">${esc(n.name)}</span>`,
      (st.movedIn ? '🏠' : '') + (st.bond ? ` ♥${st.bond}` : ''));
  }

  // Thứ tự và nhãn ngắn của phần chi tiết: thông tin hay tra nhất lên đầu
  const DETAIL = {
    creatures: [['seasons', 'Mùa'], ['time', 'Giờ'], ['weather', 'Thời tiết'], ['habitat', 'Nơi'], ['region', 'Vùng'], ['price', 'Giá'], ['category', 'Loại'], ['note', 'Ghi chú']],
    recipes: [['ingredients', 'Nguyên liệu'], ['station', 'Dụng cụ'], ['buff', 'Hiệu ứng'], ['strength', 'Thể lực'], ['tier', 'Hạng'], ['dishType', 'Loại món'], ['sell', 'Giá'], ['unlock', 'Mở khóa'], ['note', 'Ghi chú']],
    neighbors: [['loves', 'Rất thích'], ['likes', 'Thích'], ['dislikes', 'Ghét'], ['birthday', 'Sinh nhật'], ['meet', 'Cách gặp'], ['teaches', 'Dạy món'], ['role', 'Vai trò'], ['animal', 'Loài'], ['galaxy', 'Thiên hà'], ['note', 'Ghi chú']],
  };

  function details(type, item) {
    const fields = Object.fromEntries(SCHEMAS[type].fields.map((f) => [f.key, f]));
    const rows = DETAIL[type].map(([key, label]) => {
      let v = item[key];
      if (key === 'weather' && v === 'Any') return ''; // "Bất kỳ" không cần hiện
      if (key === 'birthday') v = bdayText(v);
      if (Array.isArray(v)) v = key === 'seasons' ? seasonsText(v) : v.join(', ');
      else if (fields[key]?.display && v) v = fields[key].display(v);
      if (v === undefined || v === null || v === '') return '';
      return `<dt>${label}</dt><dd>${esc(v)}</dd>`;
    }).join('');
    const st = type === 'neighbors' ? data.neighborState[item.id] || {} : null;
    const neighborCtl = st ? `
          <button data-action="movein" title="Đánh dấu đã chuyển đến đảo">${st.movedIn ? '🏠 Đã ở ✓' : '🏠 Chuyển đến'}</button>
          <span class="bond" title="Độ thân thiết">♥<button data-action="bond-down">−</button><b>${st.bond || 0}</b><button data-action="bond-up">+</button></span>` : '';
    return `
      <div class="details" data-stop>
        <dl>${rows || '<dd>Chưa có thêm thông tin</dd>'}</dl>
        <div class="actions">
          ${neighborCtl}
          <span class="spacer"></span>
          ${item.custom ? '<span class="tag custom">tự thêm</span>' : ''}
          <button data-action="edit">Sửa</button>
          <button data-action="delete" class="danger">${item.custom ? 'Xóa' : 'Ẩn'}</button>
        </div>
      </div>`;
  }

  const ROW = { creatures: creatureRow, recipes: recipeRow, neighbors: neighborRow };
  const GROUP_TITLE = { creatures: 'Sinh vật', recipes: 'Món ăn', neighbors: 'Hàng xóm' };
  const ADD_LABEL = { creatures: 'sinh vật', recipes: 'món', neighbors: 'hàng xóm' };
  const addRow = (type) => `<button class="add-row" data-add="${type}">+ Thêm ${ADD_LABEL[type]}</button>`;

  // Danh sách có giới hạn: hiện PAGE mục, phần còn lại sau nút "Hiện thêm"
  function pagedList(type, items, emptyText) {
    if (!items.length) return `<div class="empty">${emptyText}</div>` + addRow(type);
    const more = items.length - shown;
    return items.slice(0, shown).map(ROW[type]).join('') +
      (more > 0 ? `<button class="more" data-more="page">Hiện thêm (còn ${more})</button>` : '') +
      addRow(type);
  }

  // Mục thu gọn trong Cài đặt, nhớ trạng thái mở/đóng giữa các lần vẽ lại
  const section = (key, title, body) =>
    `<details class="sec" data-sec="${key}" ${ui.sections.has(key) ? 'open' : ''}><summary>${title}</summary>${body}</details>`;

  // ---------- Render các tab ----------
  function render() {
    updateProgress();
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab && !query));
    const tb = $('#toolbar');
    const ct = $('#content');
    const showWeb = tab === 'web' && !query;
    $('#web').hidden = !showWeb;
    tb.hidden = ct.hidden = showWeb;
    if (showWeb) { ensureWebview(); return; }
    checkDailyReset();
    const opt = (arr, cur, lbl = (x) => x) => arr.map((v) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(lbl(v))}</option>`).join('');

    if (query) {
      tb.innerHTML = '';
      const groups = ['creatures', 'recipes', 'neighbors']
        .map((t) => ({ t, items: list(t).filter((x) => matches(x, query)) }))
        .filter((g) => g.items.length);
      ct.innerHTML = groups.length
        ? groups.map((g) => {
            const lim = searchMore.has(g.t) ? g.items.length : SEARCH_PAGE;
            const more = g.items.length - lim;
            return `<div class="group-title">${GROUP_TITLE[g.t]} · ${g.items.length}</div>` +
              g.items.slice(0, lim).map(ROW[g.t]).join('') +
              (more > 0 ? `<button class="more" data-more="${g.t}">+ ${more} kết quả nữa</button>` : '');
          }).join('')
        : `<div class="empty">Không tìm thấy “${esc(query)}”</div>`;
      return;
    }

    const s = data.settings;
    if (tab === 'today') {
      tb.innerHTML = '';
      const done = data.daily.done;
      const task = (id, text, removable) => `
        <div class="task ${done[id] ? 'done' : ''}" data-task="${esc(id)}">
          <span class="check ${done[id] ? 'on' : ''}">${done[id] ? '✓' : ''}</span>
          <span class="name">${esc(text)}</span>
          ${removable ? `<button class="x" data-del-task="${esc(id)}" title="Xóa việc này">×</button>` : ''}
        </div>`;
      const neighbors = list('neighbors');
      const home = neighbors.filter((n) => data.neighborState[n.id]?.movedIn);
      const all = [
        ...data.dailyTasks.map((t) => ({ id: t.id, text: t.text, removable: true })),
        ...home.map((n) => ({ id: 'gift-' + n.id, text: `🎁 ${n.name}${n.loves ? ' · ' + n.loves.split(',')[0] : ''}` })),
      ];
      const todo = all.filter((t) => !done[t.id]);
      const finished = all.filter((t) => done[t.id]);
      const bdays = neighbors
        .map((n) => ({ n, d: daysUntilBirthday(n.birthday) }))
        .filter((x) => x.d !== null && x.d <= 7)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      const events = [...data.events].sort((a, b) => new Date(a.end) - new Date(b.end));

      ct.innerHTML = `
        <div class="reset-info">Xong ${finished.length}/${all.length} · reset sau ${untilReset()}</div>
        ${todo.map((t) => task(t.id, t.text, t.removable)).join('') || '<div class="empty small">Đã xong hết việc hôm nay 🎉</div>'}
        ${finished.length ? `<button class="more" data-ui="showDone">${ui.showDone ? 'Ẩn' : 'Hiện'} ${finished.length} việc đã xong</button>` : ''}
        ${ui.showDone ? finished.map((t) => task(t.id, t.text, t.removable)).join('') : ''}
        ${ui.addTask
          ? '<div class="inline-add"><input id="new-task" placeholder="Việc hằng ngày mới…" /><button data-add-task>+</button></div>'
          : '<button class="add-row" data-ui="addTask">+ Thêm việc</button>'}

        ${bdays.length ? `<div class="group-title">Sinh nhật</div>` +
          bdays.map(({ n, d }) => `<div class="task" data-goto-neighbor="${esc(n.id)}"><span class="name ${d === 0 ? 'bday-today' : ''}">🎂 ${esc(n.name)}</span><span class="side">${d === 0 ? 'hôm nay' : bdayText(n.birthday) + ' · ' + d + ' ngày'}</span></div>`).join('') : ''}

        ${events.length ? `<div class="group-title">Sự kiện</div>` +
          events.map((e) => `<div class="task"><span class="name">⏳ ${esc(e.name)}</span><span class="side">${esc(countdown(e.end))}</span><button class="x" data-del-event="${esc(e.id)}">×</button></div>`).join('') : ''}
        ${ui.addEvent
          ? `<div class="inline-add">
              <input id="new-event" placeholder="Tên sự kiện" />
              <input id="new-event-end" type="datetime-local" title="Thời điểm kết thúc" />
              <button data-add-event>+</button>
            </div>`
          : '<button class="add-row" data-ui="addEvent">+ Thêm sự kiện</button>'}`;
      if (ui.addTask) $('#new-task')?.focus();
    }

    if (tab === 'caught') {
      const cats = [...new Set(list('creatures').map((c) => c.category))];
      tb.innerHTML = `
        <select id="filter-select">${opt(['all', 'missing', 'caught'], s.creatureFilter, (f) => ({ all: 'Tất cả', caught: 'Đã bắt', missing: 'Chưa bắt' }[f]))}</select>
        <select id="cat-select"><option value="">Mọi loại</option>${opt(cats, s.creatureCategory, (c) => CATEGORY_VI[c] || c)}</select>`;
      const items = list('creatures').filter((c) =>
        (s.creatureFilter === 'all' || (s.creatureFilter === 'caught') === !!data.caught[c.id]) &&
        (!s.creatureCategory || c.category === s.creatureCategory));
      ct.innerHTML = pagedList('creatures', items, 'Không có sinh vật nào');
    }

    if (tab === 'now') {
      const n = s.now;
      tb.innerHTML = `
        <select data-now="season" title="Mùa">${opt(SEASONS, n.season, (v) => SEASON_VI[v])}</select>
        <select data-now="time" title="Giờ">${opt(['Day', 'Night'], n.time, (v) => (v === 'Day' ? '☀ Ngày' : '🌙 Đêm'))}</select>
        <select data-now="weather" title="Thời tiết">${opt(['Any', 'Rain'], n.weather, (v) => (v === 'Rain' ? '🌧 Mưa' : 'Tạnh'))}</select>
        <select data-now="region" title="Vùng"><option value="">Mọi vùng</option>${opt(REGIONS, n.region)}</select>`;
      const items = list('creatures').filter((c) => !data.caught[c.id] && canCatchNow(c, n));
      ct.innerHTML = items.length
        ? `<div class="group-title">Chưa bắt · ${items.length}</div>` + items.slice(0, shown).map(creatureRow).join('') +
          (items.length > shown ? `<button class="more" data-more="page">Hiện thêm (còn ${items.length - shown})</button>` : '')
        : '<div class="empty">Đã bắt hết trong điều kiện này 🎉</div>';
    }

    if (tab === 'recipes') {
      tb.innerHTML = `<select id="tier-select">${opt(['', 'Simple', 'Signature', 'Banquet', 'Secret'], s.recipeTier, (t) => (t ? TIER_VI[t] : 'Mọi hạng'))}</select>`;
      const items = list('recipes').filter((r) => !s.recipeTier || r.tier === s.recipeTier);
      ct.innerHTML = pagedList('recipes', items, 'Không có món nào');
    }

    if (tab === 'neighbors') {
      tb.innerHTML = '';
      ct.innerHTML = pagedList('neighbors', list('neighbors'), 'Chưa có hàng xóm nào');
    }

    if (tab === 'settings') {
      tb.innerHTML = '';
      const learned = Object.values(refs.learned).reduce((n, a) => n + a.length, 0);
      ct.innerHTML = `
        <div class="settings">
          <label>Độ trong suốt <b id="op-val">${Math.round(s.opacity * 100)}%</b></label>
          <input type="range" id="opacity" min="30" max="100" value="${Math.round(s.opacity * 100)}" />
          <label>Giờ reset việc hằng ngày
            <input type="number" id="reset-hour" min="0" max="23" value="${s.resetHour}" class="num" /></label>

          ${section('scan', '📷 Nhận dạng sinh vật vừa nhặt', `
            <div class="btn-row">
              ${[['text', 'Đọc tên (khuyên dùng)'], ['image', 'So hình']].map(([m, l]) => `<button class="chip ${scanMode() === m ? 'active' : ''}" data-scan-mode="${m}">${l}</button>`).join('')}
            </div>
            <div class="note">
              ${scanMode() === 'text'
                ? `Đọc dòng tên trong thông báo nhặt đồ (ví dụ "Tôm Sú Vằn") rồi so với ${list('creatures').length} tên sinh vật. Không cần ảnh mẫu.<br/>
                   Vùng quét: ${s.scan.regionText ? `${Math.round(s.scan.regionText.w * 100)}% × ${Math.round(s.scan.regionText.h * 100)}% màn hình` : 'mặc định (cột trái, giữa màn hình)'}`
                : `Ảnh mẫu: ${refCount('fish')} cá · ${refCount('bugs')} côn trùng · ${refCount('shore-creatures')} bờ biển · ${learned} đã học<br/>
                   Vùng quét: ${s.scan.region ? `${Math.round(s.scan.region.w * 100)}% × ${Math.round(s.scan.region.h * 100)}% màn hình` : '<b>chưa chọn</b>'}`}
            </div>
            <div class="btn-row">
              ${scanMode() === 'image' ? '<button id="collect-refs">Thu thập ảnh mẫu</button>' : ''}
              <button id="pick-region">Chọn vùng quét</button>
              ${scanMode() === 'text' && s.scan.regionText ? '<button id="reset-region">Vùng mặc định</button>' : ''}
              <button id="scan-test">Quét thử</button>
            </div>
            <div class="note"><label class="inline"><input type="checkbox" id="scan-auto" ${s.scan.auto ? 'checked' : ''}/> Tự ghi khi giống ≥ <b id="thr-val">${Math.round(s.scan.threshold * 100)}%</b></label></div>
            <input type="range" id="scan-thr" min="65" max="97" value="${Math.round(s.scan.threshold * 100)}" />
            <div id="scan-msg" class="note"></div>
            ${(data.pickups || []).length ? `<div class="note"><b>Vừa nhặt:</b><br/>${data.pickups.slice(0, 6).map((p) => `${new Date(p.t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${esc(p.text)}${p.id ? ' ✓' : ''}`).join('<br/>')}</div>` : ''}
            <div class="note">Bấm 📷 để quét liên tục hoặc <span class="kbd">Ctrl+Shift+C</span> quét một lần khi thông báo hiện ra.
            ${scanMode() === 'text'
              ? 'Nếu không ra, Chọn vùng quét quanh chỗ thông báo nhặt đồ trên PC (chừa rộng vài dòng). Khi app hỏi và bạn chọn đúng tên, app nhớ cách đọc sai đó.'
              : 'Thu thập ảnh mẫu một lần, rồi Chọn vùng quét quanh hình sinh vật trong thông báo. Mỗi lần xác nhận, app học thêm ảnh thật.'}
            Chỉ đọc hình trên màn hình, không can thiệp vào game.</div>`)}

          ${section('data', '💾 Dữ liệu', `
            <div class="note">Dữ liệu game: bản ${esc(SEED.version)}${SEED.updated ? ' (' + esc(SEED.updated) + ')' : ''}</div>
            <div class="btn-row"><button id="check-data">Kiểm tra cập nhật</button><span id="data-msg" class="note"></span></div>
            <div class="btn-row">
              <button id="export">Xuất JSON</button>
              <button id="import">Nhập JSON</button>
              <button id="restore">Hiện mục đã ẩn</button>
              <button id="reset-caught">Bỏ hết đã bắt</button>
            </div>`)}

          ${section('help', '⌨ Phím tắt & hướng dẫn', `
            <div class="note">
              <span class="kbd">Ctrl+Shift+O</span> thu nhỏ/hiện · <span class="kbd">Ctrl+Shift+F</span> tra cứu<br/>
              <span class="kbd">Ctrl+Shift+L</span> xuyên chuột · <span class="kbd">Ctrl+Shift+W</span> gameta.gg<br/>
              <span class="kbd">Ctrl+Shift+C</span> quét · <span class="kbd">Ctrl+Shift+Q</span> thoát · <span class="kbd">Esc</span> xóa tìm kiếm<br/><br/>
              Bấm một mục để xem chi tiết. ☀ ngày, 🌙 đêm, 🌧 cần mưa. Chấm màu cạnh món: xanh ${TIER_VI.Signature}, vàng ${TIER_VI.Banquet}, hồng ${TIER_VI.Secret}. 🏠 đã chuyển đến, ♥ độ thân thiết.<br/><br/>
              Bấm nút trên taskbar để thu nhỏ/hiện; chuột phải icon 🪐 ở khay hệ thống để có thêm lựa chọn. Game cần chạy Borderless/Windowed.
            </div>`)}
        </div>`;
    }
  }

  // ---------- Form thêm/sửa ----------
  let formCtx = null;

  function openForm(type, item = null) {
    formCtx = { type, item };
    $('#form-title').textContent = (item ? 'Sửa ' : 'Thêm ') + SCHEMAS[type].label;
    $('#form-fields').innerHTML = SCHEMAS[type].fields.map((f) => {
      let v = item ? item[f.key] : '';
      if (Array.isArray(v)) v = f.key === 'seasons' ? seasonsText(v) : v.join(', ');
      v = v ?? '';
      let input;
      if (f.type === 'select') {
        input = `<select name="${f.key}">${f.options.map((o) => `<option value="${esc(o)}" ${v === o ? 'selected' : ''}>${esc(f.display ? f.display(o) : o)}</option>`).join('')}</select>`;
      } else if (f.type === 'textarea') {
        input = `<textarea name="${f.key}">${esc(v)}</textarea>`;
      } else {
        input = `<input name="${f.key}" type="${f.type === 'number' ? 'number' : 'text'}" value="${esc(v)}" ${f.required ? 'required' : ''} />`;
      }
      return `<label class="field"><span>${esc(f.label)}</span>${input}</label>`;
    }).join('');
    $('#modal').hidden = false;
    $('#form-fields input')?.focus();
  }

  function submitForm(e) {
    e.preventDefault();
    const { type, item } = formCtx;
    const fd = new FormData($('#form'));
    const obj = {};
    for (const f of SCHEMAS[type].fields) {
      let v = String(fd.get(f.key) ?? '').trim();
      if (f.list) v = v ? v.split(',').map((x) => x.trim()).filter(Boolean).map((x) => SEASON_IN[norm(x)] || x) : ['All year'];
      else if (f.type === 'number') v = v === '' ? null : Number(v);
      obj[f.key] = v;
    }
    if (!item) {
      data.custom[type].push({ id: 'u' + Date.now().toString(36), ...obj });
    } else if (item.custom) {
      const arr = data.custom[type];
      arr[arr.findIndex((x) => x.id === item.id)] = { id: item.id, ...obj };
    } else {
      data.overrides[item.id] = obj;
    }
    $('#modal').hidden = true;
    save();
    render();
  }

  function removeItem(type, item) {
    if (item.custom) data.custom[type] = data.custom[type].filter((x) => x.id !== item.id);
    else data.deleted[item.id] = true;
    delete data.caught[item.id];
    save();
    render();
  }

  // ---------- Sự kiện ----------
  function bind() {
    $('#search').addEventListener('input', (e) => { query = e.target.value.trim(); searchMore.clear(); render(); });
    $('#search').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; query = ''; render(); } });

    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (tab === 'web' && b.dataset.tab !== 'web' && large) setLarge(false);
      tab = b.dataset.tab;
      query = '';
      shown = PAGE;
      openId = null;
      $('#search').value = '';
      render();
    });

    $('#toolbar').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.filter) data.settings.creatureFilter = b.dataset.filter;
      if (b.dataset.tier !== undefined) data.settings.recipeTier = b.dataset.tier;
      if (b.dataset.add) return openForm(b.dataset.add);
      save();
      render();
    });
    $('#toolbar').addEventListener('change', (e) => {
      if (e.target.id === 'cat-select') data.settings.creatureCategory = e.target.value;
      if (e.target.id === 'filter-select') data.settings.creatureFilter = e.target.value;
      if (e.target.id === 'tier-select') data.settings.recipeTier = e.target.value;
      shown = PAGE;
      openId = null;
      if (e.target.dataset.now) data.settings.now[e.target.dataset.now] = e.target.value;
      save();
      render();
    });

    $('#content').addEventListener('click', async (e) => {
      const el = e.target.closest('.item');
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (el) {
        const { type, id } = el.dataset;
        const item = list(type).find((x) => x.id === id);
        if (action === 'toggle') {
          if (data.caught[id]) delete data.caught[id];
          else data.caught[id] = Date.now();
          save();
          return render();
        }
        if (action === 'movein' || action === 'bond-up' || action === 'bond-down') {
          const st = nState(id);
          if (action === 'movein') st.movedIn = !st.movedIn;
          if (action === 'bond-up') st.bond = Math.min(8, (st.bond || 0) + 1);
          if (action === 'bond-down') st.bond = Math.max(0, (st.bond || 0) - 1);
          save();
          return render();
        }
        if (action === 'edit') return openForm(type, item);
        if (action === 'delete') return removeItem(type, item);
        if (e.target.closest('[data-stop]')) return;
        openId = openId === id ? null : id;
        return render();
      }
      // Hiện thêm, thêm mới, bật/tắt phần ẩn
      const more = e.target.closest('[data-more]')?.dataset.more;
      if (more === 'page') { shown += PAGE; return render(); }
      if (more) { searchMore.add(more); return render(); }
      const add = e.target.closest('[data-add]')?.dataset.add;
      if (add) return openForm(add);
      const uiKey = e.target.closest('[data-ui]')?.dataset.ui;
      if (uiKey) { ui[uiKey] = !ui[uiKey]; return render(); }
      // Tab Hôm nay
      const t = e.target;
      if (t.dataset.delTask) {
        data.dailyTasks = data.dailyTasks.filter((x) => x.id !== t.dataset.delTask);
        save(); return render();
      }
      if (t.dataset.delEvent) {
        data.events = data.events.filter((x) => x.id !== t.dataset.delEvent);
        save(); return render();
      }
      if (t.hasAttribute('data-add-task')) return addTask();
      if (t.hasAttribute('data-add-event')) return addEvent();
      const taskEl = t.closest('[data-task]');
      if (taskEl) {
        const k = taskEl.dataset.task;
        if (data.daily.done[k]) delete data.daily.done[k];
        else data.daily.done[k] = true;
        save(); return render();
      }
      const nb = t.closest('[data-goto-neighbor]');
      if (nb) {
        tab = 'neighbors';
        openId = nb.dataset.gotoNeighbor;
        shown = Math.max(PAGE, list('neighbors').findIndex((x) => x.id === openId) + 1);
        return render();
      }

      // Các nút trong Cài đặt
      const id = e.target.id;
      if (id === 'export') {
        const json = JSON.stringify(data, null, 2);
        if (api) { if ((await api.exportJson(json)) === 'error') alert('Không ghi được file. Hãy chọn thư mục khác.'); }
        else {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
          a.download = 'petit-planet-du-lieu.json';
          a.click();
        }
      }
      if (id === 'import' && api) {
        const text = await api.importJson();
        if (text === '') alert('Không đọc được file.');
        else if (text) {
          try {
            const parsed = JSON.parse(text);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
            data = mergeDeep(defaultData(), parsed);
            if (needsIdMigration(parsed)) migrateIds();
            save(); render();
          } catch { alert('File JSON không hợp lệ'); }
        }
      }
      if (id === 'check-data') {
        return updateGameData();
      }
      if (id === 'collect-refs') return collectRefs();
      if (id === 'pick-region') return pickRegion();
      if (id === 'scan-test') return scanOnce();
      if (e.target.dataset.scanMode) {
        data.settings.scan.mode = e.target.dataset.scanMode;
        save(); render();
        if (scanner?.running) scanMsg('Đã đổi cách nhận dạng; đang quét tiếp');
        return;
      }
      if (id === 'reset-region') { data.settings.scan.regionText = null; save(); render(); return scanMsg('Đã dùng vùng mặc định'); }
      if (id === 'scan-auto') { data.settings.scan.auto = e.target.checked; save(); return; }
      if (id === 'restore') { data.deleted = {}; save(); render(); }
      if (id === 'reset-caught' && confirm('Bỏ toàn bộ đánh dấu đã bắt?')) { data.caught = {}; save(); render(); }
    });

    // Nhớ mục nào trong Cài đặt đang mở
    $('#content').addEventListener('toggle', (e) => {
      const k = e.target.dataset?.sec;
      if (k) e.target.open ? ui.sections.add(k) : ui.sections.delete(k);
    }, true);

    $('#content').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      if (e.target.id === 'new-task') addTask();
      if (e.target.id === 'new-event' || e.target.id === 'new-event-end') addEvent();
    });

    $('#content').addEventListener('change', (e) => {
      if (e.target.id !== 'reset-hour') return;
      const h = Math.min(23, Math.max(0, parseInt(e.target.value, 10) || 0));
      data.settings.resetHour = h;
      data.daily.key = ''; // tính lại ngày theo giờ reset mới, giữ nguyên việc đã tick
      const keep = data.daily.done;
      checkDailyReset();
      data.daily.done = keep;
      save();
    });

    $('#content').addEventListener('input', (e) => {
      if (e.target.id === 'scan-thr') {
        data.settings.scan.threshold = Number(e.target.value) / 100;
        $('#thr-val').textContent = e.target.value + '%';
        save();
        return;
      }
      if (e.target.id !== 'opacity') return;
      const v = Number(e.target.value) / 100;
      data.settings.opacity = v;
      $('#op-val').textContent = Math.round(v * 100) + '%';
      applyOpacity();
      save();
    });

    $('#form').addEventListener('submit', submitForm);
    $('#form-cancel').addEventListener('click', () => { $('#modal').hidden = true; });

    $('#btn-min').addEventListener('click', () => api?.minimize());
    $('#btn-close').addEventListener('click', () => (api ? api.quit() : window.close()));
    $('#btn-through').addEventListener('click', () => api?.setClickThrough(!throughOn));

    // Thanh điều khiển web
    $('#web-section').innerHTML = GAMETA_SECTIONS.map(([p, label]) => `<option value="${esc(GAMETA + p)}">${esc(label)}</option>`).join('');
    $('#web-section').addEventListener('change', (e) => webGo(e.target.value));
    $('.web-bar').addEventListener('click', (e) => webCommand(e.target.closest('[data-web]')?.dataset.web));
    $('.web-actions').addEventListener('click', (e) => webCommand(e.target.closest('[data-web]')?.dataset.web));

    $('#scan-toast').addEventListener('click', onToastClick);
    $('#btn-scan').addEventListener('click', () => toggleScan());
    $('#btn-update').addEventListener('click', () => updateGameData());

    if (api) {
      api.onScanNow(() => scanOnce());
      api.onSizeReset(() => { large = false; $('#web-size').textContent = '⤢'; });
      api.onCheckData(() => updateGameData());
      api.onDataUpdated((d) => {
        SEED = d;
        render();
        const text = `Đã cập nhật dữ liệu lên bản ${d.version}`;
        const m = $('#data-msg');
        if (m) m.textContent = text;
        showToast(`✓ ${esc(text)}: ${d.creatures.length} sinh vật, ${d.recipes.length} món, ${d.neighbors.length} hàng xóm`);
      });
      api.onOpenWeb(() => {
        tab = 'web';
        query = '';
        $('#search').value = '';
        render();
        setLarge(true);
      });
      api.onFocusSearch(() => { $('#search').focus(); $('#search').select(); });
      api.onClickThrough((on) => {
        throughOn = on;
        $('#btn-through').classList.toggle('on', on);
        $('#through-hint').hidden = !on;
      });
    }
  }

  // ---------- Hôm nay ----------
  function addTask() {
    const input = $('#new-task');
    const text = input?.value.trim();
    if (!text) return;
    data.dailyTasks.push({ id: 'd' + Date.now().toString(36), text });
    ui.addTask = false;
    save();
    render();
    $('#new-task')?.focus();
  }
  function addEvent() {
    const name = $('#new-event')?.value.trim();
    const end = $('#new-event-end')?.value;
    if (!name || !end) { $('#new-event-end')?.focus(); return; }
    data.events.push({ id: 'e' + Date.now().toString(36), name, end });
    ui.addEvent = false;
    save();
    render();
  }

  // ---------- Web (gameta.gg) ----------
  let webview = null;
  let large = false;

  function ensureWebview() {
    if (webview) return;
    const host = $('#web-host');
    if (api) {
      webview = document.createElement('webview');
      webview.setAttribute('partition', 'persist:gameta'); // giữ cookie/cài đặt của trang
      webview.setAttribute('src', data.settings.webUrl || GAMETA);
      webview.addEventListener('dom-ready', () => webview.setZoomFactor(data.settings.webZoom));
      const track = (e) => {
        if (!e.url.startsWith(GAMETA)) return;
        data.settings.webUrl = e.url;
        save();
        const sel = $('#web-section');
        const match = [...sel.options].filter((o) => e.url.startsWith(o.value)).sort((a, b) => b.value.length - a.value.length)[0];
        if (match) sel.value = match.value;
      };
      webview.addEventListener('did-navigate', track);
      webview.addEventListener('did-navigate-in-page', track);
      host.appendChild(webview);
    } else {
      // Mở index.html trong trình duyệt thường: thử iframe (trang có thể chặn nhúng)
      webview = document.createElement('iframe');
      webview.src = data.settings.webUrl || GAMETA;
      host.appendChild(webview);
    }
  }

  function webGo(url) {
    ensureWebview();
    if (api) webview.loadURL(url);
    else webview.src = url;
  }

  function setLarge(on) {
    large = on;
    api?.setSize(on ? 'large' : 'compact');
    $('#web-size').textContent = on ? '⤡' : '⤢';
  }

  function webMsg(text) {
    $('#web-msg').textContent = text;
    clearTimeout(webMsg.t);
    webMsg.t = setTimeout(() => { $('#web-msg').textContent = ''; }, 4000);
  }

  async function webCommand(cmd) {
    if (!cmd) return;
    const isWv = api && webview && webview.tagName === 'WEBVIEW';
    if (cmd === 'size') return setLarge(!large);
    if (cmd === 'external') return api ? api.openExternal(isWv ? webview.getURL() : GAMETA) : window.open(GAMETA);
    if (!isWv) return;
    if (cmd === 'back' && webview.canGoBack()) webview.goBack();
    if (cmd === 'forward' && webview.canGoForward()) webview.goForward();
    if (cmd === 'reload') webview.reload();
    if (cmd === 'zoom-in' || cmd === 'zoom-out') {
      const z = Math.round(Math.min(1.5, Math.max(0.5, data.settings.webZoom + (cmd === 'zoom-in' ? 0.1 : -0.1))) * 10) / 10;
      data.settings.webZoom = z;
      webview.setZoomFactor(z);
      webMsg(`Cỡ chữ ${Math.round(z * 100)}%`);
      save();
    }
    if (cmd === 'mark') {
      const text = String(await webview.executeJavaScript('window.getSelection().toString()')).trim();
      markCaughtByName(text, webview.getURL());
    }
  }

  // Đánh dấu đã bắt theo tên bôi đen trên gameta; chưa có thì tự tạo mục mới
  function markCaughtByName(text, url) {
    // Bỏ các dòng thừa khi bôi đen cả hàng: số thứ tự, giá, giờ, mùa
    const NOISE = /^(\d+|ca ngay|ban ngay|ban dem|xuan|ha|he|thu|dong|quanh nam)$/;
    const names = text.split(/[\n\t]+/).map((s) => s.replace(/^\d{1,3}\s*/, '').trim())
      .filter((s) => s && s.length <= 60 && !NOISE.test(norm(s)));
    if (!names.length) return webMsg('Hãy bôi đen tên sinh vật trên trang trước');
    const category = (URL_CATEGORY.find(([re]) => re.test(url)) || [null, 'Other'])[1];
    const all = list('creatures');
    let added = 0;
    for (const name of names.slice(0, 20)) {
      let c = all.find((x) => [x.name, x.slug, ...(x.aliases || [])].some((n) => n && norm(n) === norm(name)));
      if (!c) {
        c = { id: 'u' + Date.now().toString(36) + added, name, category, seasons: ['All year'], time: 'All day', weather: 'Any', note: 'Thêm từ gameta.gg' };
        data.custom.creatures.push(c);
        all.push({ ...c, custom: true });
      }
      data.caught[c.id] = Date.now();
      added++;
    }
    save();
    updateProgress();
    webMsg(`Đã đánh dấu: ${names.slice(0, 20).join(', ')}`);
  }

  // ---------- Nhận dạng sinh vật bằng hình ảnh ----------
  // refs.icons[slug]  = { type, name, thumb }  ảnh mẫu thu từ gameta.gg (chỉ lưu trên máy bạn)
  // refs.learned[slug] = [thumb...]             ảnh chụp thật trong game bạn đã xác nhận (chính xác hơn)
  let refs = { icons: {}, learned: {} };
  let refFeats = []; // [{ key: slug, feats }]
  let scanner = null;
  let lastScan = null; // { thumb, results, markedId, prevCaught }
  const REFS_LS = 'petit-overlay-refs';
  const SCAN_TYPES = [['fish/', 'Cá'], ['bugs/', 'Côn trùng'], ['shore-creatures/', 'Sinh vật bờ biển']];
  const CAT_BY_TYPE = { fish: 'Fish', bugs: 'Insect', 'shore-creatures': 'Shore Creature' };

  async function loadRefs() {
    try {
      refs = (api ? await api.loadRefs() : JSON.parse(localStorage.getItem(REFS_LS) || 'null')) || refs;
      refs.icons ||= {};
      refs.learned ||= {};
    } catch { /* bỏ qua */ }
    await rebuildFeats();
  }
  function saveRefs() {
    if (api) api.saveRefs(refs);
    else try { localStorage.setItem(REFS_LS, JSON.stringify(refs)); } catch { /* quá dung lượng */ }
  }

  const loadImage = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });

  async function imageToData(src, max = 96) {
    const im = await loadImage(src);
    const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * s));
    c.height = Math.max(1, Math.round(im.naturalHeight * s));
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0, c.width, c.height);
    return { data: g.getImageData(0, 0, c.width, c.height), canvas: c };
  }

  async function rebuildFeats() {
    const out = [];
    const jobs = [];
    for (const [slug, icon] of Object.entries(refs.icons)) jobs.push([slug, icon.thumb]);
    for (const [slug, list] of Object.entries(refs.learned)) for (const t of list) jobs.push([slug, t]);
    for (const [slug, thumb] of jobs) {
      try { out.push({ key: slug, feats: Vision.extract((await imageToData(thumb)).data) }); } catch { /* ảnh hỏng */ }
    }
    refFeats = out;
  }

  const creatureBySlug = (slug) => list('creatures').find((c) => c.slug === slug);
  const iconOf = (c) => (c?.slug && (refs.learned[c.slug]?.[0] || refs.icons[c.slug]?.thumb)) || '';
  const refCount = (type) => Object.values(refs.icons).filter((i) => i.type === type).length;

  // Đánh dấu theo slug; chưa có trong danh sách thì tạo mục mới
  function markBySlug(slug) {
    let c = creatureBySlug(slug);
    if (!c) {
      const icon = refs.icons[slug] || {};
      c = { id: 'u-' + slug, slug, name: icon.name || slug, category: CAT_BY_TYPE[icon.type] || 'Other', note: 'Thêm từ nhận dạng hình ảnh' };
      data.custom.creatures.push(c);
    }
    const prev = data.caught[c.id];
    data.caught[c.id] = prev || Date.now();
    save();
    return { id: c.id, prev };
  }

  function learn(slug, thumb) {
    const arr = (refs.learned[slug] ||= []);
    arr.unshift(thumb);
    if (arr.length > 5) arr.length = 5;
    saveRefs();
    imageToData(thumb).then(({ data: d }) => refFeats.push({ key: slug, feats: Vision.extract(d) }));
  }

  // ---------- Nhận dạng: chung cho đọc tên (OCR) và so hình ----------
  // Vùng mặc định cho chế độ đọc tên: cột bên trái giữa màn hình, nơi game hiện thông báo nhặt đồ
  const DEFAULT_TEXT_REGION = { x: 0.01, y: 0.45, w: 0.27, h: 0.27 };
  const scanMode = () => data.settings.scan.mode || 'text';
  const scanRegion = () => (scanMode() === 'text' ? data.settings.scan.regionText || DEFAULT_TEXT_REGION : data.settings.scan.region);

  function markById(id) {
    const prev = data.caught[id];
    data.caught[id] = prev || Date.now();
    save();
    return { id, prev };
  }
  const markResult = (r) => (r.kind === 'slug' ? markBySlug(r.key) : markById(r.key));

  // Nhật ký những thứ vừa nhặt (cả vật phẩm không có trong danh sách sinh vật)
  function logPickup(text, id) {
    (data.pickups ||= []).unshift({ t: Date.now(), text, id: id || null });
    if (data.pickups.length > 30) data.pickups.length = 30;
    save();
  }

  // ---- So khớp tên mờ: xem renderer/textmatch.js ----
  let nameIndex = null, nameIndexSrc = null;
  function getNameIndex() {
    const all = list('creatures');
    if (nameIndexSrc !== all.length + ':' + SEED.version) {
      // Mỗi sinh vật có thể có nhiều tên (tên Việt + tên Anh cũ); mục chỉ mục dùng id làm khóa
      nameIndex = TextMatch.buildIndex(all.flatMap((c) => [c.name, ...(c.aliases || [])].map((n) => ({ key: c.id, name: n }))));
      nameIndexSrc = all.length + ':' + SEED.version;
    }
    return nameIndex;
  }
  // Những chữ OCR hay đọc sai mà bạn đã sửa: lần sau khớp thẳng
  const learnedRead = (line) => data.ocrFixes?.[TextMatch.stripMarks(TextMatch.clean(line))];
  function rankNames(line, topN = 3) {
    const byId = new Map(list('creatures').map((c) => [c.id, c]));
    const fixed = learnedRead(line);
    const res = TextMatch.matchLine(line, getNameIndex(), topN + 3)
      .filter((r, i, arr) => arr.findIndex((x) => x.key === r.key) === i) // mỗi sinh vật một lần
      .slice(0, topN)
      .map((r) => ({ kind: 'id', key: r.key, name: byId.get(r.key)?.name || r.name, icon: iconOf(byId.get(r.key)), score: r.score }));
    if (fixed && byId.has(fixed)) {
      const c = byId.get(fixed);
      return [{ kind: 'id', key: c.id, name: c.name, icon: iconOf(c), score: 1 }, ...res.filter((r) => r.key !== fixed)].slice(0, topN);
    }
    return res;
  }
  // Tách dòng, bỏ số lượng "x2" ở cuối và các dòng không giống tên
  function parseLines(text) {
    return String(text || '').split(/\n+/)
      .map((l) => l.replace(/\s*[x×]\s*\d+\s*$/i, '').trim())
      .filter((l) => (l.match(/\p{L}/gu) || []).length >= 3 && l.length <= 60);
  }

  const recentReads = new Map(); // chống ghi trùng khi thông báo còn trên màn hình
  async function readText(dataUrl) {
    const ocr = api ? api.ocr : window.__ocrStub;
    if (!ocr) throw new Error('Không có bộ đọc chữ');
    return (await ocr(dataUrl)).text;
  }

  // Ảnh nhỏ để hiển thị/học (cạnh dài tối đa 128px)
  function smallCopy(canvas, max = 128) {
    const k = Math.min(1, max / Math.max(canvas.width, canvas.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(canvas.width * k));
    c.height = Math.max(1, Math.round(canvas.height * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(canvas, 0, 0, c.width, c.height);
    return { img: g.getImageData(0, 0, c.width, c.height), url: c.toDataURL('image/png') };
  }

  async function onDetect(img, canvas, opts) {
    try {
      if (scanMode() === 'text') return await onDetectText(canvas, opts);
      const small = smallCopy(canvas);
      return onDetectImage(small.img, small.url, opts);
    } catch (e) {
      scanMsg('Lỗi nhận dạng: ' + e.message);
    }
  }

  async function onDetectText(canvas, { manual }) {
    const s = data.settings.scan;
    const [plain, binary] = ScanUtil.ocrImages(canvas);
    const thumb = smallCopy(canvas, 240).url;
    let lines = parseLines(await readText(plain));
    let ranked = lines.map((line) => ({ line, results: rankNames(line) }));
    // Ảnh gốc không ra tên nào: thử lại với ảnh đã tách chữ trắng
    if (!ranked.some((r) => r.results[0]?.score >= 0.6)) {
      const more = parseLines(await readText(binary));
      ranked = ranked.concat(more.map((line) => ({ line, results: rankNames(line) })));
      lines = lines.concat(more);
    }
    ranked = ranked.filter((r) => r.results.length);
    const now = Date.now();
    for (const [k, t] of recentReads) if (now - t > 6000) recentReads.delete(k);
    let asked = false, marked = 0;
    for (const { line, results } of ranked) {
      const key = TextMatch.stripMarks(TextMatch.clean(line));
      if (!manual && recentReads.has(key)) continue;
      recentReads.set(key, now);
      const top = results[0];
      const margin = top.score - (results[1]?.score || 0);
      if (s.auto && top.score >= s.threshold && margin >= 0.04) {
        const r = markById(top.key);
        logPickup(top.name, top.key);
        lastScan = { thumb, results, line, markedId: r.id, prevCaught: r.prev };
        marked++;
        renderToast('auto');
      } else if (top.score >= 0.6 && !asked) {
        asked = true;
        lastScan = { thumb, results, line };
        renderToast('ask');
      } else if (top.score < 0.6) {
        logPickup(line); // vật phẩm không phải sinh vật (gỗ, quặng, hoa…): chỉ ghi vào nhật ký
      }
    }
    if (manual && !marked && !asked) {
      showToast(lines.length ? `Đọc được: “${esc(lines.join(' / '))}”, không khớp sinh vật nào. Đã ghi vào nhật ký nhặt đồ.` : '<span class="muted">Không đọc được chữ trong vùng quét.</span>');
    }
    if (marked || ranked.length) render();
  }

  function onDetectImage(img, thumb, { manual }) {
    if (!refFeats.length) return showToast('<span class="muted">Chưa có ảnh mẫu. Vào ⚙ → Thu thập ảnh mẫu.</span>');
    const results = Vision.rank(Vision.extract(img), refFeats, 3).map((r) => ({
      kind: 'slug', key: r.key, score: r.score,
      name: creatureBySlug(r.key)?.name || refs.icons[r.key]?.name || r.key,
      icon: refs.icons[r.key]?.thumb || '',
    }));
    const top = results[0], margin = top.score - (results[1]?.score || 0);
    const s = data.settings.scan;
    lastScan = { thumb, results, learnable: true };
    if (s.auto && top.score >= s.threshold && margin >= 0.06) {
      const r = markBySlug(top.key);
      lastScan.markedId = r.id;
      lastScan.prevCaught = r.prev;
      logPickup(top.name, r.id);
      renderToast('auto');
      render();
    } else if (manual || top.score >= s.threshold - 0.12) {
      renderToast('ask');
    }
    // Điểm thấp khi quét liên tục: nhiều khả năng không phải bảng "bắt được", bỏ qua
  }

  // Cập nhật dữ liệu game một click: nút ⟳ trên thanh tiêu đề, menu khay, nút trong ⚙
  async function updateGameData() {
    const btn = $('#btn-update');
    const msg = $('#data-msg');
    if (!api) {
      if (msg) msg.textContent = 'Chỉ hoạt động trong app';
      return;
    }
    if (btn.classList.contains('busy')) return;
    btn.classList.add('busy');
    showToast('⟳ Đang kiểm tra dữ liệu mới…');
    if (msg) msg.textContent = 'Đang kiểm tra…';
    try {
      const r = await api.checkGameData();
      // Có bản mới thì sự kiện data-updated tự vẽ lại và báo
      if (!r.ok) {
        showToast(`⚠ Chưa cập nhật được: ${esc(r.reason)}. Vẫn dùng bản ${esc(r.version ?? '?')}`);
        if (msg) msg.textContent = r.reason;
      } else if (!r.updated) {
        showToast(`✓ Dữ liệu đã là bản mới nhất (bản ${esc(r.version)})`);
        if (msg) msg.textContent = `Đang dùng bản mới nhất (${r.version})`;
      }
    } catch (e) {
      showToast(`⚠ Lỗi: ${esc(e?.message || e)}`);
      if (msg) msg.textContent = 'Lỗi khi kiểm tra';
    } finally {
      btn.classList.remove('busy');
    }
  }

  function showToast(html) {
    const t = $('#scan-toast');
    t.innerHTML = html;
    t.hidden = false;
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => { t.hidden = true; }, 12000);
  }

  function renderToast(mode) {
    const { thumb, results, line } = lastScan;
    const pct = (x) => Math.round(x * 100) + '%';
    const read = line ? `<span class="muted">đọc được “${esc(line)}”</span>` : '';
    const pic = lastScan.learnable ? `<img class="thumb big" src="${thumb}"/>` : '';
    if (mode === 'auto') {
      const top = results[0];
      showToast(`
        <div class="row">${pic}${top.icon ? `<img class="thumb" src="${esc(top.icon)}"/>` : ''}<span class="name">✓ Đã ghi: ${esc(top.name)}</span><span class="muted">${pct(top.score)}</span></div>
        <div class="cands"><button data-scan="undo">Hoàn tác</button><button data-scan="wrong">Sai rồi, chọn lại</button></div>`);
    } else {
      showToast(`
        <div class="row">${pic}<span class="name">${line ? 'Có phải là…' : 'Đây là con nào?'}</span>${read}</div>
        <div class="cands">
          ${results.map((r, i) => `<button data-scan-pick="${i}">${r.icon ? `<img class="thumb" src="${esc(r.icon)}"/>` : ''}${esc(r.name)} <span class="muted">${pct(r.score)}</span></button>`).join('')}
          <button data-scan="none">Không phải</button>
        </div>`);
    }
  }

  function onToastClick(e) {
    const pickIdx = e.target.closest('[data-scan-pick]')?.dataset.scanPick;
    const act = e.target.closest('[data-scan]')?.dataset.scan;
    if (!lastScan) return;
    const undo = () => { if (lastScan.markedId && !lastScan.prevCaught) delete data.caught[lastScan.markedId]; };
    if (pickIdx !== undefined) {
      const r = lastScan.results[Number(pickIdx)];
      undo();
      const m = markResult(r);
      logPickup(r.name, m.id);
      if (lastScan.line) (data.ocrFixes ||= {})[TextMatch.stripMarks(TextMatch.clean(lastScan.line))] = m.id;
      if (lastScan.learnable) learn(r.key, lastScan.thumb); // ghi nhớ ảnh trong game để lần sau nhận chính xác hơn
      showToast(`✓ Đã ghi: ${esc(r.name)}${lastScan.learnable ? ' <span class="muted">(đã học thêm ảnh này)</span>' : ''}`);
      lastScan = null;
      save();
      render();
    } else if (act === 'undo') {
      undo();
      save(); render();
      $('#scan-toast').hidden = true;
    } else if (act === 'wrong') {
      undo();
      lastScan.markedId = null;
      save(); render();
      renderToast('ask');
    } else if (act === 'none') {
      $('#scan-toast').hidden = true;
    }
  }

  function makeScanner() {
    return Scanner({
      getRegion: scanRegion,
      onDetect,
      onError: (e) => scanMsg('Không chụp được màn hình: ' + e.message),
      // Đọc tên: chỉ chạy OCR khi vùng quét có chữ trắng (thông báo nhặt đồ)
      accept: (img) => {
        if (scanMode() !== 'text') return true;
        const w = ScanUtil.whiteRatio(img);
        return w > 0.004 && w < 0.4;
      },
    });
  }

  async function toggleScan(force) {
    if (!api) return;
    const s = data.settings.scan;
    if (scanMode() === 'image') {
      if (!s.region) { tab = 'settings'; render(); return scanMsg('Hãy chọn vùng quét trước'); }
      if (!refFeats.length) { tab = 'settings'; render(); return scanMsg('Hãy thu thập ảnh mẫu trước'); }
    }
    scanner ||= makeScanner();
    const on = force ?? !scanner.running;
    if (on) {
      await api.protectFromCapture(true);
      if (await scanner.start()) s.enabled = true;
    } else {
      scanner.stop();
      await api.protectFromCapture(false);
      s.enabled = false;
    }
    $('#btn-scan').classList.toggle('on', scanner.running);
    save();
  }

  async function scanOnce() {
    if (!api) return;
    if (scanMode() === 'image' && !data.settings.scan.region) return toggleScan(true);
    scanner ||= makeScanner();
    await api.protectFromCapture(true);
    await scanner.scanOnce();
    if (!scanner.running) api.protectFromCapture(false);
  }

  function scanMsg(text) {
    const el = $('#scan-msg');
    if (el) el.textContent = text;
    else showToast(esc(text));
  }

  // Lấy danh sách ảnh trên trang gameta đang mở (chạy bên trong khung web)
  function collectorScript() {
    return [...document.querySelectorAll('a[href]')].map((a) => {
      const m = (a.getAttribute('href') || '').match(/\/petit-planet\/[a-z-]+\/(fish|bugs|shore-creatures)\/([a-z0-9-]+)\/?$/);
      const img = a.querySelector('img');
      if (!m || !img) return null;
      const src = img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src');
      if (!src) return null;
      return { type: m[1], slug: m[2], name: (img.alt || '').replace(/^Petit Planet\s*/i, '').trim(), src: new URL(src, location.href).href };
    }).filter(Boolean);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function waitLoad() {
    return new Promise((res) => {
      const done = () => { webview.removeEventListener('did-stop-loading', done); res(); };
      webview.addEventListener('did-stop-loading', done);
      setTimeout(done, 15000);
    });
  }

  async function collectRefs() {
    if (!api) return scanMsg('Chỉ hoạt động trong app');
    tab = 'web';
    render();
    ensureWebview();
    await sleep(300);
    const items = [];
    for (const [path, label] of SCAN_TYPES) {
      webMsg(`Đang mở trang ${label}…`);
      const loaded = waitLoad();
      webview.loadURL(GAMETA + path);
      await loaded;
      await sleep(1200);
      // cuộn xuống cuối để trang nạp hết ảnh (nếu có nạp lười)
      await webview.executeJavaScript('new Promise(r=>{let y=0;const t=setInterval(()=>{window.scrollBy(0,1500);y+=1500;if(y>document.body.scrollHeight){clearInterval(t);window.scrollTo(0,0);r()}},120)})');
      await sleep(500);
      const found = await webview.executeJavaScript(`(${collectorScript.toString()})()`);
      items.push(...found);
      webMsg(`${label}: tìm thấy ${found.length} ảnh`);
    }
    const todo = items.filter((it, i) => items.findIndex((x) => x.slug === it.slug) === i && !refs.icons[it.slug]);
    let done = 0, failed = 0;
    const worker = async () => {
      while (todo.length) {
        const it = todo.shift();
        try {
          const dataUrl = await api.fetchRef(it.src);
          const { canvas } = await imageToData(dataUrl, 96);
          const name = creatureBySlug(it.slug)?.name || it.name || it.slug;
          refs.icons[it.slug] = { type: it.type, name, thumb: canvas.toDataURL('image/png') };
        } catch { failed++; }
        done++;
        if (done % 10 === 0) webMsg(`Đang tải ảnh mẫu ${done}/${done + todo.length}…`);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]); // tải song song 4 ảnh, tránh làm phiền máy chủ
    saveRefs();
    await rebuildFeats();
    webMsg(`Xong: ${Object.keys(refs.icons).length} ảnh mẫu${failed ? `, lỗi ${failed}` : ''}`);
    tab = 'settings';
    render();
    scanMsg(`Đã có ${Object.keys(refs.icons).length} ảnh mẫu`);
  }

  async function pickRegion() {
    if (!api) return scanMsg('Chỉ hoạt động trong app');
    const r = await api.selectRegion();
    if (r) {
      if (scanMode() === 'text') data.settings.scan.regionText = r;
      else data.settings.scan.region = r;
      save();
      render();
      scanMsg('Đã lưu vùng quét');
    }
  }

  function applyOpacity() {
    if (api) api.setOpacity(data.settings.opacity);
    else document.getElementById('panel').style.opacity = data.settings.opacity;
  }

  (async () => {
    await load();
    await loadRefs();
    if (api && api.failedShortcuts) {
      const failed = await api.failedShortcuts();
      if (failed.length) {
        warnings.shortcuts = '⚠ Phím tắt đang bị app khác dùng: ' + failed.map((f) => f.accel + ' (' + f.label + ')').join(', ') +
          '. Dùng icon 🪐 ở khay hệ thống (góc dưới phải) thay thế.';
        showWarnings();
      }
    }
    document.getElementById('warn-bar').addEventListener('click', () => { warnings.shortcuts = ''; showWarnings(); });
    if (!api) window.__overlayTest = { onDetect, rebuildFeats: async (r) => { refs = r; await rebuildFeats(); render(); } }; // chỉ để kiểm thử ngoài Electron
    bind();
    applyOpacity();
    render();
    // Cập nhật đồng hồ reset, đếm ngược sự kiện mỗi phút (không làm gián đoạn khi đang gõ)
    setInterval(() => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (tab === 'today' && !query && !typing && $('#modal').hidden) render();
      else checkDailyReset();
    }, 60000);
  })();
})();
