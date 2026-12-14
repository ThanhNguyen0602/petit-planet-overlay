#!/usr/bin/env node
// Phát hành dữ liệu game mới bằng một lệnh: npm run data:release
//   1. Kiểm tra data/game-data.json (cú pháp, ID trùng, ID bị xoá, giá trị sai)
//   2. Tăng "version" và ghi ngày vào "updated"
//   3. Commit và push lên nhánh main, app của mọi người sẽ tự tải về
// Tuỳ chọn:
//   --dry-run   chỉ kiểm tra, không sửa file, không commit
//   --no-push   sửa file và commit nhưng không push
//   -m "..."    nội dung commit (mặc định: "Dữ liệu game vN")
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'data', 'game-data.json');
const REL = 'data/game-data.json';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const noPush = args.includes('--no-push');
const msgIdx = args.indexOf('-m');
const customMsg = msgIdx >= 0 ? args[msgIdx + 1] : '';

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const fail = (lines) => {
  console.error('\n✗ Chưa phát hành được:\n' + [].concat(lines).map((l) => '  - ' + l).join('\n') + '\n');
  process.exit(1);
};

// ---------- Đọc file ----------
let text = fs.readFileSync(FILE, 'utf8');
let data;
try {
  data = JSON.parse(text);
} catch (e) {
  fail(`File JSON sai cú pháp: ${e.message}\n    (thường do thiếu/thừa dấu phẩy hoặc ngoặc)`);
}

// Bản đã phát hành gần nhất (trên commit HEAD)
let prev = null;
try {
  prev = JSON.parse(git('show', `HEAD:${REL}`));
} catch {
  /* file chưa từng được commit */
}

// ---------- Kiểm tra ----------
const errors = [];
const warns = [];
const LISTS = { creatures: 'c-', recipes: 'r-', neighbors: 'n-' };
const ENUMS = {
  type: ['fish', 'bugs', 'shore-creatures'],
  category: ['Freshwater Fish', 'Saltwater Fish', 'Fish', 'Insect', 'Shore Creature'],
  time: ['All day', 'Day', 'Night'],
  weather: ['Any', 'Rain'],
};
const SEASONS = ['All year', 'Spring', 'Summer', 'Autumn', 'Winter'];

const seen = new Map();
for (const [key, prefix] of Object.entries(LISTS)) {
  if (!Array.isArray(data[key])) {
    errors.push(`Thiếu danh sách "${key}"`);
    continue;
  }
  data[key].forEach((it, i) => {
    const where = `${key}[${i}]${it?.name ? ` (${it.name})` : ''}`;
    if (!it || typeof it !== 'object') return errors.push(`${where}: không phải một mục hợp lệ`);
    if (typeof it.id !== 'string' || !it.id) return errors.push(`${where}: thiếu "id"`);
    if (typeof it.name !== 'string' || !it.name.trim()) errors.push(`${where}: thiếu "name"`);
    if (!it.id.startsWith(prefix)) errors.push(`${where}: id "${it.id}" phải bắt đầu bằng "${prefix}"`);
    if (seen.has(it.id)) errors.push(`${where}: trùng id "${it.id}" với ${seen.get(it.id)}`);
    else seen.set(it.id, where);
    if (key === 'creatures') {
      for (const [f, ok] of Object.entries(ENUMS)) {
        if (it[f] !== undefined && !ok.includes(it[f])) errors.push(`${where}: ${f} = "${it[f]}" không hợp lệ (chỉ được: ${ok.join(', ')})`);
      }
      if (it.seasons !== undefined) {
        if (!Array.isArray(it.seasons)) errors.push(`${where}: "seasons" phải là danh sách, ví dụ ["Spring", "Summer"]`);
        else it.seasons.filter((s) => !SEASONS.includes(s)).forEach((s) => errors.push(`${where}: mùa "${s}" không hợp lệ (chỉ được: ${SEASONS.join(', ')})`));
      }
    }
  });
}

