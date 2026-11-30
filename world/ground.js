// KOLOK WORLD ground: everything painted flat on the grass and the paths.
// Drawn once into the looping ground sheet. Units here are world units; k = canvas pixels per unit.
(function () {
  const INK = '#17100b';
  let seed = 77;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const pick = (l) => l[Math.floor(rnd(0, l.length))];

  function paint(x, W, env) {
    const { S, k, wet, onPath, PATHS, POND, FROGPOND, STREAM, ZONES } = env;
    const o = S / 2, P = (v) => (v + o) * k;
    // draw at a world point, repeated across the edges so the sheet still tiles
    const at = (wx, wz, reach, fn) => {
      const px = P(wx), py = P(wz), size = S * k, r = reach * k;
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        if (px + dx + r < 0 || px + dx - r > size || py + dy + r < 0 || py + dy - r > size) continue;
        x.save(); x.translate(px + dx, py + dy); fn(); x.restore();
      }
    };
    // n points on dry land; path: false = grass only, true = paths only, null = either
    const spots = (n, path, fn) => {
      for (let i = 0, done = 0; done < n && i < n * 40; i++) {
        const wx = rnd(-o, o), wz = rnd(-o, o);
        if (wet(wx, wz) || (path !== null && onPath(wx, wz) !== path)) continue;
        fn(wx, wz, done++);
      }
    };
    // an irregular patch: a ring of uneven points joined by curves
    const patch = (r, squash, rough = 0.35, n = 13) => {
      const pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, d = r * (1 + rnd(-rough, rough)); return [Math.cos(a) * d, Math.sin(a) * d * squash]; });
      x.beginPath(); x.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      x.closePath();
    };
    const stroke = (col, lw, fn) => { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); fn(); x.stroke(); };

    // 1. broad colour washes: light and shade over the meadow, each with a splattered edge
    spots(110, false, (wx, wz, i) => at(wx, wz, 5, () => {
      const r = rnd(0.9, 3) * k, col = pick(['rgba(30,86,58,0.30)', 'rgba(150,196,88,0.26)', 'rgba(36,98,74,0.24)', 'rgba(186,196,92,0.18)']);
      x.fillStyle = col; patch(r, rnd(0.55, 0.8)); x.fill();
      for (let d = 0; d < 14; d++) { const a = rnd(0, 6.283), dd = r * rnd(1, 1.35); x.beginPath(); x.ellipse(Math.cos(a) * dd, Math.sin(a) * dd * 0.65, rnd(2, 8), rnd(1.5, 5), 0, 0, 7); x.fill(); }
    }));

    // 2. bare earth stains: three tones, speckles and hair cracks
    spots(60, false, (wx, wz) => at(wx, wz, 3.5, () => {
      const r = rnd(0.5, 1.7) * k, sq = rnd(0.5, 0.75);
      for (const [f, col] of [[1.22, 'rgba(120,98,58,0.32)'], [0.95, 'rgba(128,92,62,0.55)'], [0.55, 'rgba(110,74,56,0.5)']]) { x.fillStyle = col; patch(r * f, sq, 0.42, 17); x.fill(); }
      x.fillStyle = 'rgba(78,52,38,0.55)'; for (let d = 0; d < 24; d++) { x.beginPath(); x.arc(rnd(-r, r), rnd(-r, r) * sq, rnd(1, 2.6), 0, 7); x.fill(); }
      for (let c = 0; c < 3; c++) { let cx = rnd(-r, r) * 0.5, cy = rnd(-r, r) * sq * 0.5; stroke('rgba(60,40,28,0.5)', 1.4, () => { x.moveTo(cx, cy); for (let s = 0; s < 4; s++) { cx += rnd(-9, 12); cy += rnd(-6, 6); x.lineTo(cx, cy); } }); }
    }));

    // 3. paths: ragged edges eaten by grass, ruts, pebbles with a lit side
    for (const line of PATHS) for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let d = 0; d < len; d += 0.12) for (const side of [-1, 1]) {
        const u = d / len, off = side * rnd(1.5, 1.85), wx = ax + (bx - ax) * u + nx * off, wz = az + (bz - az) * u + nz * off;
        if (wet(wx, wz)) continue;
        at(wx, wz, 0.6, () => {
          x.fillStyle = pick(['#5f9e52', '#548f4b', '#6aab58']); patch(rnd(3, 10), 0.7, 0.5, 8); x.fill();
          if (rnd() < 0.45) for (let b = -2; b <= 2; b++) stroke(pick(['#2f6b45', '#3f8447', '#7cc35a']), 2, () => { x.moveTo(b * 3, 3); x.quadraticCurveTo(b * 4, -4, b * 6 + rnd(-3, 3), -rnd(7, 15)); });
        });
      }
      for (let d = 0; d < len; d += 0.9) for (const side of [-0.55, 0.55]) {
        const u = (d + rnd(0, 0.5)) / len, wx = ax + (bx - ax) * u + nx * side, wz = az + (bz - az) * u + nz * side;
        if (wet(wx, wz)) continue;
        at(wx, wz, 1, () => { x.rotate(Math.atan2(bz - az, bx - ax)); x.fillStyle = 'rgba(150,118,70,0.3)'; patch(rnd(12, 24), 0.28, 0.4, 9); x.fill(); });
      }
    }
    spots(900, true, (wx, wz, i) => at(wx, wz, 0.4, () => {
      const r = i % 11 ? rnd(2, 4.5) : rnd(6, 10);
      x.fillStyle = 'rgba(96,70,40,0.35)'; x.beginPath(); x.ellipse(2, 2.5, r, r * 0.65, 0, 0, 7); x.fill();
      x.fillStyle = pick(['#b8ac90', '#a99a7c', '#cdc3a8']); x.beginPath(); x.ellipse(0, 0, r, r * 0.68, rnd(-0.5, 0.5), 0, 7); x.fill(); x.strokeStyle = 'rgba(70,52,32,0.8)'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = 'rgba(255,248,225,0.6)'; x.beginPath(); x.ellipse(-r * 0.25, -r * 0.22, r * 0.4, r * 0.2, 0, 0, 7); x.fill();
    }));
    spots(260, true, (wx, wz) => at(wx, wz, 0.4, () => { let cx = 0, cy = 0; stroke('rgba(122,92,52,0.55)', 1.5, () => { x.moveTo(0, 0); for (let s = 0; s < 3; s++) { cx += rnd(3, 9); cy += rnd(-4, 4); x.lineTo(cx, cy); } }); }));

    // 4. grass strokes: little fans of short blades, dark ones with a light twin
    spots(2600, false, (wx, wz, i) => at(wx, wz, 0.5, () => {
      const dark = i % 3 !== 0, n = 3 + Math.floor(rnd(0, 3)), high = rnd(7, 15);
      const col = dark ? pick(['rgba(30,76,48,0.75)', 'rgba(40,92,56,0.7)']) : 'rgba(178,222,116,0.8)';
      x.fillStyle = col;
      for (let b = 0; b < n; b++) { const bx = (b - n / 2) * 4.2, lean = (b - n / 2) * rnd(1.5, 3.5), hh = high * rnd(0.6, 1); x.beginPath(); x.moveTo(bx - 1.7, 0); x.quadraticCurveTo(bx + lean * 0.3, -hh * 0.6, bx + lean, -hh); x.quadraticCurveTo(bx + lean * 0.45 + 1, -hh * 0.5, bx + 1.7, 0); x.fill(); }
    }));

    // 5. clover carpets
    spots(130, false, (wx, wz) => { const m = 6 + Math.floor(rnd(0, 12)); at(wx, wz, 2, () => {
      for (let c = 0; c < m; c++) { const cx = rnd(-30, 30), cy = rnd(-18, 18), r = rnd(3, 5.5), turn = rnd(0, 6.28);
        for (let l = 0; l < 3; l++) { const a = turn + l * 2.094; x.fillStyle = l ? '#3f8447' : '#76b955'; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.55, r * 0.8, r * 0.58, a, 0, 7); x.fill(); x.strokeStyle = 'rgba(23,50,30,0.65)'; x.lineWidth = 1.2; x.stroke(); } }
    }); });

    // 6. tiny flowers in drifts
    spots(150, false, (wx, wz) => { const col = pick(['#fff7e8', '#ffd166', '#ff9ec2', '#c9a7ff']), m = 3 + Math.floor(rnd(0, 8)); at(wx, wz, 2, () => {
      for (let f = 0; f < m; f++) { const cx = rnd(-34, 34), cy = rnd(-20, 20), r = rnd(2.2, 3.6);
        stroke('#2f6b45', 1.4, () => { x.moveTo(cx, cy); x.lineTo(cx + rnd(-2, 2), cy + 6); });
        for (let p = 0; p < 5; p++) { const a = p * 1.2566; x.fillStyle = col; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.75, r * 0.82, r * 0.55, a, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,30,20,0.55)'; x.lineWidth = 1; x.stroke(); }
        x.fillStyle = '#e8941f'; x.beginPath(); x.arc(cx, cy, r * 0.5, 0, 7); x.fill(); }
    }); });

    // 7. fallen leaves, mostly under the orchard and the forest
    for (const [zone, cols, n] of [['orchard', ['#e8a23a', '#d9643a', '#c9d65a'], 170], ['forest', ['#8a5a35', '#b0743a', '#6f7a3a'], 240], ['meadow', ['#c9d65a', '#e8c45a'], 60]]) {
      const [zx, zz, zr] = ZONES[zone];
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), d = Math.sqrt(rnd()) * zr, wx = zx + Math.cos(a) * d, wz = zz + Math.sin(a) * d; if (wet(wx, wz)) continue;
        at(wx, wz, 0.4, () => { x.rotate(rnd(0, 6.28)); const len = rnd(5, 9);
          x.fillStyle = pick(cols); x.beginPath(); x.moveTo(-len, 0); x.quadraticCurveTo(0, -len * 0.8, len, 0); x.quadraticCurveTo(0, len * 0.8, -len, 0); x.fill(); x.strokeStyle = 'rgba(50,32,18,0.8)'; x.lineWidth = 1.4; x.stroke();
          stroke('rgba(50,32,18,0.55)', 1, () => { x.moveTo(-len - 3, 0); x.lineTo(len * 0.7, 0); for (const s of [-1, 1]) { x.moveTo(-len * 0.2, 0); x.lineTo(len * 0.25, s * len * 0.28); } }); });
      }
    }

    // 8. twigs and pine needles in the forest
    { const [zx, zz, zr] = ZONES.forest;
      for (let i = 0; i < 200; i++) { const a = rnd(0, 6.283), d = Math.sqrt(rnd()) * zr, wx = zx + Math.cos(a) * d, wz = zz + Math.sin(a) * d; if (wet(wx, wz)) continue;
        at(wx, wz, 0.6, () => { x.rotate(rnd(0, 6.28)); const len = rnd(8, 18);
          stroke(INK, 3.4, () => { x.moveTo(-len, 0); x.quadraticCurveTo(0, rnd(-4, 4), len, rnd(-3, 3)); x.moveTo(0, 0); x.lineTo(len * 0.4, -len * 0.35); });
          stroke('#8a5a35', 1.6, () => { x.moveTo(-len, 0); x.quadraticCurveTo(0, rnd(-4, 4), len, 0); x.moveTo(0, 0); x.lineTo(len * 0.4, -len * 0.35); }); }); } }

    // 9. shores: wet earth, stones and short rushes around the ponds and along the stream
    const shore = (pts, closed) => {
      const last = closed ? pts.length : pts.length - 1;
      for (let i = 0; i < last; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
        for (let d = 0; d < len; d += 0.32) for (const side of [-1, 1]) {
          const u = d / len, off = side * (closed ? rnd(0.35, 0.9) : rnd(1.5, 1.9)), wx = ax + (bx - ax) * u + nx * off, wz = az + (bz - az) * u + nz * off;
          if (wet(wx, wz)) continue;
          at(wx, wz, 0.6, () => {
            if (rnd() < 0.4) { const r = rnd(4, 9); x.fillStyle = pick(['#a9a596', '#8f8c80', '#c2bdac']); patch(r, 0.68, 0.25, 8); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(255,250,235,0.55)'; x.beginPath(); x.ellipse(-r * 0.25, -r * 0.2, r * 0.35, r * 0.17, 0, 0, 7); x.fill(); }
            else for (let b = -2; b <= 2; b++) stroke(pick(['#24543a', '#3f8447', '#6aab58']), 2.2, () => { x.moveTo(b * 2.5, 2); x.quadraticCurveTo(b * 3, -7, b * 5, -rnd(9, 18)); });
          });
        }
      }
    };
    shore(POND, true); shore(FROGPOND, true); shore(STREAM, false);

    // 10. grain: fine dots so no area reads as a flat fill
    spots(9000, null, (wx, wz, i) => at(wx, wz, 0.1, () => { x.fillStyle = i % 2 ? 'rgba(20,45,30,0.28)' : 'rgba(225,240,170,0.3)'; x.beginPath(); x.arc(0, 0, rnd(0.8, 2), 0, 7); x.fill(); }));
  }
  window.GROUND = { paint };
})();
