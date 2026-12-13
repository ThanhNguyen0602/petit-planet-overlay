// Chọn vùng quét bằng cách kéo chuột trên cửa sổ phủ toàn màn hình
(() => {
  const box = document.getElementById('box');
  let start = null;
  const rectOf = (e) => ({
    x: Math.min(start.x, e.clientX),
    y: Math.min(start.y, e.clientY),
    w: Math.abs(e.clientX - start.x),
    h: Math.abs(e.clientY - start.y),
  });
  window.addEventListener('mousedown', (e) => { start = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('mousemove', (e) => {
    if (!start) return;
    const r = rectOf(e);
    Object.assign(box.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  });
  window.addEventListener('mouseup', (e) => {
    if (!start) return;
    const r = rectOf(e);
    start = null;
    if (r.w < 12 || r.h < 12) { box.style.display = 'none'; return; } // quá nhỏ, cho chọn lại
    window.api.regionDone(r);
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.api.regionDone(null); });
})();
