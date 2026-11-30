// KOLOK WORLD plants: hand-drawn cut-outs, one function per species.
// Every sheet is painted at 3x (texture.userData.k sets its size in the world) so veins and creases stay sharp up close.
// Layers go from back (dark) to front (light); every shape has its own ink line.
(function () {
  const INK = '#17100b', K = 3;   // K canvas px per drawing px
  const G = { deep: '#1f4d35', dark: '#2f6b45', mid: '#4a9150', light: '#73b957', pale: '#a9d873', tip: '#d6ec93' };
  let seed = 1;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const pick = (l) => l[Math.floor(rnd(0, l.length))];

  function sheet(s0, w, h, draw) {
    seed = s0 * 97 + 13;
    const c = document.createElement('canvas'); c.width = w * K; c.height = h * K;
    const x = c.getContext('2d'); x.scale(K, K); x.lineJoin = 'round'; x.lineCap = 'round';
    draw(x, w, h); return c;
  }
  const ink = (x, fill, lw) => { x.fillStyle = fill; x.fill(); x.strokeStyle = INK; x.lineWidth = lw; x.stroke(); };
  const line = (x, col, lw, fn) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); fn(); x.stroke(); };

  // a leaf from its foot (px, py), pointing at angle a: two tones split by the midrib, side veins, a light edge
  function leaf(x, px, py, a, len, wid, base, light, lw = 2.2, veins = 3) {
    x.save(); x.translate(px, py); x.rotate(a);
    const shape = () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.2, -wid, len * 0.75, -wid * 0.9, len, 0); x.bezierCurveTo(len * 0.75, wid * 0.9, len * 0.2, wid, 0, 0); x.closePath(); };
    shape(); ink(x, base, lw);
    x.save(); shape(); x.clip(); x.fillStyle = light; x.fillRect(0, -wid, len, wid); x.restore();
    shape(); x.stroke();
    line(x, 'rgba(23,50,30,0.75)', 1, () => { x.moveTo(1, 0); x.quadraticCurveTo(len * 0.5, -wid * 0.12, len * 0.86, 0);
      for (let i = 1; i <= veins; i++) { const u = len * (0.18 + 0.6 * i / (veins + 1)); for (const d of [-1, 1]) { x.moveTo(u, 0); x.quadraticCurveTo(u + len * 0.07, d * wid * 0.25, u + len * 0.13, d * wid * 0.46); } } });
    x.restore();
  }
  // a curved grass blade with a shaded half and a pale tip
  function blade(x, bx, by, len, lean, wid, base, light, lw = 2.2) {
    const tx = bx + lean, ty = by - len;
    const shape = () => { x.beginPath(); x.moveTo(bx - wid, by); x.quadraticCurveTo(bx - wid * 0.7 + lean * 0.15, by - len * 0.65, tx, ty); x.quadraticCurveTo(bx + wid * 0.6 + lean * 0.45, by - len * 0.55, bx + wid, by); x.closePath(); };
    shape(); ink(x, base, lw);
    x.save(); shape(); x.clip(); x.fillStyle = light; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + lean * 0.2, by - len * 0.62, tx, ty); x.lineTo(bx - wid * 3 + Math.min(0, lean), ty); x.lineTo(bx - wid * 3, by); x.fill(); x.restore();
    shape(); x.stroke();
    line(x, 'rgba(23,50,30,0.6)', 0.9, () => { x.moveTo(bx, by - 2); x.quadraticCurveTo(bx + lean * 0.2, by - len * 0.6, bx + lean * 0.86, by - len * 0.86); });
  }
  // the foot of a clump: short blades and two pebbles, so a plant grows out of the ground instead of floating
  function foot(x, cx, by, half) {
    for (let i = 0; i < 12; i++) blade(x, cx + rnd(-half, half), by, rnd(8, 20), rnd(-9, 9), rnd(2, 3.4), G.dark, G.mid, 1.6);
    for (let i = 0; i < 2; i++) { x.beginPath(); x.ellipse(cx + rnd(-half, half), by - 2, rnd(3, 6), rnd(2, 3.5), 0, 0, 7); ink(x, '#b8b2a4', 1.4); }
  }
  function blossom(x, cx, cy, r, col, shade, n = 5) {
    const turn = rnd(0, 6.28);
    for (let k = 0; k < n; k++) { const a = turn + k * 6.283 / n;
      x.save(); x.translate(cx, cy); x.rotate(a);
      x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.3, -r * 0.75, r * 1.15, -r * 0.65, r, -r * 0.08); x.quadraticCurveTo(r * 0.86, 0, r, r * 0.08); x.bezierCurveTo(r * 1.15, r * 0.65, r * 0.3, r * 0.75, 0, 0); ink(x, col, 1.8);
      line(x, shade, 1.2, () => { x.moveTo(r * 0.25, 0); x.lineTo(r * 0.68, 0); x.moveTo(r * 0.3, -r * 0.1); x.lineTo(r * 0.6, -r * 0.22); x.moveTo(r * 0.3, r * 0.1); x.lineTo(r * 0.6, r * 0.22); });
      x.restore(); }
    x.beginPath(); x.arc(cx, cy, r * 0.34, 0, 7); ink(x, '#ffc93c', 1.6);
    x.fillStyle = '#8a4f12'; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(cx + rnd(-r, r) * 0.2, cy + rnd(-r, r) * 0.2, 0.9, 0, 7); x.fill(); }
  }
  function bud(x, cx, cy, r, col) {
    x.beginPath(); x.ellipse(cx, cy, r * 0.75, r, 0, 0, 7); ink(x, col, 1.6);
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy + r * 1.2); x.quadraticCurveTo(cx + d * r * 1.1, cy + r * 0.6, cx + d * r * 0.55, cy - r * 0.1); x.quadraticCurveTo(cx + d * r * 0.2, cy + r * 0.6, cx, cy + r * 1.2); ink(x, G.mid, 1.4); }
  }
  const stem = (x, bx, by, tx, ty, bend, w = 3) => { for (const [col, lw] of [[INK, w + 3], [G.mid, w]]) line(x, col, lw, () => { x.moveTo(bx, by); x.quadraticCurveTo((bx + tx) / 2 + bend, (by + ty) / 2, tx, ty); }); };

  // clover mound: many small leaflets in three depths, with buds on thin stalks
  const clover = (s) => sheet(s, 130, 92, (x, w, h) => {
    const by = h - 5;
    [[G.deep, G.dark, 22, 56], [G.dark, G.mid, 18, 45], [G.mid, G.light, 13, 34]].forEach(([base, light, n, high]) => {
      for (let i = 0; i < n; i++) {
        const u = rnd(-1, 1), cx = w / 2 + u * 46, cy = by - rnd(8, high) * (1 - u * u * 0.55), r = rnd(7.5, 11), turn = rnd(0, 6.28);
        stem(x, w / 2 + u * 20, by, cx, cy, u * 5, 1.4);
        for (let k = 0; k < 3; k++) { const a = turn + k * 2.094;
          x.save(); x.translate(cx, cy); x.scale(1, 0.78); x.rotate(a);
          x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.2, -r * 0.9, r * 1.3, -r * 0.75, r, -r * 0.05); x.quadraticCurveTo(r * 0.82, 0, r, r * 0.05); x.bezierCurveTo(r * 1.3, r * 0.75, r * 0.2, r * 0.9, 0, 0); ink(x, k ? base : light, 1.8);
          line(x, G.pale, 0.9, () => { x.moveTo(r * 0.42, -r * 0.3); x.quadraticCurveTo(r * 0.68, 0, r * 0.42, r * 0.3); });
          line(x, 'rgba(23,50,30,0.7)', 0.8, () => { x.moveTo(1, 0); x.lineTo(r * 0.76, 0); });
          x.restore(); }
      }
    });
    const col = pick(['#ffffff', '#ff9ec2', '#c9a7ff']);
    for (let i = 0; i < 4; i++) { const cx = w / 2 + rnd(-40, 40), cy = rnd(14, 36); stem(x, cx + rnd(-8, 8), by - 14, cx, cy, rnd(-6, 6), 1.4); bud(x, cx, cy, rnd(4, 5.5), col); }
    foot(x, w / 2, by, 46);
  });

  // grass tuft: a fan of curved blades, dark behind, light in front, a few seed stalks
  const tuft = (s) => sheet(s, 100, 80, (x, w, h) => {
    const by = h - 4;
    [[G.deep, G.dark, 8, 66], [G.dark, G.mid, 8, 56], [G.mid, G.light, 7, 44]].forEach(([base, light, n, high]) => {
      for (let i = 0; i < n; i++) { const u = (i + rnd(0, 1)) / n * 2 - 1; blade(x, w / 2 + u * 18, by, rnd(high * 0.55, high), u * 22 + rnd(-9, 9), rnd(2.8, 4.6), base, light, 1.9); }
    });
    for (let i = 0; i < 2; i++) { const tx = w / 2 + rnd(-28, 28), ty = rnd(8, 24); stem(x, w / 2, by - 6, tx, ty, rnd(-7, 7), 1.2); for (let k = 0; k < 4; k++) for (const d of [-1, 1]) { x.beginPath(); x.ellipse(tx + d * 2.6, ty + k * 4.4, 1.8, 3.4, d * 0.5, 0, 7); ink(x, '#e8c45a', 1.1); } }
    foot(x, w / 2, by, 24);
  });

  // flowering plant: leafy stems, open blossoms and buds
  const flower = (s, col, shade) => sheet(s, 80, 112, (x, w, h) => {
    const by = h - 4, heads = [[w * 0.28, rnd(40, 54)], [w * 0.7, rnd(34, 48)], [w * 0.5, rnd(15, 24)]];
    for (let i = 0; i < 7; i++) { const d = i % 2 ? 1 : -1; leaf(x, w / 2 + rnd(-6, 6), by - rnd(2, 14), -Math.PI / 2 + d * rnd(0.5, 1.35), rnd(20, 32), rnd(6, 9), G.dark, G.mid, 1.8); }
    for (const [hx, hy] of heads) { const bx = w / 2 + (hx - w / 2) * 0.35; stem(x, bx, by - 3, hx, hy, rnd(-8, 8), 2.4);
      for (let k = 0; k < 2; k++) { const u = rnd(0.25, 0.65), d = k ? 1 : -1; leaf(x, bx + (hx - bx) * u, by + (hy - by) * u, -Math.PI / 2 + d * rnd(0.8, 1.2), rnd(12, 18), rnd(4, 5.5), G.mid, G.light, 1.5, 2); } }
    for (const [hx, hy] of heads) blossom(x, hx, hy, rnd(9.5, 12), col, shade);
    bud(x, w * 0.84, rnd(60, 72), 4.5, col); stem(x, w * 0.62, by - 10, w * 0.84, rnd(66, 74), 6, 1.4);
    foot(x, w / 2, by, 20);
  });

  // reeds: long blades, some folded over, cattails with a grainy head
  const reeds = (s) => sheet(s, 110, 180, (x, w, h) => {
    const by = h - 4;
    for (let i = 0; i < 16; i++) { const u = rnd(-1, 1); blade(x, w / 2 + u * 28, by, rnd(70, 150), u * 18 + rnd(-10, 10), rnd(2.8, 4.8), i < 8 ? G.deep : G.dark, i < 8 ? G.dark : G.mid, 1.9); }
    for (let i = 0; i < 3; i++) { const bx = w / 2 + rnd(-20, 20), tx = bx + rnd(-16, 16), ty = 16 + i * 14 + rnd(0, 8);
      stem(x, bx, by, tx, ty, rnd(-6, 6), 2.2); line(x, INK, 2, () => { x.moveTo(tx, ty - 12); x.lineTo(tx, ty); });
      x.beginPath(); x.roundRect(tx - 5, ty, 10, 28, 5); ink(x, '#8a5a35', 2);
      x.fillStyle = '#b57d4c'; x.fillRect(tx - 3, ty + 4, 2.4, 20);
      x.fillStyle = '#5c3a20'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(tx + rnd(-3.5, 3.5), ty + rnd(3, 25), 0.8, 0, 7); x.fill(); } }
    for (let i = 0; i < 7; i++) { const u = rnd(-1, 1); blade(x, w / 2 + u * 30, by, rnd(30, 70), u * 24, rnd(3, 4.4), G.mid, G.light, 1.9); }
    foot(x, w / 2, by, 34);
  });

  // broad-leaf rosette
  const rosette = (s) => sheet(s, 120, 84, (x, w, h) => {
    const by = h - 5;
    [[G.deep, G.dark, 7, 48], [G.dark, G.mid, 6, 42], [G.mid, G.light, 5, 32]].forEach(([base, light, n, len]) => {
      for (let i = 0; i < n; i++) { const u = (i + rnd(0.2, 0.8)) / n * 2 - 1; leaf(x, w / 2 + u * 8, by - 4, -Math.PI / 2 + u * 1.35, rnd(len * 0.8, len * 1.1), rnd(9, 13), base, light, 2, 4); }
    });
    foot(x, w / 2, by, 30);
  });

  // maize: a jointed stalk, long arching leaves with a midrib, husked cobs with rows of kernels, a tassel
  const corn = (s) => sheet(s, 96, 190, (x, w, h) => {
    const by = h - 4, cx = w / 2, top = 26 + rnd(0, 10);
    const arch = (y, d, len) => { const ex = cx + d * len, ey = y + rnd(-4, 18), kx = cx + d * len * 0.45, ky = y - rnd(24, 36);
      x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(kx, ky, ex, ey); x.quadraticCurveTo(kx + d * 4, ky + 14, cx, y + 9); x.closePath(); ink(x, d < 0 ? G.mid : G.light, 2);
      line(x, G.pale, 1.1, () => { x.moveTo(cx, y + 4); x.quadraticCurveTo(kx + d * 2, ky + 7, ex - d * 4, ey - 1); }); };
    stem(x, cx, by, cx + rnd(-4, 4), top, rnd(-3, 3), 4.6);
    for (let i = 0; i < 6; i++) { const y = by - 14 - i * 22 + rnd(-4, 4); arch(y, i % 2 ? 1 : -1, rnd(28, 42)); line(x, INK, 1.4, () => { x.moveTo(cx - 4, y + 10); x.lineTo(cx + 4, y + 10); }); }
    for (const [y, d] of [[by - 68, 1], [by - 104, -1]]) {
      x.save(); x.translate(cx + d * 8, y); x.rotate(d * 0.38);
      x.beginPath(); x.ellipse(0, -14, 8, 20, 0, 0, 7); ink(x, '#f2c53d', 2.2);
      x.fillStyle = '#d99a1e'; for (let r = 0; r < 9; r++) for (let k = -1; k <= 1; k++) { x.beginPath(); x.arc(k * 4.2 + (r % 2) * 1.4, -30 + r * 4, 1.2, 0, 7); x.fill(); }
      for (const side of [-1, 1]) { x.beginPath(); x.moveTo(0, 8); x.quadraticCurveTo(side * 15, -4, side * 5, -24); x.quadraticCurveTo(side * 4, -6, 0, 8); ink(x, G.pale, 1.8); }
      for (let k = -2; k <= 2; k++) line(x, '#9a5a2a', 0.9, () => { x.moveTo(0, -33); x.quadraticCurveTo(k * 3, -40, k * 5 + rnd(-2, 2), -41 + Math.abs(k) * 2); });
      x.restore(); }
    for (let k = -3; k <= 3; k++) { const tx = cx + k * 6 + rnd(-2, 2), ty = top - 20 + Math.abs(k) * 5; line(x, INK, 3, () => { x.moveTo(cx, top); x.quadraticCurveTo(cx + k * 2, top - 14, tx, ty); }); line(x, '#e8c45a', 1.4, () => { x.moveTo(cx, top); x.quadraticCurveTo(cx + k * 2, top - 14, tx, ty); }); }
  });

  // wheat: a loose sheaf of bowing stalks, each ear built of paired grains with long whiskers
  const wheat = (s) => sheet(s, 96, 130, (x, w, h) => {
    const by = h - 4;
    for (let i = 0; i < 9; i++) blade(x, w / 2 + rnd(-24, 24), by, rnd(28, 58), rnd(-18, 18), rnd(2, 3.2), '#8f9a3a', '#b9c256', 1.5);
    for (let i = 0; i < 11; i++) {
      const bx = w / 2 + rnd(-18, 18), lean = (bx - w / 2) * 0.9 + rnd(-10, 10), tx = bx + lean, ty = rnd(26, 62);
      for (const [col, lw] of [[INK, 3.4], ['#d9a63c', 1.7]]) line(x, col, lw, () => { x.moveTo(bx, by); x.quadraticCurveTo(bx + lean * 0.2, (by + ty) / 2, tx, ty); });
      x.save(); x.translate(tx, ty); x.rotate(lean * 0.012 + rnd(-0.12, 0.12));
      for (let k = 0; k < 5; k++) for (const d of [-1, 1]) { const y = -k * 4.6; line(x, '#a9791f', 0.8, () => { x.moveTo(d * 2, y); x.lineTo(d * 8, y - 13); });
        x.beginPath(); x.ellipse(d * 2.6, y - 2, 2.4, 4.2, d * 0.5, 0, 7); ink(x, k % 2 ? '#f0c45a' : '#e5b140', 1.2); }
      x.beginPath(); x.ellipse(0, -26, 2.2, 4.4, 0, 0, 7); ink(x, '#f7d47a', 1.2);
      x.restore();
    }
    foot(x, w / 2, by, 24);
  });

  // pumpkin on its vine: ribs, a curled stalk, broad leaves and a tendril
  const pumpkin = (s) => sheet(s, 120, 84, (x, w, h) => {
    const by = h - 5, cx = w / 2 + rnd(-6, 6), r = rnd(24, 30), cy = by - r * 0.72;
    const green = s % 3 === 0, skin = green ? '#8fb84a' : '#f08a24', shade = green ? '#5f8a30' : '#c4611a', shine = green ? '#c4dc7a' : '#ffb35a';
    for (const d of [-1, 1]) leaf(x, cx + d * 10, by - 8, -Math.PI / 2 + d * 1.15, rnd(34, 46), rnd(13, 17), G.dark, G.mid, 2.2, 3);
    for (const [off, rx] of [[-0.62, 0.52], [0.62, 0.52], [-0.34, 0.6], [0.34, 0.6], [0, 0.56]]) { x.beginPath(); x.ellipse(cx + off * r, cy, r * rx, r * 0.74, off * 0.14, 0, 7); ink(x, Math.abs(off) > 0.5 ? shade : skin, 2.4);
      line(x, shine, 2.2, () => { x.moveTo(cx + off * r - r * 0.16, cy - r * 0.42); x.quadraticCurveTo(cx + off * r - r * 0.3, cy - r * 0.1, cx + off * r - r * 0.2, cy + r * 0.2); }); }
    x.beginPath(); x.moveTo(cx - 5, cy - r * 0.7); x.quadraticCurveTo(cx - 3, cy - r * 1.05, cx + 7, cy - r * 1.12); x.lineTo(cx + 9, cy - r * 0.96); x.quadraticCurveTo(cx + 3, cy - r * 0.9, cx + 5, cy - r * 0.68); x.closePath(); ink(x, '#6f8a32', 2.2);
    for (const [col, lw] of [[INK, 3], [G.light, 1.4]]) line(x, col, lw, () => { x.moveTo(cx + 3, cy - r * 0.8); x.bezierCurveTo(cx + 26, cy - r * 1.3, cx + 40, cy - r * 0.8, cx + 31, cy - r * 0.7); x.bezierCurveTo(cx + 25, cy - r * 0.62, cx + 27, cy - r * 0.9, cx + 33, cy - r * 0.86); });
    foot(x, w / 2, by, 40);
  });

  window.PLANTS = { K, BIG: 1.8, corn, wheat, pumpkin, tuft, clover, flower, reeds, rosette };
})();
