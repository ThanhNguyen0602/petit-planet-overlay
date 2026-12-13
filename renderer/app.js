// Petit Planet Overlay - giao diện
(() => {
  'use strict';

  const api = window.api || null; // null khi mở index.html trực tiếp trong trình duyệt
  const SEED = window.SEED;
  const LS_KEY = 'petit-overlay-data';

  // ---------- Định nghĩa trường cho từng loại dữ liệu ----------
  const CATEGORY_VI = {
    'Freshwater Fish': 'Cá nước ngọt',
    'Saltwater Fish': 'Cá nước mặn',
    Insect: 'Côn trùng',
    'Sea Creature': 'Sinh vật biển',
    Other: 'Khác',
  };
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const SEASON_VI = { Spring: 'Xuân', Summer: 'Hạ', Autumn: 'Thu', Winter: 'Đông', 'All year': 'Quanh năm' };
  const TIME_VI = { Day: 'Ban ngày', Night: 'Ban đêm', 'All day': 'Cả ngày' };
  const REGIONS = ['Hexia', 'Taffeh', 'Starsea', 'Norvanya'];
  const TIERS = ['Simple', 'Signature', 'Banquet', 'Secret'];
  const TIER_VI = { Simple: 'Thường', Signature: 'Đặc trưng', Banquet: 'Yến tiệc', Secret: 'Bí truyền' };
  const tierText = (t) => TIER_VI[t] || t || '';

  const SCHEMAS = {
    creatures: {
      label: 'sinh vật',
      fields: [
        { key: 'name', label: 'Tên *', required: true },
        { key: 'category', label: 'Loại', type: 'select', options: Object.keys(CATEGORY_VI), display: (v) => CATEGORY_VI[v] || v },
        { key: 'habitat', label: 'Nơi sống (Sông, Biển, Hồ cao nguyên…)' },
        { key: 'region', label: 'Vùng (Mọi vùng, Hexia, Taffeh…)' },
        { key: 'time', label: 'Thời gian', type: 'select', options: ['All day', 'Day', 'Night'], display: (v) => TIME_VI[v] },
        { key: 'seasons', label: 'Mùa (Xuân, Hạ, Thu, Đông, cách nhau dấu phẩy, hoặc Quanh năm)', list: true },
        { key: 'weather', label: 'Thời tiết', type: 'select', options: ['Any', 'Rain'], display: (v) => (v === 'Rain' ? 'Mưa' : 'Bất kỳ') },
        { key: 'price', label: 'Giá bán (Dough)', type: 'number' },
        { key: 'note', label: 'Ghi chú', type: 'textarea' },
      ],
    },
    recipes: {
      label: 'công thức',
      fields: [
        { key: 'name', label: 'Tên món *', required: true },
        { key: 'tier', label: 'Hạng', type: 'select', options: TIERS, display: tierText },
        { key: 'station', label: 'Dụng cụ (Nồi nấu, Lò nướng, Máy xay)' },
        { key: 'ingredients', label: 'Nguyên liệu (nối bằng +)', type: 'textarea' },
        { key: 'strength', label: 'Hồi thể lực (Strength)', type: 'number' },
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
  const ID_VERSION = 2; // 2 = mã sinh từ tên (c-calico-koi); bản trước dùng số thứ tự (c0)
  const defaultData = () => ({
    idVersion: ID_VERSION,
    caught: {},
    custom: { creatures: [], recipes: [], neighbors: [] },
    overrides: {},
    deleted: {},
    settings: {
      opacity: 0.95,
      now: { region: '', season: 'Winter', time: 'Day', weather: 'Any' },
      creatureFilter: 'all',
      creatureCategory: '',
      recipeTier: '',
    },
  });

  let data = defaultData();
  let tab = 'caught';
  let query = '';
  const expanded = new Set();
  let throughOn = false;

  async function load() {
    try {
      let saved = null;
      if (api) saved = (await api.loadState())?.data;
      else saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (saved) {
        data = fromSaved(saved);
        if (saved.idVersion !== data.idVersion) save(); // lưu ngay bản đã chuyển mã
      }
    } catch (e) {
      console.warn('Không đọc được dữ liệu đã lưu', e);
    }
  }

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (api) {
        api.saveState(data).then(
          (ok) => setSaveError(!ok),
          () => setSaveError(true),
        );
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
    bar.textContent = text;
    bar.hidden = !text;
  }
  function setSaveError(on) {
    warnings.save = on ? '⚠ Không lưu được dữ liệu. Hãy thử Xuất JSON để sao lưu.' : '';
    showWarnings();
  }

  // Dữ liệu từ bản cũ (hoặc file JSON cũ) dùng mã theo số thứ tự: đổi sang mã mới một lần
  function fromSaved(saved) {
    const d = mergeDeep(defaultData(), saved);
    if ((saved && saved.idVersion) >= ID_VERSION) return d;
    const map = {};
    for (const t of ['creatures', 'recipes', 'neighbors']) for (const x of SEED[t]) map[x.legacyId] = x.id;
    for (const key of ['caught', 'overrides', 'deleted']) {
      const out = {};
      for (const [k, v] of Object.entries(d[key] || {})) out[map[k] || k] = v;
      d[key] = out;
    }
    d.idVersion = ID_VERSION;
    return d;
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
  // Nhận cả tiếng Việt (có/không dấu) lẫn tiếng Anh: "Xuân", "xuan", "Spring" -> "Spring"
  const seasonKey = (s) => Object.keys(SEASON_VI).find((k) => norm(k) === norm(s) || norm(SEASON_VI[k]) === norm(s)) || s;

  function matches(item, q) {
    if (!q) return true;
    const skip = new Set(['id', 'legacyId', 'custom']);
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

  function updateProgress() {
    const all = list('creatures');
    const n = all.filter((c) => data.caught[c.id]).length;
    $('#progress').textContent = `${n}/${all.length}`;
  }

  // ---------- Hiển thị từng loại ----------
  function creatureRow(c) {
    const on = !!data.caught[c.id];
    const meta = [c.habitat, c.region, TIME_VI[c.time] || c.time, seasonsText(c.seasons), c.weather === 'Rain' ? 'Mưa' : '']
      .filter(Boolean).join(' · ');
    return `
      <div class="item ${on ? 'caught' : ''}" data-type="creatures" data-id="${esc(c.id)}">
        <div class="row">
          <span class="check ${on ? 'on' : ''}" data-action="toggle" title="Đánh dấu đã bắt">${on ? '✓' : ''}</span>
          <span class="name">${esc(c.name)}</span>
          ${c.custom ? '<span class="tag custom">tự thêm</span>' : ''}
          ${c.price ? `<span class="price">${esc(c.price)} 🥖</span>` : ''}
        </div>
        <div class="meta">${esc(meta)}</div>
        ${expanded.has(c.id) ? details('creatures', c) : ''}
      </div>`;
  }

  function recipeRow(r) {
    return `
      <div class="item" data-type="recipes" data-id="${esc(r.id)}">
        <div class="row">
          <span class="name">${esc(r.name)}</span>
          ${r.custom ? '<span class="tag custom">tự thêm</span>' : ''}
          <span class="tag ${esc(r.tier)}">${esc(tierText(r.tier))}</span>
        </div>
        <div class="meta">${esc(r.ingredients || 'Chưa có nguyên liệu')}${r.station ? ' · ' + esc(r.station) : ''}</div>
        ${expanded.has(r.id) ? details('recipes', r) : ''}
      </div>`;
  }

  function neighborRow(n) {
    return `
      <div class="item" data-type="neighbors" data-id="${esc(n.id)}">
        <div class="row">
          <span class="name">${esc(n.name)}</span>
          ${n.custom ? '<span class="tag custom">tự thêm</span>' : ''}
          <span class="tag">${esc(n.galaxy || '')}</span>
        </div>
        <div class="meta">${esc([n.role, n.birthday && '🎂 ' + n.birthday].filter(Boolean).join(' · '))}</div>
        ${n.loves ? `<div class="meta">❤ ${esc(n.loves)}</div>` : ''}
        ${expanded.has(n.id) ? details('neighbors', n) : ''}
      </div>`;
  }

  function details(type, item) {
    const rows = SCHEMAS[type].fields
      .filter((f) => f.key !== 'name')
      .map((f) => {
        let v = item[f.key];
        if (Array.isArray(v)) v = f.key === 'seasons' ? seasonsText(v) : v.join(', ');
        else if (f.display && v) v = f.display(v);
        if (v === undefined || v === null || v === '') return '';
        return `<dt>${esc(f.label.replace(/\s*\(.*\)|\s*\*/g, ''))}</dt><dd>${esc(v)}</dd>`;
      })
      .join('');
    return `
      <div class="details" data-stop>
        <dl>${rows || '<dd>Chưa có thêm thông tin</dd>'}</dl>
        <div class="actions">
          <button data-action="edit">Sửa</button>
          <button data-action="delete" class="danger">${item.custom ? 'Xóa' : 'Ẩn'}</button>
        </div>
      </div>`;
  }

  const ROW = { creatures: creatureRow, recipes: recipeRow, neighbors: neighborRow };
  const GROUP_TITLE = { creatures: 'Sinh vật', recipes: 'Công thức nấu ăn', neighbors: 'Hàng xóm' };

  // ---------- Render các tab ----------
  function render() {
    updateProgress();
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab && !query));
    const tb = $('#toolbar');
    const ct = $('#content');

    if (query) {
      tb.innerHTML = '';
      const groups = ['creatures', 'recipes', 'neighbors']
        .map((t) => ({ t, items: list(t).filter((x) => matches(x, query)) }))
        .filter((g) => g.items.length);
      ct.innerHTML = groups.length
        ? groups.map((g) => `<div class="group-title">${GROUP_TITLE[g.t]} (${g.items.length})</div>${g.items.slice(0, 40).map(ROW[g.t]).join('')}`).join('')
        : `<div class="empty">Không tìm thấy “${esc(query)}”.<br/>Bạn có thể thêm mới ở các tab.</div>`;
      return;
    }

    const s = data.settings;
    if (tab === 'caught') {
      const cats = [...new Set(list('creatures').map((c) => c.category))];
      tb.innerHTML = `
        ${['all', 'caught', 'missing'].map((f) => `<button class="chip ${s.creatureFilter === f ? 'active' : ''}" data-filter="${f}">${{ all: 'Tất cả', caught: 'Đã bắt', missing: 'Chưa bắt' }[f]}</button>`).join('')}
        <select id="cat-select"><option value="">Mọi loại</option>${cats.map((c) => `<option value="${esc(c)}" ${s.creatureCategory === c ? 'selected' : ''}>${esc(CATEGORY_VI[c] || c)}</option>`).join('')}</select>
        <button class="add-btn" data-add="creatures">+ Thêm</button>`;
      const items = list('creatures').filter((c) =>
        (s.creatureFilter === 'all' || (s.creatureFilter === 'caught') === !!data.caught[c.id]) &&
        (!s.creatureCategory || c.category === s.creatureCategory));
      ct.innerHTML = items.length ? items.map(creatureRow).join('') : '<div class="empty">Chưa có sinh vật nào ở mục này.</div>';
    }

    if (tab === 'now') {
      const n = s.now;
      const opt = (arr, cur, lbl = (x) => x) => arr.map((v) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(lbl(v))}</option>`).join('');
      tb.innerHTML = `
        <select data-now="season">${opt(SEASONS, n.season, (v) => 'Mùa ' + SEASON_VI[v])}</select>
        <select data-now="time">${opt(['Day', 'Night'], n.time, (v) => TIME_VI[v])}</select>
        <select data-now="weather">${opt(['Any', 'Rain'], n.weather, (v) => (v === 'Rain' ? 'Trời mưa' : 'Trời tạnh'))}</select>
        <select data-now="region"><option value="">Mọi vùng</option>${opt(REGIONS, n.region)}</select>`;
      const items = list('creatures').filter((c) => !data.caught[c.id] && canCatchNow(c, n));
      ct.innerHTML = items.length
        ? `<div class="group-title">Chưa bắt & đang xuất hiện (${items.length})</div>` + items.map(creatureRow).join('')
        : '<div class="empty">Không còn sinh vật nào chưa bắt trong điều kiện này 🎉</div>';
    }

    if (tab === 'recipes') {
      tb.innerHTML = `
        ${['', ...TIERS].map((t) => `<button class="chip ${s.recipeTier === t ? 'active' : ''}" data-tier="${t}">${t ? tierText(t) : 'Tất cả'}</button>`).join('')}
        <button class="add-btn" data-add="recipes">+ Thêm</button>`;
      const items = list('recipes').filter((r) => !s.recipeTier || r.tier === s.recipeTier);
      ct.innerHTML = items.length ? items.map(recipeRow).join('') : '<div class="empty">Chưa có công thức nào.</div>';
    }

    if (tab === 'neighbors') {
      tb.innerHTML = '<button class="add-btn" data-add="neighbors">+ Thêm</button>';
      ct.innerHTML = list('neighbors').map(neighborRow).join('');
    }

    if (tab === 'settings') {
      tb.innerHTML = '';
      ct.innerHTML = `
        <div class="settings">
          <label>Độ trong suốt: <b id="op-val">${Math.round(s.opacity * 100)}%</b></label>
          <input type="range" id="opacity" min="30" max="100" value="${Math.round(s.opacity * 100)}" />
          <label>Dữ liệu</label>
          <div class="btn-row">
            <button id="export">Xuất JSON</button>
            <button id="import">Nhập JSON</button>
            <button id="restore">Hiện lại mục đã ẩn</button>
            <button id="reset-caught">Bỏ đánh dấu đã bắt</button>
          </div>
          <label>Phím tắt</label>
          <div class="note">
            <span class="kbd">Ctrl+Shift+O</span> ẩn/hiện overlay<br/>
            <span class="kbd">Ctrl+Shift+F</span> tra cứu nhanh<br/>
            <span class="kbd">Ctrl+Shift+L</span> bật/tắt xuyên chuột<br/>
            <span class="kbd">Ctrl+Shift+Q</span> thoát<br/>
            <span class="kbd">Esc</span> xóa ô tìm kiếm<br/><br/>
            Overlay có nút trên taskbar: bấm để thu nhỏ hoặc hiện lại. Ngoài ra có icon 🪐 ở khay hệ thống (góc dưới phải, có thể nằm trong mũi tên ^): bấm chuột phải để bật xuyên chuột, đưa overlay về góc hoặc thoát.
          </div>
          <div class="note">Kéo thanh tiêu đề để di chuyển, kéo mép cửa sổ để đổi kích thước. Vị trí được nhớ cho lần sau.<br/><br/>
          Dữ liệu gốc tổng hợp từ các wiki cộng đồng (12/2026), có thể lệch so với bản cập nhật mới. Hãy sửa trực tiếp hoặc thêm mục mới.<br/><br/>
          Game cần để ở chế độ <b>Borderless/Windowed</b>; chế độ Fullscreen độc quyền sẽ che overlay.</div>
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
      if (f.list) v = v ? v.split(',').map((x) => seasonKey(x.trim())).filter(Boolean) : ['All year'];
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
    $('#search').addEventListener('input', (e) => { query = e.target.value.trim(); render(); });
    $('#search').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; query = ''; render(); } });

    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      tab = b.dataset.tab;
      query = '';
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
        if (action === 'edit') return openForm(type, item);
        if (action === 'delete') return removeItem(type, item);
        if (e.target.closest('[data-stop]')) return;
        expanded.has(id) ? expanded.delete(id) : expanded.add(id);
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
            data = fromSaved(parsed); save(); render();
          } catch { alert('File JSON không hợp lệ'); }
        }
      }
      if (id === 'restore') { data.deleted = {}; save(); render(); }
      if (id === 'reset-caught' && confirm('Bỏ toàn bộ đánh dấu đã bắt?')) { data.caught = {}; save(); render(); }
    });

    $('#content').addEventListener('input', (e) => {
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

    if (api) {
      api.onFocusSearch(() => { $('#search').focus(); $('#search').select(); });
      api.onClickThrough((on) => {
        throughOn = on;
        $('#btn-through').classList.toggle('on', on);
        $('#through-hint').hidden = !on;
      });
    }
  }

  function applyOpacity() {
    if (api) api.setOpacity(data.settings.opacity);
    else document.getElementById('panel').style.opacity = data.settings.opacity;
  }

  (async () => {
    await load();
    bind();
    if (api && api.failedShortcuts) {
      const failed = await api.failedShortcuts();
      if (failed.length) {
        warnings.shortcuts = '⚠ Phím tắt đang bị app khác dùng: ' + failed.map((f) => f.accel + ' (' + f.label + ')').join(', ') +
          '. Dùng icon 🪐 ở khay hệ thống (góc dưới phải) thay thế.';
        showWarnings();
      }
    }
    document.getElementById('warn-bar').addEventListener('click', () => { warnings.shortcuts = ''; showWarnings(); });
    applyOpacity();
    render();
  })();
})();
