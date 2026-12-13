// Quét một vùng nhỏ trên màn hình để phát hiện thông báo "nhận được" và gửi đi nhận dạng
(() => {
  'use strict';
  const MAX_SIDE = 1000;     // giữ gần độ phân giải gốc để OCR đọc rõ chữ
  const INTERVAL = 500;      // 2 lần mỗi giây
  const STABLE_DIFF = 4;     // hai khung hình liên tiếp gần như giống nhau => thông báo đã hiện hẳn
  const NEW_SCENE_DIFF = 12; // khác đủ nhiều so với lần nhận dạng trước => thông báo mới
  const COOLDOWN = 2500;
  const TEXT_STABLE = 0.08;  // phần chữ gần như không đổi giữa hai khung hình
  const TEXT_NEW = 0.15;     // phần chữ khác đủ nhiều so với lần đọc trước => thông báo mới

  // ---------- Xử lý ảnh cho OCR ----------
  // Tỉ lệ điểm ảnh trắng, ít màu (chữ thông báo trong game là chữ trắng trên nền tối)
  function whiteRatio(img) {
    const d = img.data;
    let n = 0, total = 0;
    for (let i = 0; i < d.length; i += 16) { // lấy mẫu 1/4 số điểm cho nhanh
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (0.299 * r + 0.587 * g + 0.114 * b >= 185 && (mx - mn) / (mx || 1) < 0.25) n++;
      total++;
    }
    return n / total;
  }

  // Dấu vân tay của chữ trắng: lưới 48x24 ô, mỗi ô là tỉ lệ điểm chữ trắng.
  // Nhạy với việc chữ xuất hiện/đổi tên, kể cả khi nền phía sau gần như không đổi.
  const isWhiteText = (r, g, b) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return 0.299 * r + 0.587 * g + 0.114 * b >= 185 && (mx - mn) / (mx || 1) < 0.25;
  };
  function textSignature(img) {
    const GX = 48, GY = 24, out = new Float32Array(GX * GY), cnt = new Uint16Array(GX * GY);
    const { width: w, height: h, data: d } = img;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      const k = Math.min(GY - 1, Math.floor((y * GY) / h)) * GX + Math.min(GX - 1, Math.floor((x * GX) / w));
      cnt[k]++;
      if (isWhiteText(d[i], d[i + 1], d[i + 2])) out[k]++;
    }
    for (let k = 0; k < out.length; k++) out[k] = cnt[k] ? out[k] / cnt[k] : 0;
    return out;
  }
  // Tỉ lệ phần chữ thay đổi giữa hai dấu vân tay (0 = giống hệt, 1 = khác hoàn toàn).
  // Chia cho lượng chữ hiện có để đổi tên ngắn/dài đều nhận ra như nhau.
  function textDiff(a, b) {
    if (!a || !b) return 1;
    let s = 0, sa = 0, sb = 0;
    for (let i = 0; i < a.length; i++) { s += Math.abs(a[i] - b[i]); sa += a[i]; sb += b[i]; }
    return s / Math.max(sa, sb, 1);
  }

  // Trả về 2 ảnh PNG: (1) phóng to giữ nguyên màu, (2) đã tách chữ trắng thành chữ đen trên nền trắng.
  // OCR thử ảnh (1) trước; nếu khớp kém thì thử ảnh (2).
  function ocrImages(srcCanvas) {
    const scale = srcCanvas.height < 60 ? 3 : 2;
    const c = document.createElement('canvas');
    c.width = srcCanvas.width * scale;
    c.height = srcCanvas.height * scale;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(srcCanvas, 0, 0, c.width, c.height);
    const plain = c.toDataURL('image/png');
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      const isText = 0.299 * r + 0.587 * gg + 0.114 * b >= 185 && (mx - mn) / (mx || 1) < 0.25;
      d[i] = d[i + 1] = d[i + 2] = isText ? 0 : 255;
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return [plain, c.toDataURL('image/png')];
  }

  function Scanner({ getRegion, onDetect, onError, accept }) {
    let stream = null, video = null, timer = null, busy = false;
    let prevSig = null, stable = 0, lastSig = null, cooldownUntil = 0, checked = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    async function ensureStream() {
      if (stream && stream.active) return;
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      video = document.createElement('video');
      video.muted = true;
      video.srcObject = stream;
      await video.play();
    }

    function grab() {
      const r = getRegion();
      if (!r || !video || !video.videoWidth) return null;
      const vw = video.videoWidth, vh = video.videoHeight;
      const sx = Math.round(r.x * vw), sy = Math.round(r.y * vh);
      const sw = Math.max(8, Math.round(r.w * vw)), sh = Math.max(8, Math.round(r.h * vh));
      const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
      canvas.width = Math.round(sw * scale);
      canvas.height = Math.round(sh * scale);
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    }

    // Thống kê để hiển thị trạng thái quét / gỡ lỗi
    const stats = { ticks: 0, checks: 0, detects: 0, last: '' };
    window.__scanStats = stats;

    async function tick() {
      stats.ticks++;
      if (busy) { stats.last = 'đang đọc'; return; }
      const img = grab();
      if (!img) { stats.last = 'chưa có hình'; return; }
      // Hai loại thay đổi: toàn cảnh (tiny) và riêng phần chữ trắng (text)
      const sig = { tiny: Vision.tinySignature(img), text: textSignature(img) };
      const dTiny = prevSig ? Vision.signatureDiff(sig.tiny, prevSig.tiny) : 255;
      const dText = prevSig ? textDiff(sig.text, prevSig.text) : 1;
      stats.diff = +dTiny.toFixed(1);
      stats.textDiff = +dText.toFixed(2);
      if (dTiny < STABLE_DIFF && dText < TEXT_STABLE) stable++;
      else { stable = 0; checked = false; }
      prevSig = sig;
      // Mỗi lần vùng quét đứng yên khoảng 1 giây thì xét đúng một lần
      if (stable < 2 || checked || Date.now() < cooldownUntil) return;
      checked = true;
      stats.checks++;
      if (accept && !accept(img)) {
        stats.last = 'không thấy thông báo';
        lastSig = null; // không có thông báo: lần sau hiện lại cùng một thông báo vẫn tính là mới
        return;
      }
      // Vẫn là thông báo vừa đọc (chữ không đổi)
      if (lastSig && textDiff(sig.text, lastSig.text) < TEXT_NEW) { stats.last = 'thông báo cũ'; return; }
      lastSig = sig;
      cooldownUntil = Date.now() + COOLDOWN;
      stats.detects++;
      stats.last = 'đang nhận dạng';
      busy = true;
      try { await onDetect(img, canvas, { manual: false }); } finally { busy = false; stats.last = "đã đọc xong"; }
    }

    return {
      get running() { return !!timer; },
      async start() {
        try {
          await ensureStream();
          if (!timer) timer = setInterval(tick, INTERVAL);
          return true;
        } catch (e) {
          onError?.(e);
          return false;
        }
      },
      stop() {
        clearInterval(timer);
        timer = null;
        stream?.getTracks().forEach((t) => t.stop());
        stream = null;
        prevSig = lastSig = null;
      },
      // Quét ngay một lần (phím tắt Ctrl+Shift+C), không cần chờ cảnh đứng yên
      async scanOnce() {
        try {
          const wasRunning = !!timer;
          await ensureStream();
          await new Promise((r) => setTimeout(r, 150));
          const img = grab();
          if (img) {
            lastSig = { tiny: Vision.tinySignature(img), text: textSignature(img) };
            busy = true;
            try { await onDetect(img, canvas, { manual: true }); } finally { busy = false; }
          }
          if (!wasRunning) { stream?.getTracks().forEach((t) => t.stop()); stream = null; }
        } catch (e) {
          onError?.(e);
        }
      },
    };
  }

  window.Scanner = Scanner;
  window.ScanUtil = { whiteRatio, ocrImages, textSignature, textDiff };
})();