// Mục đã phát hành mà bị xoá hoặc đổi id: tiến độ của người dùng sẽ mất
if (prev) {
  for (const key of Object.keys(LISTS)) {
    const now = new Set((data[key] || []).map((x) => x?.id));
    for (const old of prev[key] || []) {
      if (!now.has(old.id)) errors.push(`Mục "${old.name}" (id ${old.id}) đã bị xoá hoặc đổi id. Không đổi id; muốn đổi tên thì chỉ sửa "name"`);
    }
  }
  const oldLegacy = Object.keys(prev.legacyIds || {});
  if (oldLegacy.some((k) => !(data.legacyIds || {})[k])) errors.push('Không được xoá/sửa "legacyIds"');
}

if (errors.length) fail(errors);

// ---------- Có gì thay đổi? ----------
const strip = (d) => d && JSON.stringify({ ...d, version: 0, updated: '' });
if (prev && strip(prev) === strip(data)) {
  console.log(`\nKhông có thay đổi nào so với bản đã phát hành (v${prev.version}). Sửa ${REL} trước rồi chạy lại.\n`);
  process.exit(0);
}

const summary = [];
if (prev) {
  for (const key of Object.keys(LISTS)) {
    const old = new Map((prev[key] || []).map((x) => [x.id, JSON.stringify(x)]));
    const added = data[key].filter((x) => !old.has(x.id)).length;
    const changed = data[key].filter((x) => old.has(x.id) && old.get(x.id) !== JSON.stringify(x)).length;
    const label = { creatures: 'sinh vật', recipes: 'món', neighbors: 'hàng xóm' }[key];
    if (added || changed) summary.push([added && `+${added} ${label}`, changed && `sửa ${changed} ${label}`].filter(Boolean).join(', '));
  }
}

// ---------- Tăng version, ghi ngày ----------
const prevVersion = prev && Number.isFinite(prev.version) ? prev.version : 0;
const newVersion = Math.max(prevVersion + 1, Number(data.version) || 0);
const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD theo giờ máy

// Chỉ sửa đúng 2 dòng để không định dạng lại cả file
const vRe = /("version"\s*:\s*)\d+/;
const uRe = /("updated"\s*:\s*)"[^"]*"/;
if (!vRe.test(text)) fail('Không tìm thấy dòng "version" trong file');
text = text.replace(vRe, `$1${newVersion}`);
text = uRe.test(text) ? text.replace(uRe, `$1"${today}"`) : text;
JSON.parse(text); // chắc chắn vẫn đúng cú pháp

console.log(`\n✓ Dữ liệu hợp lệ: ${data.creatures.length} sinh vật, ${data.recipes.length} công thức, ${data.neighbors.length} hàng xóm`);
if (summary.length) console.log('  Thay đổi: ' + summary.join(' · '));
warns.forEach((w) => console.log('  ! ' + w));
console.log(`  Phiên bản: ${prevVersion} → ${newVersion} (ngày ${today})`);

if (dryRun) {
  console.log('\n(--dry-run) Không sửa file, không commit.\n');
  process.exit(0);
}

// ---------- Ghi file, commit, push ----------
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== 'main') fail(`Đang ở nhánh "${branch}". App chỉ đọc dữ liệu trên nhánh main, hãy chuyển sang main rồi chạy lại`);

fs.writeFileSync(FILE, text);
git('add', REL);
const message = customMsg || `Dữ liệu game v${newVersion}` + (summary.length ? `: ${summary.join(', ')}` : '');
git('commit', '-m', message, '--', REL);
console.log(`✓ Đã commit: ${message}`);

if (noPush) {
  console.log('\n(--no-push) Chưa push. Khi sẵn sàng: git push origin main\n');
  process.exit(0);
}
try {
  execFileSync('git', ['push', 'origin', 'main'], { cwd: ROOT, stdio: 'inherit' });
} catch {
  fail('Push không thành công (xem lỗi git ở trên). Commit vẫn còn trên máy; sửa xong chạy: git push origin main');
}
console.log(`\n✓ Đã phát hành bản ${newVersion}. App của mọi người sẽ tự tải về lúc mở app hoặc trong vòng 6 giờ.`);
console.log('  (GitHub có thể mất vài phút để cập nhật bản lưu tạm.)\n');
