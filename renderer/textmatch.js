// So khớp mờ chữ đọc được (OCR) với danh sách tên sinh vật.
// OCR hay đọc sai dấu ("Văn" thay vì "Vằn") hoặc dính ký tự rác từ biểu tượng ("@) Tôm Sú Vằn"),
// nên so cả bản bỏ dấu lẫn bản có dấu, và thử mọi đoạn từ liên tiếp trong dòng chữ.
(() => {
  'use strict';

  const stripMarks = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  // Giữ chữ cái (kể cả tiếng Việt), số và khoảng trắng; viết thường
  const clean = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  const sim = (a, b) => (a.length || b.length ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 0);

  // entries: [{ key, name }] (name có dấu). Trả về chỉ mục dùng lại nhiều lần
  function buildIndex(entries) {
    return entries
      .filter((e) => e.name)
      .map((e) => {
        const full = clean(e.name);
        return { key: e.key, name: e.name, full, bare: stripMarks(full), words: full.split(' ').length };
      });
  }

  // Điểm 0..1 giữa một đoạn chữ OCR và một tên
  function score(seg, segBare, entry) {
    return 0.75 * sim(segBare, entry.bare) + 0.25 * sim(seg, entry.full);
  }

  // Tìm tên khớp nhất cho một dòng chữ OCR. Trả về top N { key, name, score, read }
  function matchLine(line, index, topN = 3) {
    const tokens = clean(line).split(' ').filter(Boolean);
    // Bỏ ký tự rác 1 chữ ở đầu dòng (thường do biểu tượng bị đọc thành chữ)
    while (tokens.length > 1 && tokens[0].length === 1 && !/^[\p{L}]$/u.test(tokens[0])) tokens.shift();
    if (!tokens.length) return [];
    const best = new Map();
    for (const e of index) {
      let top = 0, read = '';
      // Thử các đoạn từ liên tiếp có số từ gần bằng tên (±1)
      for (let n = Math.max(1, e.words - 1); n <= Math.min(tokens.length, e.words + 1); n++) {
        for (let i = 0; i + n <= tokens.length; i++) {
          const seg = tokens.slice(i, i + n).join(' ');
          // Trừ điểm cho mỗi từ thừa ngoài đoạn khớp, để "Cá Hồi Vân Vàng" không bị khớp nhầm thành "Cá Hồi Vân"
          const extra = tokens.length - n;
          const s = score(seg, stripMarks(seg), e) - 0.05 * extra;
          if (s > top) { top = s; read = seg; }
        }
      }
      if (top > (best.get(e.key)?.score || 0)) best.set(e.key, { key: e.key, name: e.name, score: top, read });
    }
    return [...best.values()].sort((a, b) => b.score - a.score).slice(0, topN);
  }

  // Văn bản nhiều dòng (nhiều thông báo xếp chồng): khớp từng dòng
  function matchText(text, index, topN = 3) {
    return String(text || '')
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => clean(l).replace(/\s/g, '').length >= 3)
      .map((l) => ({ line: l, results: matchLine(l, index, topN) }))
      .filter((r) => r.results.length);
  }

  const api = { buildIndex, matchLine, matchText, clean, stripMarks, levenshtein };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.TextMatch = api;
})();
