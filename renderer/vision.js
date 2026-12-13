// Nhận dạng hình ảnh sinh vật bằng so khớp đặc trưng đơn giản (không cần thư viện ngoài).
// Dùng được cho cả ảnh mẫu (PNG/WebP có nền trong suốt) lẫn ảnh chụp màn hình (có nền).
(() => {
  'use strict';
  const SIZE = 32; // lưới chuẩn hóa
  const H_BINS = 12, S_BINS = 3, V_BINS = 3;

  // ---------- Tiện ích pixel ----------
  function px(img, x, y) {
    const i = (y * img.width + x) * 4;
    return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h, max ? d / max : 0, max];
  }

  function median(arr) {
    const s = [...arr].sort((a, b) => a - b);
    return s[s.length >> 1];
  }

  // ---------- Tách sinh vật khỏi nền ----------
  // Trả về mảng mask (1 = thuộc sinh vật) cùng kích thước ảnh
  function foregroundMask(img) {
    const { width: w, height: h } = img;
    const mask = new Uint8Array(w * h);
    // Ảnh có kênh alpha thật (ảnh mẫu từ web): dùng alpha
    let transparentBorder = 0, border = 0;
    for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { border++; if (px(img, x, y)[3] < 200) transparentBorder++; }
    for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { border++; if (px(img, x, y)[3] < 200) transparentBorder++; }
    if (transparentBorder / border > 0.5) {
      for (let i = 0; i < w * h; i++) mask[i] = img.data[i * 4 + 3] > 60 ? 1 : 0;
      return mask;
    }
    // Ảnh chụp màn hình: ước lượng màu nền từ viền (trung vị), lấy các điểm khác nền rõ rệt
    const rs = [], gs = [], bs = [];
    const take = (x, y) => { const p = px(img, x, y); rs.push(p[0]); gs.push(p[1]); bs.push(p[2]); };
    for (let x = 0; x < w; x++) { take(x, 0); take(x, 1); take(x, h - 1); take(x, h - 2); }
    for (let y = 0; y < h; y++) { take(0, y); take(1, y); take(w - 1, y); take(w - 2, y); }
    const bg = [median(rs), median(gs), median(bs)];
    // Ngưỡng thích ứng theo độ nhiễu của viền
    let spread = 0;
    for (let i = 0; i < rs.length; i++) spread += Math.hypot(rs[i] - bg[0], gs[i] - bg[1], bs[i] - bg[2]);
    const thr = Math.max(28, Math.min(80, (spread / rs.length) * 2.5 + 18));
    let count = 0;
    for (let i = 0; i < w * h; i++) {
      const d = Math.hypot(img.data[i * 4] - bg[0], img.data[i * 4 + 1] - bg[1], img.data[i * 4 + 2] - bg[2]);
      if (d > thr) { mask[i] = 1; count++; }
    }
    // Quá ít điểm: coi cả vùng là sinh vật
    if (count < w * h * 0.03) mask.fill(1);
    return mask;
  }

  // ---------- Trích đặc trưng ----------
  // img: ImageData. Trả về { hist, mask, gray, aspect }
  function extract(img) {
    const { width: w, height: h } = img;
    const m = foregroundMask(img);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const scale = SIZE / Math.max(bw, bh);
    const ox = (SIZE - bw * scale) / 2, oy = (SIZE - bh * scale) / 2;

    const mask = new Float32Array(SIZE * SIZE);
    const gray = new Float32Array(SIZE * SIZE);
    const hist = new Float32Array(H_BINS * S_BINS * V_BINS);
    let histTotal = 0;

    // Lấy mẫu 3x3 điểm trong mỗi ô lưới
    for (let gy = 0; gy < SIZE; gy++) for (let gx = 0; gx < SIZE; gx++) {
      let fg = 0, r = 0, g = 0, b = 0, n = 0;
      for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
        const X = Math.floor(x0 + (gx + (sx + 0.5) / 3 - ox) / scale);
        const Y = Math.floor(y0 + (gy + (sy + 0.5) / 3 - oy) / scale);
        if (X < x0 || X > x1 || Y < y0 || Y > y1) continue;
        n++;
        if (!m[Y * w + X]) continue;
        fg++;
        const p = px(img, X, Y);
        r += p[0]; g += p[1]; b += p[2];
      }
      const k = gy * SIZE + gx;
      if (n && fg / 9 >= 0.5) {
        mask[k] = 1;
        r /= fg; g /= fg; b /= fg;
        gray[k] = 0.299 * r + 0.587 * g + 0.114 * b;
        const [hh, ss, vv] = rgbToHsv(r, g, b);
        // Màu gần xám: dồn vào nhóm "không màu" theo độ sáng để tránh nhiễu hue
        const hb = ss < 0.15 ? 0 : Math.min(H_BINS - 1, Math.floor(hh / (360 / H_BINS)));
        const sb = Math.min(S_BINS - 1, Math.floor(ss * S_BINS));
        const vb = Math.min(V_BINS - 1, Math.floor(vv * V_BINS));
        hist[(hb * S_BINS + sb) * V_BINS + vb] += 1;
        histTotal++;
      }
    }
    if (histTotal) for (let i = 0; i < hist.length; i++) hist[i] /= histTotal;
    // Chuẩn hóa độ sáng trong vùng sinh vật (bù chênh lệch ánh sáng trong game)
    let mean = 0, cnt = 0;
    for (let i = 0; i < gray.length; i++) if (mask[i]) { mean += gray[i]; cnt++; }
    mean /= cnt || 1;
    let varSum = 0;
    for (let i = 0; i < gray.length; i++) if (mask[i]) varSum += (gray[i] - mean) ** 2;
    const sd = Math.sqrt(varSum / (cnt || 1)) || 1;
    for (let i = 0; i < gray.length; i++) gray[i] = mask[i] ? (gray[i] - mean) / sd : 0;

    return { hist, mask, gray, aspect: Math.min(bw, bh) / Math.max(bw, bh) };
  }

  function flipH(arr) {
    const out = new Float32Array(arr.length);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) out[y * SIZE + x] = arr[y * SIZE + (SIZE - 1 - x)];
    return out;
  }

  function shapeScore(a, bMask, bGray) {
    let inter = 0, uni = 0, dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.mask.length; i++) {
      const ma = a.mask[i], mb = bMask[i];
      if (ma || mb) uni++;
      if (ma && mb) {
        inter++;
        dot += a.gray[i] * bGray[i];
        na += a.gray[i] ** 2;
        nb += bGray[i] ** 2;
      }
    }
    const iou = uni ? inter / uni : 0;
    const ncc = na && nb ? dot / Math.sqrt(na * nb) : 0;
    return { iou, ncc: (ncc + 1) / 2 };
  }

  // Điểm giống nhau 0..1 giữa hai bộ đặc trưng (thử cả ảnh lật ngang)
  function similarity(a, b) {
    let histSim = 0;
    for (let i = 0; i < a.hist.length; i++) histSim += Math.min(a.hist[i], b.hist[i]);
    if (!b._flip) b._flip = { mask: flipH(b.mask), gray: flipH(b.gray) };
    const s1 = shapeScore(a, b.mask, b.gray);
    const s2 = shapeScore(a, b._flip.mask, b._flip.gray);
    const shape = Math.max(0.6 * s1.iou + 0.4 * s1.ncc, 0.6 * s2.iou + 0.4 * s2.ncc);
    const aspect = Math.min(a.aspect, b.aspect) / Math.max(a.aspect, b.aspect);
    return 0.5 * histSim + 0.4 * shape + 0.1 * aspect;
  }

  // refs: [{ key, feats }]. Trả về top N theo key (mỗi key lấy mẫu giống nhất)
  function rank(query, refs, topN = 3) {
    const best = new Map();
    for (const r of refs) {
      const s = similarity(query, r.feats);
      if (!best.has(r.key) || best.get(r.key) < s) best.set(r.key, s);
    }
    return [...best.entries()].map(([key, score]) => ({ key, score })).sort((x, y) => y.score - x.score).slice(0, topN);
  }

  // Dấu vân tay nhỏ để phát hiện màn hình thay đổi (16x16 xám)
  function tinySignature(img) {
    const N = 16, out = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = px(img, Math.floor(((x + 0.5) * img.width) / N), Math.floor(((y + 0.5) * img.height) / N));
      out[y * N + x] = 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
    }
    return out;
  }
  function signatureDiff(a, b) {
    if (!a || !b) return 255;
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
    return s / a.length;
  }

  // Đổi đặc trưng sang dạng lưu được (JSON) và ngược lại
  const pack = (f) => ({ hist: Array.from(f.hist, (v) => +v.toFixed(4)), mask: Array.from(f.mask).join(''), gray: Array.from(f.gray, (v) => +v.toFixed(2)), aspect: +f.aspect.toFixed(3) });
  const unpack = (p) => ({ hist: Float32Array.from(p.hist), mask: Float32Array.from(p.mask, Number), gray: Float32Array.from(p.gray), aspect: p.aspect });

  window.Vision = { extract, similarity, rank, tinySignature, signatureDiff, pack, unpack, SIZE };
})();
