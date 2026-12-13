// Quét một vùng nhỏ trên màn hình để phát hiện bảng "bắt được" và gửi ảnh đi nhận dạng
(() => {
  'use strict';
  const MAX_SIDE = 128;     // ảnh vùng quét được thu nhỏ về cạnh dài tối đa 128px
  const INTERVAL = 500;     // 2 lần mỗi giây
  const STABLE_DIFF = 4;    // hai khung hình liên tiếp gần như giống nhau => màn hình đứng yên
  const NEW_SCENE_DIFF = 12; // khác đủ nhiều so với lần nhận dạng trước => cảnh mới
  const COOLDOWN = 3000;

  function Scanner({ getRegion, onDetect, onError }) {
    let stream = null, video = null, timer = null;
    let prevSig = null, stable = 0, lastSig = null, cooldownUntil = 0;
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

    function tick() {
      const img = grab();
      if (!img) return;
      const sig = Vision.tinySignature(img);
      stable = Vision.signatureDiff(sig, prevSig) < STABLE_DIFF ? stable + 1 : 0;
      prevSig = sig;
      // Chỉ nhận dạng khi cảnh đứng yên khoảng 1 giây (bảng thông báo đã hiện hẳn) và là cảnh mới
      if (stable === 2 && Date.now() > cooldownUntil && Vision.signatureDiff(sig, lastSig) > NEW_SCENE_DIFF) {
        lastSig = sig;
        cooldownUntil = Date.now() + COOLDOWN;
        onDetect(img, canvas.toDataURL('image/png'), { manual: false });
      }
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
            lastSig = Vision.tinySignature(img);
            onDetect(img, canvas.toDataURL('image/png'), { manual: true });
          }
          if (!wasRunning) { stream?.getTracks().forEach((t) => t.stop()); stream = null; }
        } catch (e) {
          onError?.(e);
        }
      },
    };
  }

  window.Scanner = Scanner;
})();
