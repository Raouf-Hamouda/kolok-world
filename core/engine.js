// BESTIOLES engine: shared by the three animals and by the three hosts (website, Mac app, Windows app).
// A host gives the animal a "screen": its size, where its top edge and floor are (menu bar, Dock, taskbar),
// the windows of other apps it can sit on, and the mouse. The animal draws itself on a canvas that covers
// that screen, and tells the host which small areas should take clicks (everything else lets clicks through).
// Coordinates are CSS pixels, y going down, like the canvas.
(function () {
  'use strict';
  const B = (window.B = window.B || {});
  const TAU = Math.PI * 2;
  B.TAU = TAU;

  // ---------- numbers ----------
  B.rnd = (a, b) => a + Math.random() * (b - a);
  B.irnd = (a, b) => Math.floor(B.rnd(a, b + 1));
  B.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  B.chance = (p) => Math.random() < p;
  B.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  B.lerp = (a, b, t) => a + (b - a) * t;
  B.unlerp = (a, b, v) => (v - a) / (b - a);
  B.smooth = (t) => { t = B.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  B.easeOut = (t) => 1 - Math.pow(1 - B.clamp(t, 0, 1), 3);
  B.easeIn = (t) => Math.pow(B.clamp(t, 0, 1), 3);
  B.easeInOut = (t) => { t = B.clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  B.back = (t) => { const c = 1.70158; t = B.clamp(t, 0, 1) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };   // overshoots, comes back
  B.elastic = (t) => { t = B.clamp(t, 0, 1); return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1; };
  B.wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  B.approach = (v, target, rate, dt) => v + (target - v) * (1 - Math.exp(-rate * dt));   // frame rate independent smoothing
  B.angleApproach = (a, target, rate, dt) => a + B.wrapAngle(target - a) * (1 - Math.exp(-rate * dt));
  // a damped spring, state {x, v}; k = stiffness, d = damping
  B.spring = (s, target, k, d, dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { s.v += (k * (target - s.x) - d * s.v) * h; s.x += s.v * h; }
    return s.x;
  };
  B.seeded = (seed) => {   // repeatable random numbers (a nest or a web that looks the same every launch)
    let s = seed >>> 0 || 1;
    const f = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    f.r = (a, b) => a + f() * (b - a);
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  };
  // smooth value noise, for slow natural wobbles
  const NOISE = Array.from({ length: 512 }, () => Math.random() * 2 - 1);
  B.noise = (x) => {
    const i = Math.floor(x), f = x - i, a = NOISE[i & 511], b = NOISE[(i + 1) & 511];
    return a + (b - a) * f * f * (3 - 2 * f);
  };

  // ---------- 2D vectors (plain objects) ----------
  B.v = (x, y) => ({ x, y });
  B.add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  B.sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  B.mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  B.len = (a) => Math.hypot(a.x, a.y);
  B.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  B.norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
  B.vlerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  B.rot = (a, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return { x: a.x * c - a.y * s, y: a.x * s + a.y * c }; };
  B.inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  B.grow = (r, d) => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

  // two-bone inverse kinematics: where the knee goes so that a leg of lengths l1, l2 from `a` reaches `t`.
  // bend = +1 or -1 picks the side the knee points to.
  B.ik = (a, t, l1, l2, bend) => {
    let dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy);
    const maxd = (l1 + l2) * 0.999, mind = Math.abs(l1 - l2) * 1.001 + 0.001;
    if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
    if (d < mind) { const k = mind / (d || 1); dx *= k; dy *= k; d = mind; }
    const base = Math.atan2(dy, dx);
    const cosA = B.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const ang = base + bend * Math.acos(cosA);
    const knee = { x: a.x + Math.cos(ang) * l1, y: a.y + Math.sin(ang) * l1 };
    return { knee, foot: { x: a.x + dx, y: a.y + dy } };
  };

  // ---------- colours ----------
  B.rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  B.hex = (h, a = 1) => {
    const n = parseInt(h.slice(1), 16);
    return B.rgba((n >> 16) & 255, (n >> 8) & 255, n & 255, a);
  };
  B.mix = (h1, h2, t, a = 1) => {
    const n1 = parseInt(h1.slice(1), 16), n2 = parseInt(h2.slice(1), 16);
    const c = (s) => B.lerp((n1 >> s) & 255, (n2 >> s) & 255, t);
    return B.rgba(c(16), c(8), c(0), a);
  };

  // ---------- drawing helpers ----------
  B.lin = (ctx, x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  };
  B.rad = (ctx, x, y, r0, r1, stops, x1 = x, y1 = y) => {
    const g = ctx.createRadialGradient(x, y, r0, x1, y1, r1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  };
  B.ellipse = (ctx, x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
  B.circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.max(0.01, r), 0, TAU); };
  B.fillEllipse = (ctx, x, y, rx, ry, fill, rot = 0) => { B.ellipse(ctx, x, y, rx, ry, rot); ctx.fillStyle = fill; ctx.fill(); };
  B.fillCircle = (ctx, x, y, r, fill) => { B.circle(ctx, x, y, r); ctx.fillStyle = fill; ctx.fill(); };
  // a soft shadow on a surface, as seen from slightly above
  B.contactShadow = (ctx, x, y, rx, ry, a) => {
    if (a <= 0.003) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
    ctx.fillStyle = B.rad(ctx, 0, 0, 0, rx, [[0, B.rgba(0, 0, 0, a)], [0.55, B.rgba(0, 0, 0, a * 0.55)], [1, B.rgba(0, 0, 0, 0)]]);
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
  };
  // a tapered stroke through points (a limb, a tongue, a twig): width goes from w0 to w1
  B.taper = (ctx, pts, w0, w1, fill) => {
    if (pts.length < 2) return;
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const n = B.norm({ x: -(b.y - a.y), y: b.x - a.x }), w = B.lerp(w0, w1, i / (pts.length - 1)) / 2;
      L.push({ x: p.x + n.x * w, y: p.y + n.y * w }); R.push({ x: p.x - n.x * w, y: p.y - n.y * w });
    }
    ctx.beginPath(); ctx.moveTo(L[0].x, L[0].y);
    for (let i = 1; i < L.length; i++) ctx.lineTo(L[i].x, L[i].y);
    const e = pts[pts.length - 1], en = B.norm(B.sub(pts[pts.length - 1], pts[pts.length - 2]));
    ctx.quadraticCurveTo(e.x + en.x * w1 * 0.6, e.y + en.y * w1 * 0.6, R[R.length - 1].x, R[R.length - 1].y);
    for (let i = R.length - 2; i >= 0; i--) ctx.lineTo(R[i].x, R[i].y);
    const s = pts[0], sn = B.norm(B.sub(pts[0], pts[1]));
    ctx.quadraticCurveTo(s.x + sn.x * w0 * 0.6, s.y + sn.y * w0 * 0.6, L[0].x, L[0].y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  // points along a quadratic curve
  B.qpts = (a, c, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
  B.heart = (ctx, x, y, s, fill) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 16, s / 16);
    ctx.beginPath(); ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-1, 3, -8, -1, -8, -5); ctx.bezierCurveTo(-8, -9, -3, -10, 0, -6);
    ctx.bezierCurveTo(3, -10, 8, -9, 8, -5); ctx.bezierCurveTo(8, -1, 1, 3, 0, 5); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  };
  // an offscreen canvas at the screen's pixel density, for things drawn once (a nest, a web)
  B.sprite = (w, h, draw) => {
    const dpr = Math.min(3, window.devicePixelRatio || 1), c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); draw(x);
    return { c, w, h };
  };

  // ---------- pixel art ----------
  // Draws `draw` small (one pixel for px screen pixels), makes every pixel fully there or not there, keeps a few
  // levels per colour, puts a dark line around the shape, and blows it up without smoothing.
  let PXC = null, PXX = null;
  B.pixel = (ctx, r, px, draw, outline = [27, 18, 12], levels = 6) => {
    if (!PXC) { PXC = document.createElement('canvas'); PXX = PXC.getContext('2d', { willReadFrequently: true }); }
    const x0 = Math.floor(r.x / px) * px, y0 = Math.floor(r.y / px) * px, w = Math.ceil(r.w / px) + 2, h = Math.ceil(r.h / px) + 2;
    if (PXC.width !== w || PXC.height !== h) { PXC.width = w; PXC.height = h; }
    PXX.setTransform(1, 0, 0, 1, 0, 0); PXX.clearRect(0, 0, w, h);
    PXX.setTransform(1 / px, 0, 0, 1 / px, -x0 / px, -y0 / px);
    draw(PXX);
    const im = PXX.getImageData(0, 0, w, h), d = im.data, on = new Uint8Array(w * h), q = 255 / (levels - 1);
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] > 130) { on[i] = 1; for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(d[i * 4 + c] / q) * q; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (on[i]) continue;
      if ((x > 0 && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y > 0 && on[i - w]) || (y < h - 1 && on[i + w])) { d[i * 4] = outline[0]; d[i * 4 + 1] = outline[1]; d[i * 4 + 2] = outline[2]; d[i * 4 + 3] = 255; }
    }
    PXX.setTransform(1, 0, 0, 1, 0, 0); PXX.putImageData(im, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(PXC, x0, y0, w * px, h * px); ctx.restore();
  };

  // ---------- traced poses (tools/trace_sheet.py) ----------
  // data = { palette: [...], poses: { name: { outline: [shape], layers: [[colour index, [shape]]] } } }, a shape =
  // rings 'x,y x,y|x,y ...' (outside then holes). Each pose is drawn once per size into a picture, a little softened.
  // turns a colour around the colour wheel and changes its lightness (for a Prestige coat): '#rrggbb' -> '#rrggbb'
  B.shiftColour = (hex, hue, light = 1, sat = 1) => {
    const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + hue + 360) % 360; s = Math.min(1, s * sat); const L = Math.min(1, l * light);
    const c = (1 - Math.abs(2 * L - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = L - c / 2;
    const [R, G, Bb] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + [R, G, Bb].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
  };
  B.Poses = class {
    constructor(data, recolour) { this.d = recolour ? Object.assign({}, data, { palette: data.palette.map(recolour) }) : data; this.cache = {}; this.boxes = {}; }
    box(name) {   // the extent of a pose, and its front tip (the point furthest right in its top half: a nose, a beak)
      if (this.boxes[name]) return this.boxes[name];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pts = [];
      for (const sh of this.d.poses[name].outline) for (const q of sh.split('|')[0].split(' ')) { const [x, y] = q.split(',').map(Number); pts.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      let nose = [x1, y0], top = [0, y0];
      for (const [x, y] of pts) { if (y < y0 + (y1 - y0) * 0.5 && x >= nose[0] - 0.01) nose = [x, y]; if (y <= top[1]) top = [x, y]; }
      return (this.boxes[name] = { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, nose, top });
    }
    path(shape) { const p = new Path2D(); for (const ring of shape.split('|')) { ring.split(' ').forEach((q, i) => { const [x, y] = q.split(',').map(Number); i ? p.lineTo(x, y) : p.moveTo(x, y); }); p.closePath(); } return p; }
    sprite(name, size) {
      const key = name + '@' + size; if (this.cache[key]) return this.cache[key];
      const P = this.d.poses[name]; if (!P) return null;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const sh of P.outline) for (const ring of sh.split('|')) for (const q of ring.split(' ')) { const [x, y] = q.split(',').map(Number); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = size / 100, pad = 2, w = (x1 - x0) * k + 2 * pad, h = (y1 - y0) * k + 2 * pad;
      const sp = B.sprite(w, h, (ctx) => {
        ctx.translate(pad - x0 * k, pad - y0 * k); ctx.scale(k, k);
        ctx.fillStyle = this.d.palette[0]; for (const sh of P.outline) ctx.fill(this.path(sh), 'evenodd');
        // the flat colours melt into each other (no bands), then the dark lines of the drawing go on top, sharp
        const dpr = Math.min(3, window.devicePixelRatio || 1), lines = this.d.lines || 2;
        ctx.save(); const all = new Path2D(); for (const sh of P.outline) all.addPath(this.path(sh)); ctx.clip(all, 'evenodd');   // one clip for all the pieces of the pose (a clip each would leave nothing)
        ctx.filter = 'blur(' + (size / 75 * dpr).toFixed(2) + 'px)';
        for (const [ci, shapes] of P.layers) if (ci > lines) { ctx.fillStyle = this.d.palette[ci]; for (const sh of shapes) ctx.fill(this.path(sh), 'evenodd'); }
        ctx.filter = 'none';
        for (const [ci, shapes] of P.layers) if (ci <= lines) { ctx.fillStyle = this.d.palette[ci]; for (const sh of shapes) ctx.fill(this.path(sh), 'evenodd'); }
        ctx.restore();
      });
      sp.ox = pad - x0 * k; sp.oy = pad - y0 * k;
      return (this.cache[key] = sp);
    }
    // draws a pose with its anchor on (x, y); size = the height of a reference cell on screen
    draw(ctx, name, x, y, size, o = {}) {
      const sp = this.sprite(name, Math.round(size)); if (!sp) return;
      ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
      if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
      ctx.drawImage(sp.c, -sp.ox, -sp.oy, sp.w, sp.h); ctx.restore();
    }
  };

  // ---------- a whole drawing that bends ----------
  // A soft grid is laid over a traced pose and bones pull its points. Each point follows the bones near it, the distance
  // being walked INSIDE the drawing, so a leg never pulls the leg beside it. The drawing stays one piece: nothing is cut.
  //   sp = a pose sprite (B.Poses.sprite), k = its pixels for one unit of the pose
  //   bones = [{ a: [x, y], b: [x, y], r, reach, layer }] at rest, in pose units: from a to b, r = how thick the limb is
  //   around it, reach = how far it pulls (1 = normal), layer = what is drawn over what (0 behind, 2 in front)
  B.Skin = class {
    constructor(sp, k, bones, step = 3, sigma = 4) {
      const dpr = sp.c.width / sp.w, W = sp.c.width, H = sp.c.height, A = sp.c.getContext('2d').getImageData(0, 0, W, H).data;
      const tx = (u) => (u * k + sp.ox) * dpr, ty = (v) => (v * k + sp.oy) * dpr;
      const alpha = (u, v) => { const x = Math.floor(tx(u)), y = Math.floor(ty(v)); return x < 0 || y < 0 || x >= W || y >= H ? 0 : A[(y * W + x) * 4 + 3]; };
      const u0 = -sp.ox / k, v0 = -sp.oy / k, cols = Math.ceil(sp.w / k / step) + 1, rows = Math.ceil(sp.h / k / step) + 1;
      const inside = (cx, cy) => { for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) if (alpha(u0 + (cx + i / 4) * step, v0 + (cy + j / 4) * step) > 8) return true; return false; };
      const id = new Int32Array(cols * rows).fill(-1), V = [], T = [];
      const vid = (gx, gy) => { const q = gy * cols + gx; if (id[q] < 0) { id[q] = V.length / 2; V.push(u0 + gx * step, v0 + gy * step); } return id[q]; };
      for (let cy = 0; cy < rows - 1; cy++) for (let cx = 0; cx < cols - 1; cx++) if (inside(cx, cy)) { const a = vid(cx, cy), b = vid(cx + 1, cy), c = vid(cx, cy + 1), d = vid(cx + 1, cy + 1); T.push(a, b, d, a, d, c); }
      const n = V.length / 2, nb = Array.from({ length: n }, () => []);
      for (let i = 0; i < T.length; i += 3) for (const [p, q] of [[T[i], T[i + 1]], [T[i + 1], T[i + 2]], [T[i], T[i + 2]]]) { if (!nb[p].includes(q)) nb[p].push(q); if (!nb[q].includes(p)) nb[q].push(p); }
      const segDist = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? B.clamp(((px - a[0]) * vx + (py - a[1]) * vy) / L, 0, 1) : 0; return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };
      // the distance from each bone to each point, walked along the grid
      const D = bones.map((b) => {
        const d = new Float32Array(n).fill(Infinity), r = b.r || 0;
        for (let i = 0; i < n; i++) { const e = segDist(V[2 * i], V[2 * i + 1], b.a, b.b); if (e <= r + step * 1.2) d[i] = Math.max(0, e - r); }
        // ponytail: repeated sweeps instead of a heap, fine for a few hundred points
        for (let changed = true; changed;) { changed = false; for (let i = 0; i < n; i++) { if (d[i] === Infinity) continue; for (const j of nb[i]) { const w = d[i] + Math.hypot(V[2 * j] - V[2 * i], V[2 * j + 1] - V[2 * i + 1]); if (w < d[j] - 1e-3) { d[j] = w; changed = true; } } } }
        return d;
      });
      const K = Math.min(4, bones.length), idx = new Uint8Array(n * K), wt = new Float32Array(n * K);
      for (let i = 0; i < n; i++) {
        const cand = bones.map((b, j) => [j, Math.exp(-((D[j][i] / (sigma * (b.reach || 1))) ** 2)), D[j][i]]).sort((p, q) => q[1] - p[1] || p[2] - q[2]);
        let sum = 0; for (let q = 0; q < K; q++) sum += cand[q][1];
        if (sum < 1e-9) { cand[0][1] = 1; sum = 1; }   // far from everything: it follows the closest bone
        for (let q = 0; q < K; q++) { idx[i * K + q] = cand[q][0]; wt[i * K + q] = cand[q][1] / sum; }
      }
      // what is in front is drawn last
      const top = (i) => bones[idx[i * K]].layer || 0, tl = (t) => { const l = [top(T[3 * t]), top(T[3 * t + 1]), top(T[3 * t + 2])]; return l.includes(2) ? 2 : l.every((v) => v === 0) ? 0 : 1; };
      const order = [...Array(T.length / 3).keys()].sort((a, b) => tl(a) - tl(b));
      this.T = new Uint16Array(order.flatMap((t) => [T[3 * t], T[3 * t + 1], T[3 * t + 2]]));
      this.V = new Float32Array(V); this.src = new Float32Array(V.map((v, i) => (i % 2 ? ty(v) : tx(v)))); this.pos = new Float32Array(V.length);
      this.idx = idx; this.wt = wt; this.K = K; this.img = sp.c; this.dpr = dpr;
      this.len = bones.map((b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1])); this.ang = bones.map((b) => Math.atan2(b.b[1] - b.a[1], b.b[0] - b.a[0]));
      this.inv = bones.map((b, i) => { const c = Math.cos(this.ang[i]), s = Math.sin(this.ang[i]); return [c, -s, s, c, -(c * b.a[0] + s * b.a[1]), -(-s * b.a[0] + c * b.a[1])]; });   // the inverse of "put at a, turned toward b"
    }
    // M = where each bone is now: [a, b, c, d, e, f] taking the bone's own space (x along it, in pose units) to the screen
    draw(ctx, M) {
      const { V, T, src, pos, idx, wt, K, img } = this, n = V.length / 2;
      const S = M.map((m, b) => { const q = this.inv[b]; return [m[0] * q[0] + m[2] * q[1], m[1] * q[0] + m[3] * q[1], m[0] * q[2] + m[2] * q[3], m[1] * q[2] + m[3] * q[3], m[0] * q[4] + m[2] * q[5] + m[4], m[1] * q[4] + m[3] * q[5] + m[5]]; });
      for (let i = 0; i < n; i++) {
        const x = V[2 * i], y = V[2 * i + 1]; let ox = 0, oy = 0;
        for (let q = 0; q < K; q++) { const w = wt[i * K + q]; if (!w) continue; const m = S[idx[i * K + q]]; ox += w * (m[0] * x + m[2] * y + m[4]); oy += w * (m[1] * x + m[3] * y + m[5]); }
        pos[2 * i] = ox; pos[2 * i + 1] = oy;
      }
      // each triangle of the grid takes its piece of the drawing with it (a hair wider, so no line shows between two)
      for (let t = 0; t < T.length; t += 3) {
        const i0 = 2 * T[t], i1 = 2 * T[t + 1], i2 = 2 * T[t + 2];
        const x0 = src[i0], y0 = src[i0 + 1], x1 = src[i1], y1 = src[i1 + 1], x2 = src[i2], y2 = src[i2 + 1];
        const u0 = pos[i0], v0 = pos[i0 + 1], u1 = pos[i1], v1 = pos[i1 + 1], u2 = pos[i2], v2 = pos[i2 + 1];
        const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det, c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
        const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det, d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
        const cx = (u0 + u1 + u2) / 3, cy = (v0 + v1 + v2) / 3, grow = (u, v) => { const l = Math.hypot(u - cx, v - cy) || 1; return [u + (u - cx) / l * 0.9, v + (v - cy) / l * 0.9]; };
        ctx.save(); ctx.beginPath(); ctx.moveTo(...grow(u0, v0)); ctx.lineTo(...grow(u1, v1)); ctx.lineTo(...grow(u2, v2)); ctx.closePath(); ctx.clip();
        ctx.transform(a, b, c, d, u0 - a * x0 - c * y0, v0 - b * x0 - d * y0);
        const sx = Math.max(0, Math.min(x0, x1, x2) - 2), sy = Math.max(0, Math.min(y0, y1, y2) - 2), sw = Math.min(img.width, Math.max(x0, x1, x2) + 2) - sx, sh = Math.min(img.height, Math.max(y0, y1, y2) + 2) - sy;
        ctx.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh); ctx.restore();
      }
    }
  };

  // ---------- floating words, hearts, notes (shared "speech") ----------
  B.Floaters = class {
    constructor() { this.list = []; }
    add(f) { this.list.push(Object.assign({ age: 0, life: 1.6, vx: 0, vy: -26, rot: 0, vr: 0, scale: 1, sway: 0, ph: Math.random() * 6 }, f)); }
    step(dt) {
      for (const f of this.list) { f.age += dt; f.x += f.vx * dt + Math.cos(f.age * 4 + f.ph) * f.sway * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
      this.list = this.list.filter((f) => f.age < f.life);
    }
    draw(ctx) {
      for (const f of this.list) {
        const t = f.age / f.life, a = Math.min(1, f.age / 0.12) * (t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1);
        const s = f.scale * (0.6 + 0.4 * B.back(Math.min(1, f.age / 0.25)));
        ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(s, s);
        if (f.kind === 'heart') B.heart(ctx, 0, 0, f.size || 12, f.color || '#ff3b5c');
        else if (f.kind === 'note') B.drawNote(ctx, f.glyph || 0, f.size || 14, f.color || '#222');
        else {
          ctx.font = `${f.weight || 700} ${f.size || 13}px ${B.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          if (f.outline) { ctx.lineWidth = 3; ctx.strokeStyle = f.outline; ctx.lineJoin = 'round'; ctx.strokeText(f.text, 0, 0); }
          ctx.fillStyle = f.color || '#e00'; ctx.fillText(f.text, 0, 0);
        }
        ctx.restore();
      }
    }
  };
  B.FONT = '-apple-system, "SF Pro Rounded", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
  // music notes drawn as shapes (no font needed): 0 eighth note, 1 two beamed notes, 2 quarter note
  B.drawNote = (ctx, kind, size, color) => {
    const k = size / 16;
    ctx.save(); ctx.scale(k, k); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
    const head = (x, y) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.45); B.ellipse(ctx, 0, 0, 4.2, 3, 0); ctx.fill(); ctx.restore(); };
    if (kind === 1) {
      head(-4.5, 6); head(5.5, 4);
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-1, 5.5); ctx.lineTo(-1, -9); ctx.moveTo(9, 3.5); ctx.lineTo(9, -11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.8, -9); ctx.lineTo(9.8, -11); ctx.lineTo(9.8, -7.6); ctx.lineTo(-1.8, -5.6); ctx.closePath(); ctx.fill();
    } else {
      head(0, 5);
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(3.5, 4.5); ctx.lineTo(3.5, -11); ctx.stroke();
      if (kind === 0) { ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(3.5, -11); ctx.bezierCurveTo(5, -6, 11, -6, 8.5, 1); ctx.stroke(); }
    }
    ctx.restore();
  };

  // ---------- sound: made by the code, or a recording when sounds.js gives one for that name ----------
  B.audio = {
    on: true, ctx: null, defs: {}, bufs: {}, master: null, files: {},
    file(name, dataUrl) { this.files[name] = dataUrl; if (this.ctx) this.decode(name); },
    decode(name) {   // a recording replaces the made sound of the same name as soon as it is decoded
      const bin = atob(this.files[name].split(',')[1]), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      try { const p = this.ctx.decodeAudioData(bytes.buffer, (b) => { this.bufs[name] = b; }, () => {}); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    },
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
      for (const name in this.files) this.decode(name);
    },
    def(name, dur, fn) { this.defs[name] = { dur, fn }; },
    buf(name) {
      if (this.bufs[name]) return this.bufs[name];
      const d = this.defs[name]; if (!d || !this.ctx) return null;
      const sr = this.ctx.sampleRate, n = Math.floor(d.dur * sr), b = this.ctx.createBuffer(1, n, sr), data = b.getChannelData(0);
      const st = {};
      for (let i = 0; i < n; i++) data[i] = B.clamp(d.fn(i / sr, st), -1, 1);
      return (this.bufs[name] = b);
    },
    play(name, vol = 0.5, rate = 1, pan = 0) {
      if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
      const b = this.buf(name); if (!b) return;
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
      let node = g;
      if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = B.clamp(pan, -1, 1); g.connect(p); node = p; }
      s.connect(g); node.connect(this.master); s.start();
    },
  };
  // small sound building blocks
  B.snd = {
    env: (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d)),
    sine: (t, f) => Math.sin(TAU * f * t),
    chirp: (t, f0, f1, dur) => Math.sin(TAU * (f0 * t + ((f1 - f0) * t * t) / (2 * dur))),
    noise: (st, k = 0.2) => { st.lp = (st.lp || 0) + (Math.random() * 2 - 1 - (st.lp || 0)) * k; return st.lp; },
  };

  // ---------- skills, levels, editions ----------
  // An animal lists what it can do: static skills = [{ id, name, level }]. Level 1 = base, 2 = advanced,
  // 3 = prestige. The host says what is on: host.skills = ['id', ...] picks them one by one; without it, every
  // skill up to host.level (2 when nothing is said) is on, and all of them in the prestige edition.
  B.prestige = (host) => host.edition === 'prestige';
  B.can = (animal, id) => {
    const h = animal.host;
    if (h.skills) return h.skills.includes(id);
    const s = (animal.constructor.skills || []).find((k) => k.id === id);
    return !s || s.level <= (B.prestige(h) ? 3 : h.level || 2);
  };

  // ---------- running an animal ----------
  // host: { w, h, top, floor, dock: {x0, x1} | null, windows: [{id, x, y, w, h}] front to back,
  //         mouse: {x, y, inside}, setHit(rects), quit(), platform: 'mac' | 'win' | 'web', web: bool }
  B.mount = (canvas, host, Animal) => {
    const ctx = canvas.getContext('2d');
    const animal = new Animal(host);
    const m = { canvas, ctx, host, animal, last: 0, dpr: 1, running: true, visible: true };
    const size = () => {
      m.dpr = Math.min(3, Math.max(host.dpr || 1, window.devicePixelRatio || 1));   // the real sharpness of the screen
      canvas.width = Math.round(host.w * m.dpr); canvas.height = Math.round(host.h * m.dpr);
      canvas.style.width = host.w + 'px'; canvas.style.height = host.h + 'px';
    };
    size(); m.resize = () => { size(); animal.resize && animal.resize(); };
    // the pointer: clicks only reach the canvas where the host lets them through
    let lastDown = 0, downCount = 0, lastDownP = null;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.addEventListener('pointerdown', (e) => {
      B.audio.unlock();
      const p = pos(e), now = performance.now();
      downCount = now - lastDown < 380 && lastDownP && B.dist(p, lastDownP) < 8 ? downCount + 1 : 1;
      lastDown = now; lastDownP = p;
      host.mouse.x = p.x; host.mouse.y = p.y; host.mouse.inside = true;
      if (e.button === 2) { animal.rightClick && animal.rightClick(p, e); return; }
      animal.down && animal.down(p, e, downCount);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = pos(e); host.mouse.x = p.x; host.mouse.y = p.y; host.mouse.inside = true;
      animal.move && animal.move(p, e);
    });
    canvas.addEventListener('pointerup', (e) => { animal.up && animal.up(pos(e), e); });
    canvas.addEventListener('pointerleave', () => { if (host.web) host.mouse.inside = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    m.frame = (now) => {
      const dt = Math.min(0.05, m.last ? (now - m.last) / 1000 : 0.016); m.last = now;
      if (!m.running || !m.visible) return;
      animal.step(dt);
      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
      ctx.clearRect(0, 0, host.w, host.h);
      animal.draw(ctx);
      host.setHit && host.setHit(animal.hits ? animal.hits() : []);
    };
    B.mounted.push(m);
    return m;
  };
  B.mounted = [];
  // ---------- home and commands: the same for every animal, on a Mac and on Windows ----------
  // The bar = the menu bar on a Mac (top), the taskbar on Windows (bottom). Its free gap (after the menus of the app
  // in front, before the status icons) is where an animal lives. The host tells: top (the height of the menu bar),
  // menus (where the app menus end, or nothing), status (where the status icons start); Windows gives bar directly.
  B.homeGap = (host) => {
    if (host.bar) return host.bar;
    // without knowing where the menus end (no permission asked), home is the stretch just left of the status icons,
    // where app menus never reach
    const x1 = (host.status || host.w - 380) - 12, x0 = host.menus > 0 ? host.menus + 12 : Math.max(host.w * 0.45, x1 - 320);
    return x1 - x0 > 80 ? { x0, x1, y0: 0, y1: host.top } : { x0: Math.max(host.w * 0.45, x1 - 320), x1: host.w - 40, y0: 0, y1: host.top };
  };
  // the commands (the animal's own menu, or the host): quiet, calm, sleep, come, home, help, leave
  // the icon of an animal's house: cropped to what is drawn, scaled to the same height for every animal (px), as wide as
  // the drawing needs (a duck with its bill is wider than a monkey's face, never smaller)
  B.fitIcon = (src, px) => {
    const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return src.toDataURL('image/png');
    const pad = px * 0.04, k = (px - 2 * pad) / (y1 - y0 + 1), ow = Math.min(px * 2, Math.round((x1 - x0 + 1) * k + 2 * pad));
    const c = document.createElement('canvas'); c.width = ow; c.height = px;
    c.getContext('2d').drawImage(src, x0, y0, x1 - x0 + 1, y1 - y0 + 1, (ow - (x1 - x0 + 1) * k) / 2, pad, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k);
    return c.toDataURL('image/png');
  };
  B.cmd = (c) => { let st = null; for (const m of B.mounted) if (m.animal.command) st = m.animal.command(c); return st; };
  // clicks anywhere on the screen (the hosts watch them without blocking them): single, double, triple
  let gcT = 0, gcN = 0, gcP = null;
  B.screenClick = (x, y) => {
    const now = performance.now(), p = { x, y };
    gcN = now - gcT < 450 && gcP && B.dist(p, gcP) < 8 ? gcN + 1 : 1; gcT = now; gcP = p;
    for (const m of B.mounted) if (m.animal.globalClick) m.animal.globalClick(p, gcN);
  };
  const loop = (now) => { for (const m of B.mounted) m.frame(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  // a mouse that moves fast near something
  B.MouseWatch = class {
    constructor() { this.p = null; this.speed = 0; this.still = 0; }
    step(m, dt) {
      if (!m.inside) { this.p = null; this.speed = 0; this.still = 0; return; }
      const p = { x: m.x, y: m.y };
      if (this.p) { const v = B.dist(p, this.p) / Math.max(dt, 0.001); this.speed = this.speed * 0.75 + v * 0.25; }
      this.still = this.speed < 40 ? this.still + dt : 0;
      this.p = p;
    }
  };

  // the top edges an animal can stand on: the top of the screen (under the menu bar on a Mac), the floor
  // (the Dock or the taskbar), and the top edge of every window not hidden there by a window in front
  B.surfaces = (host) => {
    const s = [{ id: 'top', y: host.top, x0: 14, x1: host.w - 14, ceil: true }];
    const dock = host.dock;
    s.push({ id: 'floor', y: host.floor, x0: dock ? dock.x0 + 10 : 14, x1: dock ? dock.x1 - 10 : host.w - 14 });
    for (const w of host.windows || []) {
      if (w.y < host.top + 30 || w.w < 120) continue;
      s.push({ id: w.id, y: w.y, x0: Math.max(14, w.x + 12), x1: Math.min(host.w - 14, w.x + w.w - 12), win: w });
    }
    return s;
  };
  B.windowById = (host, id) => (host.windows || []).find((w) => w.id === id) || null;
  B.windowsInFront = (host, id) => { const out = []; for (const w of host.windows || []) { if (w.id === id) return out; out.push(w); } return out; };
  B.hiddenAt = (host, id, p) => B.windowsInFront(host, id).some((w) => p.x >= w.x - 2 && p.x <= w.x + w.w + 2 && p.y >= w.y - 4 && p.y <= w.y + w.h);
  // draws `fn` as if it were behind the windows in front of window `id` (they hide it)
  B.behind = (ctx, host, id, fn) => {
    const front = typeof id === 'number' || (typeof id === 'string' && id !== 'top' && id !== 'floor') ? B.windowsInFront(host, id) : [];
    if (!front.length) { fn(); return; }
    ctx.save();
    for (const w of front) {   // one clip per window in front: everything but that window (clips add up)
      ctx.beginPath(); ctx.rect(0, 0, host.w, host.h); ctx.rect(w.x + w.w, w.y, -w.w, w.h); ctx.clip('nonzero');
    }
    fn(); ctx.restore();
  };
})();
