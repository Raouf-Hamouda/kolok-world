// KOLOK WORLD small props: stumps, mushrooms, stones and fallen logs as drawn cut-outs.
(function () {
  const INK = '#17100b', K = 3;
  let seed = 3;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const pick = (l) => l[Math.floor(rnd(0, l.length))];
  function sheet(s0, w, h, draw) {
    seed = s0 * 131 + 7;
    const c = document.createElement('canvas'); c.width = w * K; c.height = h * K;
    const x = c.getContext('2d'); x.scale(K, K); x.lineJoin = 'round'; x.lineCap = 'round';
    draw(x, w, h); return c;
  }
  const ink = (x, fill, lw = 2.4) => { x.fillStyle = fill; x.fill(); x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); };
  const line = (x, col, lw, fn) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); fn(); x.stroke(); };
  const oval = (x, cx, cy, rx, ry, fill, lw, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, 7); if (lw) ink(x, fill, lw); else { x.fillStyle = fill; x.fill(); } };
  function grass(x, cx, by, half, n = 14) {
    for (let i = 0; i < n; i++) { const bx = cx + rnd(-half, half), len = rnd(6, 17), lean = rnd(-7, 7); x.beginPath(); x.moveTo(bx - 2.2, by); x.quadraticCurveTo(bx, by - len * 0.6, bx + lean, by - len); x.quadraticCurveTo(bx + 2, by - len * 0.5, bx + 2.2, by); x.closePath(); ink(x, pick(['#2f6b45', '#4a9150', '#73b957']), 1.4); }
  }
  // moss: a scalloped cushion with dots
  function moss(x, cx, cy, rx, ry) {
    x.beginPath(); const n = 11;
    for (let i = 0; i <= n; i++) { const u = i / n, px = cx - rx + u * rx * 2, top = cy - Math.sin(u * Math.PI) * ry; if (!i) x.moveTo(px, cy); else x.quadraticCurveTo(px - rx / n, top - 4, px, top); }
    for (let i = n; i >= 0; i--) { const u = i / n, px = cx - rx + u * rx * 2; x.lineTo(px, cy + (i % 2 ? rnd(2, 7) : 0)); }
    x.closePath(); ink(x, '#4a9150', 1.8);
    for (let i = 0; i < 26; i++) { const u = rnd(0.1, 0.9); oval(x, cx - rx + u * rx * 2, cy - rnd(0, Math.sin(u * Math.PI) * ry), 1.3, 1.1, pick(['#a9d873', '#2f6b45', '#73b957'])); }
  }

  const stump = (s) => sheet(s, 100, 88, (x, w, h) => {
    const cx = w / 2, by = h - 8, top = rnd(28, 40), rx = rnd(25, 30);
    // trunk with root flares
    x.beginPath(); x.moveTo(cx - rx, top);
    x.bezierCurveTo(cx - rx + 2, by - 22, cx - rx - 2, by - 12, cx - rx - 15, by);
    x.quadraticCurveTo(cx - rx + 2, by - 1, cx - rx + 8, by - 7); x.quadraticCurveTo(cx - 10, by + 3, cx - 3, by - 5); x.quadraticCurveTo(cx + 6, by + 4, cx + rx - 8, by - 6); x.quadraticCurveTo(cx + rx, by + 1, cx + rx + 15, by - 1);
    x.bezierCurveTo(cx + rx + 1, by - 13, cx + rx - 2, by - 22, cx + rx, top); x.closePath(); ink(x, '#8a5a35', 2.8);
    x.save(); x.clip();
    x.fillStyle = '#5e3b22'; x.fillRect(cx + rx * 0.25, 0, w, h); x.fillStyle = '#a8743f'; x.fillRect(cx - rx * 0.75, 0, rx * 0.35, h);
    for (let i = 0; i < 17; i++) { const bx = cx + rnd(-rx, rx), y0 = rnd(top, by - 16); line(x, '#3d2413', rnd(1, 2.2), () => { x.moveTo(bx, y0); x.bezierCurveTo(bx + rnd(-3, 3), y0 + 8, bx + rnd(-3, 3), y0 + 14, bx + rnd(-5, 5), y0 + rnd(16, 28)); }); }
    x.restore();
    // cut face: bark rim, growth rings, rays and a split
    oval(x, cx, top, rx, rx * 0.4, '#7a4f30', 2.8); oval(x, cx, top, rx - 3.5, rx * 0.4 - 2.4, '#e2c08a', 1.4);
    for (let r = rx - 8; r > 3; r -= rnd(3.4, 5)) line(x, '#a77b45', 1.1, () => x.ellipse(cx + rnd(-1, 1), top + rnd(-0.5, 0.5), r, r * 0.4 * (1 - 3 / rx), 0, 0, 7));
    for (let i = 0; i < 7; i++) { const a = rnd(0, 6.28); line(x, 'rgba(130,90,48,0.8)', 0.8, () => { x.moveTo(cx, top); x.lineTo(cx + Math.cos(a) * (rx - 6), top + Math.sin(a) * (rx * 0.4 - 4)); }); }
    line(x, INK, 1.6, () => { x.moveTo(cx + 2, top); x.lineTo(cx + rx * 0.35, top + 3); x.lineTo(cx + rx * 0.55, top + 2); x.lineTo(cx + rx - 2, top + 5); });
    // a knot, moss, a sprout
    oval(x, cx - rx * 0.35, by - 22, 4.5, 7, '#5e3b22', 1.8); oval(x, cx - rx * 0.35, by - 22, 1.6, 3.2, INK);
    moss(x, cx + rx * 0.45, top + 12, rx * 0.5, 9);
    line(x, INK, 3.4, () => { x.moveTo(cx - rx + 3, top + 14); x.quadraticCurveTo(cx - rx - 10, top + 8, cx - rx - 9, top - 4); }); line(x, '#73b957', 1.6, () => { x.moveTo(cx - rx + 3, top + 14); x.quadraticCurveTo(cx - rx - 10, top + 8, cx - rx - 9, top - 4); });
    for (const [dx, a] of [[-5, -0.6], [4, 0.5]]) oval(x, cx - rx - 9 + dx, top - 5, 6, 3.4, '#a9d873', 1.6, a);
    grass(x, cx, h - 4, 40);
  });

  const mushrooms = (s, cap, shade, spot) => sheet(s, 92, 80, (x, w, h) => {
    const by = h - 6;
    const one = (cx, tall, r) => {
      const top = by - tall, lean = rnd(-4, 4);
      // stem with a swollen foot and a skirt
      x.beginPath(); x.moveTo(cx - r * 0.26, by - 3); x.bezierCurveTo(cx - r * 0.42, by - tall * 0.35, cx + lean - r * 0.18, by - tall * 0.6, cx + lean - r * 0.2, top); x.lineTo(cx + lean + r * 0.2, top); x.bezierCurveTo(cx + lean + r * 0.18, by - tall * 0.6, cx + r * 0.42, by - tall * 0.35, cx + r * 0.26, by - 3); x.quadraticCurveTo(cx, by + 3, cx - r * 0.26, by - 3); ink(x, '#fff0d4', 2.2);
      line(x, '#d9c096', 2.4, () => { x.moveTo(cx + r * 0.16, by - 6); x.quadraticCurveTo(cx + r * 0.18, by - tall * 0.5, cx + lean + r * 0.08, top + 3); });
      x.beginPath(); x.moveTo(cx + lean - r * 0.22, top + tall * 0.2); for (let i = 1; i <= 5; i++) x.quadraticCurveTo(cx + lean - r * 0.38 + (i - 0.5) * r * 0.15, top + tall * 0.2 + 9, cx + lean - r * 0.38 + i * r * 0.15, top + tall * 0.2 + 5); x.lineTo(cx + lean + r * 0.22, top + tall * 0.2); x.closePath(); ink(x, '#f2dcb4', 1.6);
      // gills under the cap
      oval(x, cx + lean, top + 2, r, r * 0.24, '#f2dcb4', 2); for (let i = -8; i <= 8; i++) line(x, '#b8976a', 0.8, () => { x.moveTo(cx + lean + i * r * 0.025, top); x.lineTo(cx + lean + i * r * 0.115, top + 2 + Math.cos(i / 9 * 1.5) * r * 0.2); });
      // cap
      const dome = () => { x.beginPath(); x.moveTo(cx + lean - r - 2, top + 2); x.bezierCurveTo(cx + lean - r, top - r * 1.15, cx + lean + r, top - r * 1.15, cx + lean + r + 2, top + 2); x.quadraticCurveTo(cx + lean, top - r * 0.2, cx + lean - r - 2, top + 2); x.closePath(); };
      dome(); ink(x, cap, 2.6); x.save(); dome(); x.clip();
      oval(x, cx + lean + r * 0.5, top - r * 0.05, r * 0.85, r * 0.7, shade); oval(x, cx + lean - r * 0.42, top - r * 0.55, r * 0.3, r * 0.14, 'rgba(255,255,255,0.45)', 0, -0.5);
      for (let i = 0; i < 9; i++) { const px = cx + lean + rnd(-r, r) * 0.85, py = top - rnd(r * 0.1, r * 0.8); oval(x, px, py, rnd(1.6, 4), rnd(1.3, 2.8), spot, 1.1, rnd(-0.6, 0.6)); }
      x.restore(); dome(); x.stroke();
    };
    one(w * 0.34, rnd(34, 44), rnd(19, 23)); one(w * 0.7, rnd(20, 28), rnd(13, 17)); one(w * 0.56, rnd(9, 13), rnd(7, 9));
    grass(x, w / 2, h - 3, 36);
  });

  const stones = (s) => sheet(s, 104, 70, (x, w, h) => {
    const by = h - 6;
    const one = (cx, rx, ry) => {
      const n = 7, pts = Array.from({ length: n }, (_, i) => { const a = Math.PI + i / (n - 1) * Math.PI; return [cx + Math.cos(a) * rx * rnd(0.85, 1.12), by + Math.sin(a) * ry * rnd(0.8, 1.15)]; });
      const body = () => { x.beginPath(); x.moveTo(cx - rx * 0.9, by); for (const [px, py] of pts) x.lineTo(px, py); x.lineTo(cx + rx * 0.9, by); x.quadraticCurveTo(cx, by + 5, cx - rx * 0.9, by); x.closePath(); };
      body(); ink(x, '#a9a596', 2.8); x.save(); body(); x.clip();
      x.fillStyle = '#c9c5b4'; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 5; i++) x.lineTo(pts[i][0], pts[i][1] + 3); x.lineTo(cx, by - ry * 0.45); x.closePath(); x.fill();
      x.fillStyle = '#7f7b72'; x.beginPath(); x.moveTo(pts[4][0], pts[4][1]); x.lineTo(pts[5][0] + 4, pts[5][1]); x.lineTo(cx + rx, by + 4); x.lineTo(cx + rx * 0.2, by + 4); x.lineTo(cx, by - ry * 0.45); x.closePath(); x.fill();
      for (let i = 0; i < 34; i++) oval(x, cx + rnd(-rx, rx), by - rnd(0, ry), rnd(0.6, 1.6), rnd(0.6, 1.3), pick(['rgba(70,66,58,0.6)', 'rgba(240,236,220,0.6)']));
      x.restore(); body(); x.stroke();
      line(x, INK, 1.4, () => { x.moveTo(pts[2][0] + 2, pts[2][1] + 2); x.lineTo(cx - rx * 0.1, by - ry * 0.55); x.lineTo(cx + rx * 0.08, by - ry * 0.42); x.lineTo(cx, by - ry * 0.15); });
      line(x, 'rgba(255,250,235,0.7)', 1.2, () => { x.moveTo(pts[1][0] + 3, pts[1][1] + 4); x.lineTo(pts[2][0], pts[2][1] + 3); });
    };
    one(w * 0.4, rnd(25, 31), rnd(30, 44)); one(w * 0.74, rnd(14, 19), rnd(16, 25)); one(w * 0.2, rnd(8, 11), rnd(9, 13));
    if (s % 2) moss(x, w * 0.4, by - 26, 17, 8);
    grass(x, w / 2, h - 3, 44);
  });

  const log = (s) => sheet(s, 150, 70, (x, w, h) => {
    const y0 = 20, y1 = h - 12, x0 = 22, x1 = w - 24, mid = (y0 + y1) / 2, ry = (y1 - y0) / 2;
    const trunk = () => { x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(w * 0.4, y0 - 4, w * 0.6, y0 + 4, x1, y0 + 2); x.bezierCurveTo(x1 + 15, y0 + 4, x1 + 15, y1 - 2, x1, y1); x.bezierCurveTo(w * 0.6, y1 + 4, w * 0.4, y1 - 3, x0, y1); x.closePath(); };
    trunk(); ink(x, '#8a5a35', 2.8); x.save(); trunk(); x.clip();
    x.fillStyle = '#a8743f'; x.fillRect(0, y0 + 4, w, 8); x.fillStyle = '#5e3b22'; x.fillRect(0, mid + 8, w, h);
    for (let i = 0; i < 24; i++) { const bx = rnd(x0, x1), by = rnd(y0 + 3, y1 - 3); line(x, '#3d2413', rnd(1, 2), () => { x.moveTo(bx, by); x.quadraticCurveTo(bx + 8, by + rnd(-3, 3), bx + rnd(14, 30), by + rnd(-2, 2)); }); }
    x.restore(); trunk(); x.stroke();
    oval(x, x0, mid, 11, ry, '#7a4f30', 2.8); oval(x, x0, mid, 8, ry - 3.4, '#e2c08a', 1.4);
    for (let r = ry - 7; r > 2; r -= 4) line(x, '#a77b45', 1.1, () => x.ellipse(x0, mid, r * 0.48, r, 0, 0, 7));
    line(x, INK, 1.4, () => { x.moveTo(x0, mid); x.lineTo(x0 + 3, mid + 7); x.lineTo(x0 + 2, mid + 13); });
    // a broken branch, moss on top, small shelf fungi
    x.beginPath(); x.moveTo(w * 0.62, y0 + 3); x.lineTo(w * 0.66, y0 - 13); x.lineTo(w * 0.7, y0 - 9); x.lineTo(w * 0.73, y0 - 14); x.lineTo(w * 0.73, y0 + 3); ink(x, '#8a5a35', 2.4);
    moss(x, w * 0.38, y0 + 4, 24, 9);
    for (let i = 0; i < 3; i++) { const fx = w * 0.5 + i * 13, fy = mid + 2 + i % 2 * 6; x.beginPath(); x.moveTo(fx - 8, fy); x.quadraticCurveTo(fx, fy - 11, fx + 8, fy); x.quadraticCurveTo(fx, fy + 3, fx - 8, fy); ink(x, '#e8a23a', 1.8); line(x, '#fff0d4', 1.2, () => { x.moveTo(fx - 5, fy - 1); x.quadraticCurveTo(fx, fy + 1, fx + 5, fy - 1); }); }
    grass(x, w / 2, h - 3, 68, 22);
  });

  window.PROPS = { K, BIG: 1.5, stump, mushrooms, stones, log };
})();
