// LE SINGE: a small capuchin hanging under the top edge of the screen (under the menu bar on a Mac).
// It travels hand over hand along the edge, its body swinging like a pendulum under the hand that holds. It
// rests hanging by two hands, scratches its head, watches the cursor, hangs upside down by its tail, eats a
// banana and throws the peel away (the peel lands on a window or on the floor: click it, it goes).
// Hold the mouse still on it: it hoots, happy. Click it: it screeches and swings away. Rush at it: it flees.
// Double click: quiet / sound again. Right click (apps): it leaves.
// Prestige: the golden lion tamarin, with a full turn around the edge now and then.
(function () {
  'use strict';
  const B = window.B, TAU = B.TAU, A = B.audio, S = B.snd;

  const hoot = (t, s0, f0, f1, d) => { const u = t - s0; if (u < 0 || u > d) return 0; const w = TAU * (f0 * u + ((f1 - f0) * u * u) / (2 * d)); return (Math.sin(w) + 0.45 * Math.sin(2 * w) + 0.2 * Math.sin(3 * w)) * Math.pow(Math.sin(Math.PI * u / d), 0.7) * 0.32; };
  A.def('monkey.hoot', 0.55, (t) => hoot(t, 0, 520, 760, 0.16) + hoot(t, 0.22, 560, 860, 0.18));
  A.def('monkey.screech', 0.5, (t) => { let v = 0; for (let i = 0; i < 5; i++) v += hoot(t, i * 0.09, 1300, 1900 - i * 80, 0.07); return v; });
  A.def('monkey.munch', 0.13, (t, st) => S.noise(st, 0.5) * Math.pow(Math.sin(Math.PI * t / 0.13), 2) * 0.6);
  A.def('monkey.grab', 0.05, (t, st) => S.noise(st, 0.2) * Math.sin(Math.PI * t / 0.05) * 0.7);
  A.def('monkey.plop', 0.12, (t) => S.chirp(t, 300, 140, 0.12) * Math.exp(-t * 26) * 0.7);
  A.def('monkey.peel', 0.22, (t, st) => S.noise(st, 0.7) * Math.pow(Math.sin(Math.PI * t / 0.22), 3) * 0.35);
  A.def('monkey.chirp', 0.2, (t) => hoot(t, 0, 900, 1300, 0.08) + hoot(t, 0.1, 1000, 1400, 0.08));
  A.def('monkey.laugh', 0.62, (t) => { let v = 0; for (let i = 0; i < 6; i++) v += hoot(t, i * 0.1, i % 2 ? 780 : 920, i % 2 ? 640 : 760, 0.075) * (1 - i * 0.1); return v; });   // hi-hi-hi
  A.def('monkey.ooh', 0.4, (t) => hoot(t, 0, 380, 760, 0.38));
  A.def('monkey.whee', 0.55, (t) => hoot(t, 0, 700, 1600, 0.52) * 0.9);
  A.def('monkey.ouch', 0.32, (t) => hoot(t, 0, 1250, 820, 0.12) + hoot(t, 0.15, 1150, 700, 0.15));
  A.def('monkey.thud', 0.22, (t, st) => (S.noise(st, 0.08) * 0.8 + Math.sin(TAU * 85 * t) * 0.7) * Math.exp(-t * 22));
  A.def('monkey.yawn', 0.95, (t) => hoot(t, 0, 520, 300, 0.9) * (1 + 0.15 * Math.sin(TAU * 7 * t)));
  A.def('monkey.snore', 0.9, (t, st) => S.noise(st, 0.03) * Math.pow(Math.sin(Math.PI * t / 0.9), 2) * 0.35);
  A.def('monkey.pop', 0.1, (t) => S.chirp(t, 420, 980, 0.1) * Math.exp(-t * 30) * 0.8);

  const BASE = { fur: '#6b4526', furL: '#93653a', furD: '#3f2814', face: '#f2dcc0', faceD: '#d8b892', pink: '#eaa08c', dark: '#1c120a', cap: '#2e1c0e', lip: '#8a5446', mouth: '#3a1517', teeth: '#fbf4e6', tongue: '#cf6872' };
  const PRESTIGE = { fur: '#f09a1c', furL: '#ffd070', furD: '#b9620a', face: '#4a3326', faceD: '#33221a', pink: '#8a5a48', dark: '#120b06', cap: '#ffc040', lip: '#2a1812', mouth: '#1c0b0a', teeth: '#f8efe0', tongue: '#b0525c' };
  const C = Object.assign({}, BASE);
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.min(255, Math.round(((n >> s) & 255) * k)).toString(16).padStart(2, '0')).join(''); };
  const mix = (h1, h2, t) => { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const V = (x, y) => ({ x, y }), add = (a, b) => V(a.x + b.x, a.y + b.y), sub = (a, b) => V(a.x - b.x, a.y - b.y), mul = (a, k) => V(a.x * k, a.y * k);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return V(a.x / l, a.y / l); };
  const perp = (a) => V(-a.y, a.x), dot = (a, b) => a.x * b.x + a.y * b.y, mid = (a, b) => V((a.x + b.x) / 2, (a.y + b.y) / 2);
  const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const LIGHT = norm(V(-0.55, -0.85));
  // two-bone IK with a pole: the joint goes to the side of `pole`, so a limb never bends the wrong way
  const ikPole = (a, t, l1, l2, pole) => {
    const r1 = B.ik(a, t, l1, l2, 1), r2 = B.ik(a, t, l1, l2, -1);
    return dist(r1.knee, pole) < dist(r2.knee, pole) ? r1 : r2;
  };   // toward the light: top left
  // a smooth closed outline through points
  const path = (ctx, P) => { const n = P.length; ctx.beginPath(); let m = mid(P[n - 1], P[0]); ctx.moveTo(m.x, m.y); for (let i = 0; i < n; i++) { const p = P[i]; m = mid(p, P[(i + 1) % n]); ctx.quadraticCurveTo(p.x, p.y, m.x, m.y); } ctx.closePath(); };
  // a smooth line through points (Catmull-Rom), n samples per span
  const spline = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(V(0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3))); } }
    out.push(pts[pts.length - 1]); return out; };
  const keyed = (keys, u) => { if (u <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [u0, v0] = keys[i - 1], [u1, v1] = keys[i]; return v0 + (v1 - v0) * B.smooth((u - u0) / (u1 - u0)); } return keys[keys.length - 1][1]; };
  // ONE outline round a limb: a smooth line through its joints, a width each side along it, round ends
  const limbShape = (pts, widths, n = 6) => {
    const c = spline(pts, n), N = c.length, L = [], R = []; let acc = 0; const cum = [0]; for (let i = 1; i < N; i++) { acc += dist(c[i], c[i - 1]); cum.push(acc); }
    for (let i = 0; i < N; i++) { const t = norm(sub(c[Math.min(N - 1, i + 1)], c[Math.max(0, i - 1)])), nn = perp(t), [wl, wr] = widths(cum[i] / (acc || 1)); L.push(add(c[i], mul(nn, wl))); R.push(sub(c[i], mul(nn, wr))); }
    const cap = (p, t, r, sg) => { const o = []; for (let k = 1; k < 6; k++) { const g = (k / 6) * Math.PI; o.push(add(p, add(mul(perp(t), Math.cos(g) * r * sg), mul(t, Math.sin(g) * r * sg)))); } return o; };
    const t0 = norm(sub(c[1], c[0])), t1 = norm(sub(c[N - 1], c[N - 2])), w0 = widths(0), w1 = widths(1);
    return { outline: [...L, ...cap(c[N - 1], t1, (w1[0] + w1[1]) / 2, 1), ...R.reverse(), ...cap(c[0], t0, (w0[0] + w0[1]) / 2, -1)], center: c };
  };

  const L = 17, REACH = 26, TORSO = 15, GRIP = 13, STEP = 16;   // edge to shoulders, hand to hand, shoulders to hips (monkey units)

  class Monkey {
    static title = 'Singe';
    static skills = [
      { id: 'swing', name: 'Avancer de main en main', level: 1 }, { id: 'scratch', name: 'Se gratter la tête', level: 1 },
      { id: 'pet', name: 'Caresses', level: 1 }, { id: 'tail', name: 'Se pendre par la queue', level: 2 },
      { id: 'banana', name: 'Manger une banane', level: 2 }, { id: 'leap', name: "Sauter d'une prise à l'autre", level: 2 },
      { id: 'wave', name: 'Faire coucou', level: 1 }, { id: 'turn', name: 'Balancier', level: 3 }, { id: 'salto', name: 'Saut périlleux', level: 3 },
    ];
    constructor(host) {
      this.host = host;
      Object.assign(C, BASE, B.prestige(host) ? PRESTIGE : {});
      this.F = this.Fbig = host.web ? 1.5 : 1.4;
      this.fl = new B.Floaters(); this.mw = new B.MouseWatch();
      this.t = 0; this.muted = false;
      this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !']; this.tipT = -1.2; this.bubble = null;
      this.plan = null; this.calm = !!host.calm; this.asleep = false; this.out = false;
      this.bar = this.homeBar(); this.F = this.homeF(); this.gx = (this.bar.x0 + this.bar.x1) / 2;   // home: the middle of the free gap of the bar
      this.mode = 'hang'; this.wait = 2;   // hang, go, tail, eat, turn
      this.dir = 1; this.left = 0; this.p = 0; this.fast = false; this.hand = 0;   // travelling: swings left to do, progress of this one, which hand holds (0 left, 1 right)
      this.sway = { x: 0, v: 0 }; this.lag = { x: 0, v: 0 }; this.scratch = 0; this.happy = 0; this.petT = 0; this.petCool = 0;
      this.blink = 0; this.blinkIn = 2; this.look = { x: 0, y: 0 }; this.mouth = 0; this.inv = 0; this.turn = 0; this.bites = 0; this.biteT = 0;
      this.peels = [];
      this.ov = [null, null]; this.shift = 0; this.task = null; this.banana = null; this.mouthKind = 'smile'; this.cheek = 0; this.chew = 0; this.squint = 0; this.scratching = -1;
      this.pose = this.solve();
    }
    get Y() { return this.bar ? this.bar.y : this.host.top; }

    // ================= home, and going out
    // Home = the free gap of the bar (B.homeGap: after the app menus, before the status icons). 'in': it lives INSIDE
    // the bar, shrunk to its height, hanging from the top of the screen; 'under': normal size, hanging from the
    // bottom edge of the bar. A triple click calls it out: it jumps there (growing on the way) and lives on the edge
    // above the click (a window, or the bar) until it is sent home.
    homeBar() {
      const g = B.homeGap(this.host), G = GRIP * this.Fbig;
      return { id: 'home', y: g.y1, x0: g.x0 + G + 2, x1: Math.max(g.x0 + G + 3, g.x1 - G - 2) };
    }
    homeF() { return this.Fbig; }   // one size everywhere: it never shrinks or grows
    // the edges it can live on when it is out: the top edge of every window (where no window in front covers it), and
    // the bottom edge of the menu bar
    outBars() {
      const h = this.host, ws = h.windows || [], G = GRIP * this.Fbig, out = [{ id: 'menu', y: h.top, x0: 24 + G, x1: h.w - 24 - G }];
      ws.forEach((w, i) => {
        if (w.y < h.top + 34 || w.y > h.h - 150 || w.w < 150) return;
        let segs = [[w.x + 16 + G, w.x + w.w - 16 - G]];
        for (let j = 0; j < i; j++) {
          const f = ws[j]; if (!(f.y <= w.y + 4 && f.y + f.h >= w.y - 2)) continue;
          const a = f.x - 22 - G, b = f.x + f.w + 22 + G;
          segs = segs.flatMap(([p, q]) => (b <= p || a >= q) ? [[p, q]] : [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([u, v]) => v - u > 0));
        }
        for (const [p, q] of segs) if (q - p > 50) out.push({ id: w.id, y: w.y, x0: p, x1: q, win: { x: w.x, y: w.y, w: w.w, h: w.h } });
      });
      return out;
    }
    segOf(id, x) { return this.outBars().find((b) => b.id === id && x >= b.x0 - 3 && x <= b.x1 + 3) || null; }
    // a triple click (or "Viens ici"): it comes out to the edge above that point
    callOut(px, py) {
      if (this.calm) { this.play('monkey.chirp', 0.25, 1.2); this.mouthKind = 'hoot'; this.mouth = 0.4; return; }   // calm: it stays home, it only answers
      if (this.hidden) { this.comeOut(); return; }
      if (this.acro && this.acro.kind === 'nest') this.wake();
      this.wantNest = false;
      const all = this.outBars(), above = all.filter((b) => px >= b.x0 - 30 && px <= b.x1 + 30 && b.y <= py - 6);
      const t = above.length ? above.reduce((p, c) => (c.y > p.y ? c : p)) : all[0];
      this.pending = { bar: t, x: B.clamp(px, t.x0, t.x1), F: this.Fbig, out: true }; this.cutIn();
      this.play('monkey.chirp', 0.3, 1.1); this.mouthKind = 'hoot'; this.mouth = 0.5;
      if (this.mode === 'hang') this.wait = 0;
    }
    goHome() {
      if (!this.out) return;
      const hb = this.homeBar();
      this.pending = { bar: hb, x: B.clamp(this.gx, hb.x0, hb.x1), F: this.homeF(), out: false }; this.cutIn();
      if (this.mode === 'hang') this.wait = 0;
    }
    // everything it holds moves with the window it lives on
    shiftAll(dx, dy) {
      const mv = (p) => { if (p) { p.x += dx; p.y += dy; } };
      this.gx += dx; if (this.lx != null) this.lx += dx; if (this.tx != null) this.tx += dx;
      for (const o of this.ov) if (o) { mv(o.from); mv(o.p); }
      if (this.rope) for (const n of this.rope) { n.x += dx; n.px += dx; n.y += dy; n.py += dy; }
      const a = this.acro;
      if (a && a.kind !== 'leap' && a.kind !== 'fall') { mv(a.H); mv(a.H0); mv(a.Hs); if (a.grips) a.grips = a.grips.map((g) => g + dx); if (a.mx != null) a.mx += dx; }
      if (this.hp) for (const q of this.hp) mv(q.p);
      if (this.fp) for (const q of this.fp) mv(q.p);
    }
    // each frame: home follows the gap (it changes with the app in front); out on a window, it moves with the window,
    // and falls if the window goes away or another one covers its grip
    watchBar() {
      const b = this.bar; if (!b || (this.acro && (this.acro.kind === 'fall' || this.acro.kind === 'held' || this.acro.ph === 'fly'))) return;
      if (b.id === 'home') {
        const hb = this.homeBar(); Object.assign(b, { y: hb.y, x0: hb.x0, x1: hb.x1 });
        if (this.mode === 'hang' && (this.gx < b.x0 - 4 || this.gx > b.x1 + 4)) this.travel(B.clamp(this.gx, b.x0 + 4, b.x1 - 4), false);
        return;
      }
      if (b.id === 'menu') { b.y = this.host.top; return; }
      const w = (this.host.windows || []).find((q) => q.id === b.id);
      if (!w) return this.startFall();
      const dx = w.x - b.win.x, dy = w.y - b.win.y;
      if (dx || dy) { this.shiftAll(dx, dy); b.win = { x: w.x, y: w.y, w: w.w, h: w.h }; b.y = w.y; this.sway.v -= B.clamp(dx, -40, 40) * 0.06; this.lag.v -= B.clamp(dx, -40, 40) * 0.08; if (Math.abs(dx) + Math.abs(dy) > 12 && !(this.shookT > 0)) { this.shookT = 1.5; this.play('monkey.ooh', 0.3, 1.25); this.mouthKind = 'hoot'; this.mouth = 0.6; } }
      const seg = this.segOf(b.id, this.gx);
      if (!seg) {
        const ws = this.host.windows || [], f = ws.find((q) => q.id !== b.id && q.x < this.gx && q.x + q.w > this.gx && q.y <= b.y + 4 && q.y + q.h >= b.y);
        const fb = f && this.segOf(f.id, B.clamp(this.gx, f.x + 40, f.x + f.w - 40));
        if (fb && b.y - fb.y < 300 && b.y - fb.y > -40) { this.bar = { ...b, x0: this.gx - 1, x1: this.gx + 1 }; this.acro = null; this.mode = 'hang'; this.startLeapTo(fb, B.clamp(this.gx, fb.x0, fb.x1), this.Fbig, true); return; }
        return this.startFall();
      }
      b.x0 = seg.x0; b.x1 = seg.x1;
    }
    // a jump on a real arc from where it hangs to a grip on any edge, growing or shrinking on the way
    ballistic(S0, S1) {
      const F = Math.max(this.F, 0.5), dy = S1.y - S0.y, r = Math.max(7 * F, -dy + 5 * F), d = Math.abs(S1.x - S0.x);
      const T = B.clamp(0.34 + d / 1000 + Math.abs(dy) / 1300, 0.34, 1.0), k = Math.sqrt(2 * r);
      const u = (k * T + Math.sqrt(Math.max(0, k * k * T * T + 2 * T * T * dy))) / (T * T);
      return { S0, S1, T, g: u * u, vx: (S1.x - S0.x) / T, vy: -k * u };
    }
    startLeapTo(bar, x, F1, out) {
      if (this.acro) return false;
      const dx = x - this.gx, dir = Math.abs(dx) > 20 ? Math.sign(dx) : (B.chance(0.5) ? 1 : -1), far = Math.abs(dx) > 70 || Math.abs(bar.y - this.Y) > 30;
      const salto = B.can(this, 'salto') && far && B.chance(0.45);
      this.beginAcro({ kind: 'leap', ph: 'wind', s: dir, dir, to: x, toBar: bar, toId: bar.id, toY: bar.y, salto, th: 0, thV: 0, mx: this.gx, F0: this.F, F1: F1 == null ? this.F : F1, goOut: out, quick: bar.id !== this.bar.id || !!this.wantIn || !!this.climbHome });
      return true;
    }
    sendIcon() { if (this.host.setIcon) this.host.setIcon(this.iconPNG()); }
    // its face as a small picture: eyes open or shut, hands over the mouth ("not a word")
    faceIcon(ctx, cx, cy, px, o = {}) {
      const keep = [this.F, this.look, this.blink, this.mouth, this.happy, this.headDown, this.mouthKind, this.cheek];
      this.F = px / 21; this.look = { x: 0, y: 0 }; this.blink = 0; this.mouth = 0; this.mouthKind = 'smile'; this.cheek = 0; this.happy = o.shut ? 1 : 0.2; this.headDown = 0;
      try { this.drawHead(ctx, { x: cx, y: cy }, 0); } catch (e) {}
      if (o.hands) {   // both hands over the mouth
        ctx.save(); ctx.translate(cx, cy); ctx.scale(this.F, this.F);
        for (const s of [-1, 1]) {
          ctx.save(); ctx.translate(s * 1.7, 4.6); ctx.rotate(-s * 0.35);
          B.fillEllipse(ctx, 0, 0, 2.5, 2.0, shade(C.fur, 0.75)); B.fillEllipse(ctx, 0, -0.2, 2.0, 1.55, B.rad(ctx, -0.5, -0.6, 0.2, 2.2, [[0, C.furL], [1, C.fur]]));
          ctx.strokeStyle = rgba(C.furD, 0.6); ctx.lineWidth = 0.22; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 0.6, -1.3); ctx.lineTo(k * 0.7, 0.6); ctx.stroke(); }
          ctx.restore();
        }
        ctx.restore();
      }
      [this.F, this.look, this.blink, this.mouth, this.happy, this.headDown, this.mouthKind, this.cheek] = keep;
    }
    drawPict(ctx, kind, cx, cy, r, on) {
      ctx.save();
      if (kind === 'house') {   // a small wooden hut with a roof of leaves
        const w = r * 1.05, h = r * 0.7, y0 = cy + r * 0.05;
        ctx.fillStyle = B.lin(ctx, cx - w / 2, 0, cx + w / 2, 0, [[0, '#a26a3a'], [1, '#7a4a24']]); ctx.fillRect(cx - w / 2, y0, w, h);
        ctx.strokeStyle = 'rgba(60,30,10,0.45)'; ctx.lineWidth = r * 0.04; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - w / 2, y0 + h * i / 4); ctx.lineTo(cx + w / 2, y0 + h * i / 4); ctx.stroke(); }
        ctx.fillStyle = '#3b230f'; ctx.beginPath(); ctx.moveTo(cx - r * 0.16, y0 + h); ctx.lineTo(cx - r * 0.16, y0 + h * 0.4); ctx.quadraticCurveTo(cx, y0 + h * 0.18, cx + r * 0.16, y0 + h * 0.4); ctx.lineTo(cx + r * 0.16, y0 + h); ctx.fill();
        for (let i = 0; i < 7; i++) { const t = i / 6, x = cx - w * 0.78 + t * w * 1.56, y = y0 + 1 - Math.sin(t * Math.PI) * r * 0.62; ctx.fillStyle = i % 2 ? '#6d9a3e' : '#4f7f2c'; B.ellipse(ctx, x, y, r * 0.3, r * 0.15, (t - 0.5) * 1.4); ctx.fill(); }
        B.fillEllipse(ctx, cx, y0 - r * 0.52, r * 0.22, r * 0.12, '#86b04f');
      } else if (kind === 'sleep' || kind === 'wake') {
        this.faceIcon(ctx, cx - r * 0.1, cy + r * 0.08, r * 1.5, { shut: kind === 'sleep' });
        if (kind === 'sleep') {   // a crescent moon
          ctx.fillStyle = '#f3c84a'; ctx.beginPath(); ctx.arc(cx + r * 0.55, cy - r * 0.5, r * 0.3, 0, TAU); ctx.arc(cx + r * 0.67, cy - r * 0.6, r * 0.26, 0, TAU, true); ctx.fill('evenodd');
        } else { ctx.fillStyle = '#f3b93a'; B.fillCircle(ctx, cx + r * 0.55, cy - r * 0.5, r * 0.18, '#f3b93a'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.strokeStyle = '#f3b93a'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.moveTo(cx + r * 0.55 + Math.cos(a) * r * 0.25, cy - r * 0.5 + Math.sin(a) * r * 0.25); ctx.lineTo(cx + r * 0.55 + Math.cos(a) * r * 0.36, cy - r * 0.5 + Math.sin(a) * r * 0.36); ctx.stroke(); } }
      } else if (kind === 'quiet') {
        this.faceIcon(ctx, cx, cy + r * 0.05, r * 1.55, { hands: true });
        if (!on) { ctx.strokeStyle = '#6b4526'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round'; for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(cx + r * 0.62, cy - r * 0.1, r * (0.16 + i * 0.16), -0.7, 0.7); ctx.stroke(); } }   // still sound: little waves
      } else if (kind === 'calm') {
        this.faceIcon(ctx, cx, cy + r * 0.05, r * 1.55, { shut: true });
        ctx.strokeStyle = 'rgba(107,69,38,0.7)'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * r * 0.62, cy - r * 0.42); ctx.quadraticCurveTo(cx + s * r * 0.72, cy - r * 0.55, cx + s * r * 0.82, cy - r * 0.42); ctx.stroke(); }
      } else if (kind === 'help') {
        this.faceIcon(ctx, cx - r * 0.12, cy + r * 0.08, r * 1.45);
        ctx.font = `800 ${Math.round(r * 0.8)}px ${B.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#fbf1dd'; ctx.strokeText('?', cx + r * 0.58, cy - r * 0.42); ctx.fillStyle = '#6b4526'; ctx.fillText('?', cx + r * 0.58, cy - r * 0.42);
      } else if (kind === 'leave') {   // its open hand waving goodbye
        ctx.translate(cx, cy + r * 0.12); ctx.rotate(-0.25); const k = r / 6;
        B.fillEllipse(ctx, 0, k * 1.2, k * 2.4, k * 2.3, shade(C.fur, 0.75)); B.fillEllipse(ctx, 0, k * 1.2, k * 1.85, k * 1.8, B.rad(ctx, -k * 0.4, k, 0.2, k * 2, [[0, mix(C.face, '#ffffff', 0.2)], [1, C.faceD]]));
        for (let i = 0; i < 4; i++) { const x = -k * 1.5 + i * k, l = (i === 0 || i === 3 ? 2.4 : 2.9) * k; ctx.strokeStyle = shade(C.fur, 0.75); ctx.lineWidth = k * 1.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, -k * 0.2); ctx.lineTo(x * 1.12, -k * 0.2 - l); ctx.stroke(); ctx.strokeStyle = C.faceD; ctx.lineWidth = k * 0.62; ctx.beginPath(); ctx.moveTo(x, -k * 0.2); ctx.lineTo(x * 1.12, -k * 0.2 - l); ctx.stroke(); }
        ctx.strokeStyle = shade(C.fur, 0.75); ctx.lineWidth = k * 1.1; ctx.beginPath(); ctx.moveTo(k * 1.8, k * 1.6); ctx.lineTo(k * 3.1, k * 0.2); ctx.stroke(); ctx.strokeStyle = C.faceD; ctx.lineWidth = k * 0.65; ctx.beginPath(); ctx.moveTo(k * 1.8, k * 1.6); ctx.lineTo(k * 3.1, k * 0.2); ctx.stroke();
      }
      ctx.restore();
    }
    // the icon of its house: its face; quiet = its hands on its mouth; in bed = eyes shut
    iconPNG(px = 44) {
      const c = document.createElement('canvas'); c.width = c.height = px * 3; const x = c.getContext('2d');
      this.faceIcon(x, px * 1.5, px * 1.5, px * 2.2, { hands: this.muted, shut: !!(this.acro && this.acro.kind === 'nest') });
      return B.fitIcon(c, px);
    }
    // ================= climbing back up: one jump at a time to the highest edge in reach, until the menu bar
    nextHop(from) {
      const F = this.Fbig, hx = this.houseX(), cands = this.outBars().concat([this.homeBar()]).filter((b) => b.y < from.y - L * F - 12);
      let best = null, bs = -1e9;
      for (const b of cands) {
        const x = B.clamp(B.lerp(from.x, hx, 0.35), b.x0, b.x1), dy = from.y - L * F - b.y, dx = Math.abs(x - from.x);
        if (dy > 320 || dx > 340) continue;
        const sc = -b.y - dx * 0.4;   // higher is better, near is better
        if (sc > bs) { bs = sc; best = { b, x }; }
      }
      if (best) return best;
      const hb = this.homeBar(); return { b: hb, x: B.clamp(from.x, hb.x0, hb.x1) };   // nothing in between: straight to the bar
    }
    // a jump from a point in the air (a bounce off the bottom of the screen) to the next edge up
    hopFrom(S, v) {
      const n = this.nextHop(S), F1 = this.Fbig, S1 = { x: n.x, y: n.b.y + L * F1 };
      this.beginAcro({ kind: 'leap', ph: 'fly', s: 1, dir: Math.sign(n.x - S.x) || 1, to: n.x, toId: n.b.id, toY: n.b.y, toBar: n.b, F0: this.F, F1, goOut: n.b.id !== 'home', salto: false, hold: [false, false] });
      this.acro.fly = Object.assign(this.ballistic(S, S1), { phi0: 0 }); this.play('monkey.hoot', 0.35, 1.3);
    }

    // ================= its house: an icon in the menu bar (drawn by this same code: its own face)
    // "house" (a click on the icon): out -> it goes to the bar under the icon, climbs in and is gone; in -> it comes out
    // of the icon and drops down to hang under the bar. Hidden, it takes no click and draws nothing.
    houseX() { return this.host.house > 0 ? this.host.house : this.homeBar().x1; }
    toggleHouse() { if (this.hidden || (this.acro && this.acro.kind === 'house' && this.acro.ph === 'in')) this.comeOut(); else this.goIn(); }
    goIn() {
      this.wantIn = true; this.wantNest = false; this.cutIn();
      if (this.acro && (this.acro.kind === 'nest')) { this.acro = null; this.F = this.Fbig; this.headDown = 0; this.mode = 'hang'; }
      this.asleep = false;
      if (this.mode === 'hang') this.wait = 0;
    }
    stepIn() {   // called from next(): first to the bar under the icon, then in
      const hx = this.houseX(), edge = { id: 'menu', y: this.host.top, x0: 30, x1: this.host.w - 30 };
      if (this.bar.id !== 'menu' && this.bar.id !== 'home' || Math.abs(this.bar.y - this.host.top) > 2) { this.startLeapTo(edge, hx, this.Fbig, false); return; }
      this.bar = { ...edge };
      const dx = hx - this.gx;
      if (Math.abs(dx) > 60) { this.startLeapTo(this.bar, hx, this.Fbig, false); return; }   // one jump straight under its house
      if (Math.abs(dx) > STEP * this.F) { this.travel(hx, true); return; }
      this.wantIn = false;
      this.beginAcro({ kind: 'house', ph: 'climb', s: 1, x: hx }); setTimeout(() => this.play('monkey.pop', 0.35, 1), 650);
      this.play('monkey.chirp', 0.3, 1.2);
    }
    comeOut() {
      this.wantIn = false;
      if (!this.hidden) { if (this.acro && this.acro.kind === 'house') { this.acro.ph = 'out'; this.acro.t = 0; } return; }
      this.hidden = false; this.bar = { id: 'menu', y: this.host.top, x0: 30, x1: this.host.w - 30 }; this.gx = this.houseX(); this.mode = 'hang'; this.out = false;
      this.beginAcro({ kind: 'house', ph: 'out', s: 1, x: this.gx }); this.play('monkey.pop', 0.35, 1.2);
      this.play('monkey.hoot', 0.35, 1.2); this.mouthKind = 'hoot'; this.mouth = 0.7;
    }

    // ================= its bed in the bar
    // Dodo: it climbs up INTO the free gap of the menu bar (hands on the edge, it pulls itself up), curls into a ball
    // (knees to the chest, arms round the knees, head down), yawns and sleeps; only its tail hangs out of the bar.
    // Curled up it takes little room: it gets a little smaller, slowly, as it curls. Woken (a click on it, a triple
    // click, its menu): it stretches, uncurls, drops back down and hangs from the bar again.
    nestF() { return Math.min(this.Fbig, Math.max(0.5, (this.host.top - 1) / 27)); }   // the ball (head to feet ~27 units) fits the height of the bar
    startNest() {
      if (this.acro) return;
      if (this.out || this.bar.id !== 'home') { this.wantNest = true; this.goHome(); return; }
      this.beginAcro({ kind: 'nest', ph: 'climb', s: 1, x: B.clamp(this.gx, this.bar.x0, this.bar.x1), F0: this.F, T: TORSO, headUp: 2.6 }); setTimeout(() => this.sendIcon(), 50);
      this.play('monkey.hoot', 0.25, 0.85);
    }
    wake() {
      const a = this.acro; if (!a || a.kind !== 'nest' || a.ph === 'stretch' || a.ph === 'drop') return;
      a.ph = 'stretch'; a.t = 0; this.asleep = false; this.mouthKind = 'hoot'; this.mouth = 0.9; this.play('monkey.chirp', 0.3, 0.9);
    }

    // it falls: arms up, it catches the first edge that passes under its hands; nothing: it jumps back home
    startFall() {
      if (this.acro && this.acro.kind === 'fall') return;
      this.acro = null;
      this.beginAcro({ kind: 'fall', ph: 'fall', s: 1, S0: { ...this.pose.S }, v: { x: 0, y: 0 }, hold: [false, false], fromId: this.bar.id });
      this.mouthKind = 'screech'; this.mouth = 0.8; this.play('monkey.screech', 0.4, 1.15);
    }
    // the same commands for every animal (from the icon in the menu bar, or the tray on Windows)
    command(c) {
      if (c === 'quiet') { setTimeout(() => this.sendIcon(), 0); }
      if (c === 'quiet') { this.muted = !this.muted; this.fl.add({ text: this.muted ? 'chut' : '♪', x: this.pos.x, y: this.pos.y - 30, color: C.furD, size: 13 }); }
      else if (c === 'calm') { this.calm = !this.calm; if (this.calm) this.goHome(); }
      else if (c === 'sleep') { if (this.acro && this.acro.kind === 'nest') this.wake(); else this.startNest(); }
      else if (c === 'come') { const m = this.host.mouse; this.callOut(m.x, m.y + 30); }
      else if (c === 'home') this.goHome();
      else if (c === 'under' || c === 'in') { this.host.homeMode = c; if (!this.out) { const hb = this.homeBar(); this.pending = { bar: hb, x: B.clamp(this.gx, hb.x0, hb.x1), F: this.homeF(), out: false }; if (this.mode === 'hang') this.wait = 0; } }
      else if (c === 'house') this.toggleHouse();
      else if (c === 'help') { this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic sur moi : chatouilles', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !']; this.tipT = 0; this.bubble = null; }
      else if (c === 'leave') this.host.quit && this.host.quit();
      return { muted: this.muted, calm: this.calm, asleep: this.asleep, home: this.host.homeMode || 'in', out: this.out };
    }
    globalClick(p, n) { if (n === 3) this.callOut(p.x, p.y); }
    cutIn() {
      if (this.mode !== 'task' || !this.task) return;
      if (this.banana) { const i = this.ov[1] && this.ov[1].pose === 'banana' ? 1 : 0, p = this.ov[i] ? this.ov[i].p : this.pos; this.peels.push({ x: p.x, y: p.y, vx: B.rnd(-60, 60), vy: -80, rot: 0, vr: B.rnd(-6, 6), rest: false, age: 0, id: null, off: 0, gone: 0, k: this.F / this.Fbig }); this.banana = null; }
      this.scratching = -1; this.squint = 0; this.tilt = 0; this.happyBoost = 0;
      for (let i = 0; i < 2; i++) if (this.ov[i]) this.regrab(i, 0.3);
      this.run([{ done: () => !this.ov[0] && !this.ov[1] }]);
    }
    get pos() { return { x: this.pose.S.x, y: this.pose.S.y + 10 * this.F }; }
    play(n, v, r) { if (!this.muted && !this.hidden) A.play(n, v, r, (this.gx / this.host.w) * 2 - 1); }   // in its house: not a sound
    rectRaw() { const F = this.F, S = this.pose.S, hp = this.pose.hip; return { x: Math.min(S.x, hp.x) - 15 * F, y: Math.min(S.y, hp.y) - 12 * F, w: 30 * F, h: Math.abs(hp.y - S.y) + 26 * F }; }
    // never smaller than a fingertip: the tiny monkey in the bar is easy to catch
    rect() { const r = this.rectRaw(), m = 36; if (r.w >= m && r.h >= m) return r; const w = Math.max(r.w, m), h = Math.max(r.h, m); return { x: r.x + r.w / 2 - w / 2, y: Math.max(0, r.y + r.h / 2 - h / 2), w, h }; }
    peelRect(k) { return { x: k.x - 11, y: k.y - 12, w: 22, h: 14 }; }
    hits() { if (this.hidden) return []; const r = [this.rect()]; for (const k of this.peels) if (k.rest) r.push(this.peelRect(k)); if (this.menu) r.push(this.menuRect()); return r; }

    travel(x, fast) {
      // hand over hand, never crossing: the hand on the side it goes to reaches forward first, then the other one
      // comes up behind it; each move takes the middle of the two hands STEP / 2 further
      const h = this.host, to = B.clamp(x, this.bar.x0, this.bar.x1), n = 2 * Math.round(Math.abs(to - this.gx) / (STEP * this.F));
      if (n < 2 || !B.can(this, 'swing')) { this.wait = 1.5; return; }
      this.dir = to > this.gx ? 1 : -1; this.left = n; this.p = 0; this.fast = !!fast; this.mode = 'go'; this.leadMoves = true;
      this.lx = this.gx + this.dir * GRIP * this.F; this.tx = this.gx - this.dir * GRIP * this.F;   // the leading hand, the trailing hand
    }

    step(dt) {
      const h = this.host, m = h.mouse;
      this.t += dt; this.mw.step(m, dt);
      if (this.hidden) { this.asleep = false; this.fl.step(dt); return; }   // in its house it rests: nothing moves, nothing reacts, until it is called out
      const c = this.pos, near = m.inside ? B.dist(m, c) : 1e9, onMe = m.inside && B.inRect(m, this.rect());
      this.petCool -= dt;
      if (onMe && this.mw.speed < 45 && this.mode === 'hang' && B.can(this, 'pet')) {
        this.petT += dt;
        if (this.petT > 0.5 && this.petCool <= 0) { this.petCool = 1.7; this.play('monkey.hoot', 0.5, B.rnd(0.95, 1.1)); this.mouth = 0.5; this.mouthKind = 'hoot'; this.fl.add({ kind: 'heart', x: c.x + 12, y: c.y - 22, vy: -22, sway: 12, size: 12 }); }
      } else this.petT = Math.max(0, this.petT - dt * 2);
      const pet = this.petT > 0.35;
      this.happy = B.approach(this.happy, pet ? 1 : this.happyBoost || 0, 7, dt);
      this.mouth = Math.max(0, this.mouth - dt * (this.mouthKind === 'bite' ? 0.7 : 1.4)); if (this.mouth <= 0.01 && !this.banana) this.mouthKind = 'smile';
      this.chew = Math.max(0, this.chew - dt); this.cheek = B.approach(this.cheek, this.chew > 0 ? 1 : 0, 5, dt); this._dt = dt;
      this.squintV = B.approach(this.squintV || 0, this.squint, 8, dt);
      if (near < 120 && this.mw.speed > 1100 && this.mode !== 'go' && this.mode !== 'turn' && !this.acro && !this.press) this.flee(m);

      switch (this.mode) {
        case 'hang':
          if (this.pending || this.climbHome || this.wantIn) this.wait = Math.min(this.wait, 0.25);
          this.wait -= dt;
          if (this.scratch > 0) this.scratch -= dt;
          if (this.wait <= 0 && !pet) this.next();
          break;
        case 'go': {
          const before = this.p;
          this.p += dt / (this.fast ? 0.34 : 0.52);
          if (before < 0.9 && this.p >= 0.9) this.play('monkey.grab', 0.12, B.rnd(0.8, 1.2));
          if (this.p >= 1) {
            this.p -= 1; this.left--;
            if (this.leadMoves) this.lx += this.dir * STEP * this.F; else this.tx += this.dir * STEP * this.F;
            this.leadMoves = !this.leadMoves; this.gx = (this.lx + this.tx) / 2;
            if (this.left <= 0 || (this.leadMoves && (this.gx < this.bar.x0 || this.gx > this.bar.x1))) { this.mode = 'hang'; this.wait = B.rnd(1.5, 4); this.sway.v = this.dir * 2.2; this.p = 0; }
          }
          break;
        }
        case 'tail': this.wait -= dt; if (this.wait <= 0) { this.mode = 'hang'; this.wait = B.rnd(1.5, 3); } break;
        case 'task': this.stepTask(dt); break;
        case 'acro': this.stepAcro(dt); break;
        case 'sleep': this.wait -= dt; break;
        case 'hidden': break;
        case 'eat':
          this.biteT -= dt;
          if (this.biteT <= 0) {
            if (this.bites > 0) { this.bites--; this.biteT = 0.55; this.mouth = 0.6; this.play('monkey.munch', 0.4, B.rnd(0.9, 1.2)); }
            else { const hd = this.pose.head; this.peels.push({ x: hd.x + 10, y: hd.y, vx: B.rnd(-1, 1) * 160, vy: -260, rot: 0, vr: B.rnd(-8, 8), rest: false, age: 0, id: null, off: 0, gone: 0 }); this.mode = 'hang'; this.wait = B.rnd(2, 4); }
          }
          break;
        case 'turn': this.turn += dt / 2.8; if (this.turn >= 1) { this.turn = 0; this.mode = 'hang'; this.wait = B.rnd(2, 4); this.sway.v = 3; } break;
      }
      this.inv = B.approach(this.inv, this.mode === 'tail' ? 1 : 0, 4.5, dt);
      B.spring(this.sway, 0, 18, 1.1, dt);
      // the legs and the tail follow the body late
      const lead = this.mode === 'go' ? -Math.cos(Math.PI * this.p) * this.dir * 0.55 : this.sway.x * 0.1;
      B.spring(this.lag, lead, 40, 6, dt);
      const lk = this.banana ? { x: (this.ov[1] && this.ov[1].pose === 'banana' ? 0.25 : -0.25), y: 0.55 } : m.inside && near < 520 ? { x: B.clamp((m.x - c.x) / 160, -1, 1), y: B.clamp((m.y - c.y) / 160, -1, 1) } : { x: this.mode === 'go' ? this.dir * 0.7 : 0.5 * B.noise(this.t * 0.5), y: 0 };
      this.look.x = B.approach(this.look.x, lk.x, 7, dt); this.look.y = B.approach(this.look.y, lk.y, 7, dt);
      this.blinkIn -= dt; if (this.blinkIn <= 0) { this.blink = 1; this.blinkIn = B.rnd(2, 6); }
      this.blink = Math.max(0, this.blink - dt * 6);
      this.watchBar();
      this.shookT = (this.shookT || 0) - dt;
      if (this.hurtT > 0) { this.hurtT -= dt; if (this.mode === 'hang' && !this.rubbed && !this.acro) { this.rubbed = true; this.startRub(); } }
      for (const f of this.fx || []) f.t += dt; if (this.fx) this.fx = this.fx.filter((f) => f.t < f.life);
      if (!this.hidden && !(this.acro && this.acro.kind === 'house')) this.vis = 1;   // fully visible whenever it is not slipping in or out of its house (never left half see-through)
      this.idleT = this.mw.speed > 40 ? 0 : (this.idleT || 0) + dt;
      if (this.idleT > 150 && this.mode === 'hang' && !this.acro && !this.out && !this.calm) { this.idleT = 0; this.startNest(); }
      // never stuck: carried with nobody holding it, it is let go; a step of a task or a move that lasts far too long ends
      if (this.acro && this.acro.kind === 'held' && !this.press) this.drop(this.acro.cur, { x: 0, y: 0 });
      if (this.task && this.task.t > 8) { this.cutIn(); this.task = null; this.ov = [null, null]; this.banana = null; this.mode = 'hang'; this.wait = 1; }
      if (this.acro && this.acro.kind !== 'held' && this.acro.t > 14) { this.acro = null; this.bar = this.homeBar(); this.gx = (this.bar.x0 + this.bar.x1) / 2; this.out = false; this.mode = 'hang'; this.wait = 1; }
      // the tips, one bubble after the other (at the start, and when asked from the menu)
      if (this.tips && this.tips.length) { this.tipT += dt; if (this.tipT > 0) { if (!this.bubble || this.bubble.t > 3.6) { this.bubble = { text: this.tips.shift(), t: 0 }; this.play('monkey.chirp', 0.2, 1.2); } } }
      if (this.bubble) { this.bubble.t += dt; if (this.bubble.t > 3.8 && !(this.tips && this.tips.length)) this.bubble = null; }
      if (this.menu) { this.menu.t += dt; if (this.menu.t > 7) this.menu = null; }
      if (this.tickleT > 0) { this.tickleT -= dt; this.lag.v += Math.sin(this.t * 40) * 8 * dt; if (this.tickleT <= 0) this.happyBoost = 0; }
      this.pose = this.solve();
      this.stepRope(dt);
      if (this.asleep) { this.zT = (this.zT || 0) - dt; if (this.zT <= 0) { if (B.chance(0.6)) this.play('monkey.snore', 0.18, B.rnd(0.9, 1.1)); this.zT = 1.6; this.fl.add({ text: 'z', x: this.pose.head.x + 8 * this.F, y: this.pose.head.y - 10 * this.F, vy: -14, sway: 8, size: 8 + 5 * this.F, color: '#f4efe6', outline: 'rgba(40,25,10,0.5)' }); } }
      this.stepPeels(dt);
      this.fl.step(dt);
    }
    next() {
      if (this.asleep) { this.wait = 1; return; }
      if (this.pending) { const p = this.pending; this.pending = null; if (this.startLeapTo(p.bar, p.x, p.F, p.out)) return; }
      if (this.climbHome) { if (this.bar.id === 'home' || this.bar.id === 'menu') this.climbHome = false; else { const n = this.nextHop({ x: this.gx, y: this.Y + L * this.F }); return this.startLeapTo(n.b, n.x, this.Fbig, n.b.id !== 'home'); } }
      if (this.wantIn) return this.stepIn();
      if (this.wantNest && !this.out && this.bar.id === 'home') { this.wantNest = false; return this.startNest(); }
      const r = Math.random(), m = this.host.mouse, near = m.inside && B.dist(m, this.pos) < 380;
      if (near && B.can(this, 'wave') && B.chance(0.4)) return this.startWave();
      if (r < 0.36) this.travel(this.gx + (B.chance(0.5) ? 1 : -1) * B.rnd(110, 420), false);
      else if (r < 0.52 && B.can(this, 'scratch')) this.startScratch();
      else if (r < 0.66 && B.can(this, 'banana') && this.peels.length < 4) this.startEat();
      else if (r < 0.74 && B.can(this, 'tail')) this.startTailFlip();
      else if (r < 0.8 && B.can(this, 'leap')) { const b = this.bar, dir = this.gx - b.x0 > b.x1 - this.gx ? -1 : 1, x = B.clamp(this.gx + dir * B.rnd(60, 120) * this.F / this.Fbig, b.x0, b.x1); if (Math.abs(x - this.gx) > 40 * this.F / this.Fbig) this.startLeapTo(b, x); else this.wait = 1; }
      else if (r < 0.84 && B.can(this, 'turn')) { this.mode = 'turn'; this.turn = 0; this.play('monkey.hoot', 0.4, 1.2); }
      else this.wait = B.rnd(1.5, 4);
    }

    // ---- a task: a list of steps, each with start(), each(t), and a length (time) or a test (done)
    run(steps) { this.task = { steps, i: -1, t: 0 }; this.mode = 'task'; this.nextStep(); }
    nextStep() {
      const T = this.task; T.i++; T.t = 0;
      if (T.i >= T.steps.length) { this.task = null; this.mode = 'hang'; this.wait = B.rnd(1.6, 4); return; }
      const st = T.steps[T.i]; if (st.start) st.start();
    }
    stepTask(dt) {
      const T = this.task; if (!T) return; const st = T.steps[T.i]; T.t += dt;
      if (st.each) st.each(T.t, dt);
      if ((st.time != null && T.t >= st.time) || (st.done && st.done(T.t))) this.nextStep();
    }
    // ---- a hand leaves the edge and goes somewhere (a point, or a function giving one each frame), then comes back
    handPos(i) { const q = this.pose; return i ? q.hr : q.hl; }
    free(i, tgt, dur, pose, front = false, arc = 3) { const o = this.ov[i]; this.ov[i] = { from: o ? o.p : this.handPos(i), p: o ? o.p : this.handPos(i), tgt, u: 0, dur, pose, front, wave: 0, arc, back: false }; }
    moveHand(i, tgt, dur, pose, arc = 2) { const o = this.ov[i]; if (!o) return this.free(i, tgt, dur, pose, false, arc); Object.assign(o, { from: o.p, tgt, u: 0, dur, arc }); if (pose) o.pose = pose; }
    regrab(i, dur = 0.4) { const o = this.ov[i]; if (!o) return; Object.assign(o, { from: o.p, tgt: null, u: 0, dur, back: true, pose: 'open', front: false, arc: 4 }); }
    headTop(s) { const q = this.pose, a = Math.atan2(q.ax.x, -q.ax.y), F = this.F; return B.add(q.head, B.rot({ x: s * 4.2 * F, y: -8.6 * F }, a)); }
    mouthAt() { const q = this.pose, a = Math.atan2(q.ax.x, -q.ax.y), F = this.F; return B.add(q.head, B.rot({ x: this.look.x * 0.7 * F, y: (4.6 + this.look.y * 0.44) * F }, a)); }
    bodyDown() { const q = this.pose; return { x: -q.ax.x, y: -q.ax.y }; }

    startScratch() {
      const s = B.chance(0.5) ? 1 : -1, i = s > 0 ? 1 : 0, side = B.chance(0.35), F = this.F;
      const tgt = side ? () => { const q = this.pose; return B.add(q.S, B.add(B.mul(q.sd, -s * 4.5 * F), B.mul(this.bodyDown(), 5 * F))); } : () => this.headTop(s);
      this.run([
        { start: () => this.free(i, tgt, 0.45, 'claw', side), time: 0.45 },
        { start: () => { this.scratching = i; this.squint = 0.8; }, each: (t) => { this.tilt = (side ? -s : s) * 0.16 * B.smooth(t * 3); }, time: B.rnd(1.3, 2) },
        { start: () => { this.scratching = -1; this.squint = 0; this.tilt = 0; this.regrab(i, 0.42); }, done: () => !this.ov[i] },
      ]);
    }
    startWave() {
      const m = this.host.mouse, s = m.x > this.pose.S.x ? 1 : -1, i = s > 0 ? 1 : 0, F = this.F;
      this.run([
        { start: () => { this.free(i, () => { const q = this.pose, sh = s > 0 ? q.shR : q.shL; return { x: sh.x + s * 11 * F, y: sh.y - 6 * F }; }, 0.35, 'wave'); this.play('monkey.chirp', 0.3, B.rnd(0.95, 1.1)); this.mouthKind = 'hoot'; this.mouth = 0.5; }, time: 0.35 },
        { each: (t) => { if (this.ov[i]) this.ov[i].wave = Math.sin(t * 14) * 0.5; this.happyBoost = 0.7; }, time: 1.3 },
        { start: () => { this.happyBoost = 0; this.regrab(i, 0.38); }, done: () => !this.ov[i] },
      ]);
    }
    // the banana: out from behind the back, peeled with the teeth (three strips), three bites and chewing, the peel thrown
    startEat() {
      const s = B.chance(0.5) ? 1 : -1, i = s > 0 ? 1 : 0, F = this.F;
      const left = () => this.banana ? 1 - this.banana.bites / 3 : 1;
      const atMouth = () => B.add(this.mouthAt(), B.add(B.mul(this.bodyDown(), (2.5 + 10.6 * (1 - (this.banana ? this.banana.bites : 0) * 0.17) - 0.4) * F), B.mul(this.pose.sd, s * 0.6 * F)));
      const low = () => B.add(this.mouthAt(), B.add(B.mul(this.bodyDown(), 14 * F), B.mul(this.pose.sd, s * 6 * F)));
      const steps = [
        { start: () => this.free(i, () => { const q = this.pose; return B.add(q.hip, B.mul(q.sd, s * 8 * F)); }, 0.5, 'open', false, -2), time: 0.55 },
        { start: () => { this.banana = { peel: 0, peelT: 0, bites: 0 }; this.moveHand(i, low, 0.5, 'banana'); this.ov[i].front = true; this.play('monkey.chirp', 0.25, 1.1); }, time: 0.55 },
      ];
      for (let k = 0; k < 3; k++) {
        steps.push({ start: () => this.moveHand(i, atMouth, 0.3), time: 0.32 });
        steps.push({ start: () => { this.mouthKind = 'bite'; this.mouth = 0.5; this.play('monkey.peel', 0.35, B.rnd(0.9, 1.2)); this.moveHand(i, low, 0.32); }, each: (t) => { this.banana.peelT = B.clamp(t / 0.32, 0, 1); }, time: 0.34 });
        steps.push({ start: () => { this.banana.peel++; this.banana.peelT = 0; this.mouth = 0; }, time: 0.14 });
      }
      for (let k = 0; k < 3; k++) {
        steps.push({ start: () => this.moveHand(i, atMouth, 0.32), time: 0.34 });
        steps.push({ start: () => { this.mouthKind = 'bite'; this.mouth = 0.75; }, time: 0.14 });
        steps.push({ start: () => { this.crumbs(); this.banana.bites++; this.mouth = 0; this.mouthKind = 'smile'; this.play('monkey.munch', 0.4, B.rnd(0.9, 1.2)); this.chew = 1.1; this.moveHand(i, low, 0.34); }, time: 1.15 });
      }
      steps.push({ start: () => this.moveHand(i, () => { const q = this.pose, sh = s > 0 ? q.shR : q.shL; return { x: sh.x + s * 5 * F, y: sh.y - 9 * F }; }, 0.35), time: 0.38 });
      steps.push({ start: () => { const p = this.ov[i].p; this.peels.push({ x: p.x, y: p.y, vx: s * B.rnd(120, 220), vy: -B.rnd(150, 240), rot: 0, vr: s * B.rnd(6, 12), rest: false, age: 0, id: null, off: 0, gone: 0, k: this.F / this.Fbig });
          this.banana = null; this.ov[i].front = false; this.play('monkey.chirp', 0.25, 1.25);
          this.moveHand(i, () => { const q = this.pose, sh = s > 0 ? q.shR : q.shL; return { x: sh.x + s * 13 * F, y: sh.y + 3 * F }; }, 0.25, 'open'); }, time: 0.3 });
      steps.push({ start: () => this.regrab(i, 0.42), done: () => !this.ov[i] });
      this.run(steps);
    }
    // ================= acrobatics: real moves (the body turns round a point, it is never a fade between two poses)
    // The body is the hips H and the angle phi of the line hips -> shoulders (0 = upright, +-PI = head down).
    bodyFromV1() { const q = this.solveV1(), d = B.sub(q.S, q.hip); return { H: { x: q.hip.x, y: q.hip.y }, phi: Math.atan2(d.x, -d.y), q }; }
    beginAcro(o) {
      const b = this.bodyFromV1();
      this.ov = [null, null]; this.banana = null; this.scratching = -1; this.task = null;
      this.acro = Object.assign({ t: 0, H: { ...b.H }, Hv: { x: 0, y: 0 }, phi: b.phi, phiV: 0, H0: { ...b.H }, phi0: b.phi, hold: [true, true], grips: [b.q.hl.x, b.q.hr.x], feetHold: false, tailPin: 0 }, o);
      this.hp = [b.q.hl, b.q.hr].map((p) => ({ p: { ...p }, v: { x: 0, y: 0 } }));
      this.fp = [b.q.fl, b.q.fr].map((p) => ({ p: { ...p }, v: { x: 0, y: 0 } }));
      this.mode = 'acro';
    }
    endAcro(swing) { this.acro = null; this.mode = 'hang'; this.wait = B.rnd(1.6, 3.5); this.sway.v = swing; this.lag.v = swing * 0.6; }

    // upside down by the tail and the feet
    startTailFlip() {
      if (this.acro) return;
      this.beginAcro({ kind: 'tail', ph: 'tuck', s: B.chance(0.5) ? 1 : -1, wait: B.rnd(4.5, 8) });
      this.play('monkey.hoot', 0.3, 1.3);
    }
    // a jump to another grip: it swings, lets go at the front of the swing, flies, catches the edge (Prestige: a somersault)
    startLeapOld(salto) {
      if (this.acro) return;
      const F = this.F, h = this.host; let dir = B.chance(0.5) ? 1 : -1; const D = B.rnd(75, 120);
      if (this.gx + dir * D < 80 || this.gx + dir * D > h.w - 80) dir = -dir;
      this.beginAcro({ kind: 'leap', ph: 'wind', s: dir, dir, to: B.clamp(this.gx + dir * D, 80, h.w - 80), salto: !!salto, th: 0, thV: 0, mx: this.gx });
    }

    stepAcro(dt) {
      const a = this.acro, F = this.F, Y = this.Y, s = a.s; a.t += dt;
      const sPhi = (tgt, k, d) => { a.phiV += (k * (tgt - a.phi) - d * a.phiV) * dt; a.phi += a.phiV * dt; };
      const sH = (tgt, k, d) => { a.Hv.x += (k * (tgt.x - a.H.x) - d * a.Hv.x) * dt; a.Hv.y += (k * (tgt.y - a.H.y) - d * a.Hv.y) * dt; a.H.x += a.Hv.x * dt; a.H.y += a.Hv.y * dt; };
      const tuckH = { x: this.gx + 5 * s * F, y: Y + 17.5 * F }, tuckPhi = -1.32 * s;   // low enough that the head stays under the edge
      let footMode = 'free', footK = 0;
      if (a.kind === 'leap' && a.ph === 'wind' && a.toY != null && a.toY < this.Y - 20 && a.t > 0.5) a.crouch = B.smooth((a.t - 0.5) / 0.4);   // 'free' = weighted feet, 'bar' = on the edge, 'blend' = going there (footK)
      if (a.kind === 'tail') {
        if (a.ph === 'tuck') {          // a small dip first, then it pulls itself up, knees to the chest, feet to the edge
          const u = Math.min(1, a.t / 1.0), e = B.easeInOut(B.clamp((u - 0.14) / 0.86, 0, 1)), dip = Math.sin(Math.PI * B.clamp(u / 0.24, 0, 1)) * 1.8 * F;
          a.H = { x: B.lerp(a.H0.x, tuckH.x, e), y: B.lerp(a.H0.y, tuckH.y, e) + dip }; a.phi = B.lerp(a.phi0, tuckPhi, e);
          a.tailPin = B.smooth((u - 0.4) / 0.6); footMode = 'blend'; footK = B.smooth((u - 0.25) / 0.7);
          if (u >= 1) { a.ph = 'feet'; a.t = 0; this.setFeetBar(); }
        } else if (a.ph === 'feet') {   // the feet close on the edge, a beat
          footMode = 'bar';
          if (a.t > 0.2) { a.ph = 'drop'; a.t = 0; a.hold = [false, false]; this.play('monkey.hoot', 0.35, 1.25); this.mouthKind = 'hoot'; this.mouth = 0.6; }
        } else if (a.ph === 'drop') {   // the hands let go: the upper body falls round the hips, swings past, settles head down
          footMode = 'bar'; sPhi(-Math.PI * s, 24, 3.0); sH({ x: this.gx + 2 * s * F, y: Y + 13 * F }, 30, 7);
          if (a.t > 1.7) { a.ph = 'hang'; a.t = 0; }
        } else if (a.ph === 'hang') {   // head down, a slow swing; the arms dangle and reach for the pointer
          footMode = 'bar'; sPhi(-Math.PI * s + Math.sin(this.t * 1.6) * 0.1, 16, 2.4); sH({ x: this.gx + 2 * s * F, y: Y + 13 * F }, 30, 7);
          if (a.t > a.wait) { a.ph = 'curl'; a.t = 0; this.play('monkey.hoot', 0.3, 1.1); }
        } else if (a.ph === 'curl') {   // it curls back up, the hands reach for the edge and take it
          footMode = 'bar'; sPhi(tuckPhi, 15, 5.2); sH(tuckH, 30, 7);
          if ((Math.abs(a.phi - tuckPhi) < 0.3 && this.handsAt(a.grips, 3)) || a.t > 2.5) { a.hold = [true, true]; this.play('monkey.grab', 0.15, 1); a.ph = 'lower'; a.t = 0; a.Hs = { ...a.H }; a.phis = a.phi; }
        } else if (a.ph === 'lower') {  // feet and tail let go; it lowers itself back to hang by the hands, a little swing at the end
          const u = Math.min(1, a.t / 0.95), e = B.easeInOut(u), v1 = this.bodyFromV1();
          a.H = { x: B.lerp(a.Hs.x, v1.H.x, e), y: B.lerp(a.Hs.y, v1.H.y, e) }; a.phi = B.lerp(a.phis, v1.phi, e);
          a.tailPin = 1 - B.smooth(u * 1.5); footMode = 'blend'; footK = 1 - B.smooth((u - 0.1) / 0.75);
          if (u >= 1) return this.endAcro(-s * 1.4);
        }
      } else if (a.kind === 'leap') {
        const R = L * F, M = { x: a.mx, y: Y };
        if (a.ph === 'wind') {          // swings back and forth, bigger each time
          const P = 0.95, A = 0.46 * B.smooth(a.t / 1.3), th = -a.dir * A * Math.sin(TAU * a.t / P), thV = -a.dir * (A * TAU / P) * Math.cos(TAU * a.t / P);
          a.th = th; a.thV = thV;
          const S = { x: M.x + Math.sin(th) * R, y: M.y + Math.cos(th) * R - (a.crouch || 0) * 5 * F }; a.phi = th * 0.85;   // before a jump up it pulls itself up a little a.H = B.sub(S, B.mul({ x: Math.sin(a.phi), y: -Math.cos(a.phi) }, TORSO * F));
          if (a.t > (this.wantIn ? 0.3 : a.quick ? 0.7 : 1.15) && th * a.dir > 0.1 && thV * a.dir > 0) {   // let go at the front of the swing
            const tb = a.toId === 'home' ? this.homeBar() : a.toId === this.bar.id ? this.bar : (this.segOf(a.toId, a.to) || a.toBar);
            a.toY = tb.y; a.to = B.clamp(a.to, tb.x0, tb.x1); a.toBar = tb;
            a.fly = Object.assign(this.ballistic(S, { x: a.to, y: tb.y + L * a.F1 }), { phi0: a.phi });
            a.ph = 'fly'; a.t = 0; a.hold = [false, false]; this.play(a.fly && Math.abs(a.fly.vx) > 300 ? 'monkey.whee' : 'monkey.hoot', 0.4, 1.3); if (a.fly) this.streaks(S, { x: a.fly.vx, y: a.fly.vy }); this.mouthKind = 'hoot'; this.mouth = 0.8;
          }
        } else if (a.ph === 'fly') {    // a real arc; the hands reach for the new grip; a somersault in the Prestige edition
          const f = a.fly, t = Math.min(a.t, f.T), u = t / f.T;
          const S = { x: f.S0.x + f.vx * t, y: f.S0.y + f.vy * t + 0.5 * f.g * t * t };
          if (a.F0 != null) this.F = B.lerp(a.F0, a.F1, B.smooth(u));   // it grows coming out of the bar, shrinks going home
          a.phi = a.salto ? f.phi0 + a.dir * TAU * B.easeInOut(B.clamp((u - 0.08) / 0.8, 0, 1)) : B.lerp(f.phi0, -a.dir * 0.12, B.smooth(u));
          a.H = B.sub(S, B.mul({ x: Math.sin(a.phi), y: -Math.cos(a.phi) }, TORSO * F));
          if (a.t >= f.T) {
            const tb = a.toId === 'home' ? this.homeBar() : a.toId === 'menu' ? { id: 'menu', y: this.host.top, x0: a.toBar.x0, x1: a.toBar.x1 } : this.segOf(a.toId, a.to);
            if (!tb) { Object.assign(a, { kind: 'fall', ph: 'fall', t: 0, S0: { ...S }, v: { x: f.vx * 0.4, y: f.vy + f.g * f.T }, fromId: null, hold: [false, false] }); return; }   // its edge went away: it falls on
            if (a.F1 != null) this.F = a.F1;
            if (a.goOut != null) this.out = a.goOut;
            this.bar = { ...tb }; this.gx = a.to; a.hold = [true, true]; this.play('monkey.grab', 0.2, 0.9); this.puff({ x: a.to, y: tb.y }, 5); a.phi = 0; return this.endAcro(a.dir * 2.6);
          }
        }
      } else if (a.kind === 'house') {
        // into the icon: hands on the edge, it pulls itself up and slips in (it fades into the icon); out: the reverse
        const top = this.host.top, inside = { x: a.x, y: top - 6 * F };
        if (!a.end) { const keep = this.gx; this.gx = a.x; const b = this.bodyFromV1(); this.gx = keep; a.end = b; a.grips = [b.q.hl.x, b.q.hr.x]; }
        if (a.ph === 'climb' || a.ph === 'out') {
          const dur = 0.85, u = Math.min(1, a.t / dur), e = B.easeInOut(a.ph === 'climb' ? u : 1 - u);
          a.H = { x: B.lerp(a.end.H.x, inside.x, e), y: B.lerp(a.end.H.y, inside.y, e) }; a.phi = B.lerp(a.end.phi, 0, e); a.T = B.lerp(TORSO, 11, e);
          this.vis = 1 - B.smooth((e - 0.45) / 0.55); a.hold = [true, true];
          if (u >= 1) {
            if (a.ph === 'climb') { this.acro = null; this.hidden = true; this.mode = 'hidden'; this.vis = 0; this.menu = null; return; }
            this.vis = 1; return this.endAcro(0.6);
          }
        }
      } else if (a.kind === 'nest') {
        const Fn = this.nestF(), top = this.host.top, sit = { x: a.x, y: top - 8.6 * Fn }, breathe = Math.sin(this.t * 1.6) * 0.25 * F;
        if (a.ph === 'climb') {          // hands on the edge, it pulls itself up into the bar, a little smaller as it curls
          const u = Math.min(1, a.t / 1.15), e = B.easeInOut(u);
          this.F = B.lerp(a.F0, Fn, B.smooth(u));
          a.H = { x: B.lerp(a.H0.x, sit.x, e), y: B.lerp(a.H0.y, sit.y, e) - Math.sin(Math.PI * e) * 2 * F };
          a.phi = B.lerp(a.phi0, 0, e); a.T = B.lerp(TORSO, 10, e); a.headUp = B.lerp(2.6, -0.4, B.smooth((u - 0.45) / 0.55));
          if (u > 0.6 && a.hold[0]) { a.hold = [false, false]; }
          a.curl = B.smooth((u - 0.2) / 0.8);
          if (u >= 1) { a.ph = 'curl'; a.t = 0; this.mouthKind = 'hoot'; this.mouth = 1; this.play('monkey.yawn', 0.35, 1); }   // a big yawn
        } else if (a.ph === 'curl') {    // a yawn, the head goes down, the eyes close
          this.headDown = B.smooth(a.t / 0.7); a.H = { x: sit.x, y: sit.y + breathe };
          if (a.t > 0.9) { a.ph = 'sleep'; a.t = 0; this.asleep = true; }
        } else if (a.ph === 'sleep') {   // asleep in the bar; it breathes, now and then it shifts a little
          this.headDown = 1; a.H = { x: sit.x + Math.sin(this.t * 0.23) * 0.3 * F, y: sit.y + breathe };
        } else if (a.ph === 'stretch') { // awake: the head up, a stretch with the arms high, a yawn
          this.headDown = 1 - B.smooth(a.t / 0.4); a.H = { x: sit.x, y: sit.y };
          if (a.t > 0.75) {
            a.ph = 'drop'; a.t = 0; a.Hs = { ...a.H }; a.phis = a.phi; a.Ts = a.T; a.Fs = this.F; a.hold = [true, true];
            const keep = this.F; this.F = this.Fbig; this.gx = a.x; this.bar = this.homeBar(); const b = this.bodyFromV1(); this.F = keep;
            a.end = b; a.grips = [b.q.hl.x, b.q.hr.x]; this.play('monkey.grab', 0.15, 1.1);
          }
        } else if (a.ph === 'drop') {    // it uncurls and lets itself down to hang from the bar again, back to full size
          const u = Math.min(1, a.t / 0.95), e = B.easeInOut(u);
          this.F = B.lerp(a.Fs, this.Fbig, B.smooth(u)); a.curl = 1 - B.smooth(u * 1.4);
          a.H = { x: B.lerp(a.Hs.x, a.end.H.x, e), y: B.lerp(a.Hs.y, a.end.H.y, e) }; a.phi = B.lerp(a.phis, a.end.phi, e); a.T = B.lerp(a.Ts, TORSO, e); a.headUp = B.lerp(-0.4, 2.6, e);
          if (u >= 1) { this.headDown = 0; this.F = this.Fbig; setTimeout(() => this.sendIcon(), 0); return this.endAcro(0.8); }
        }
      } else if (a.kind === 'held') {
        // hanging from your cursor: a pendulum under the hand that holds it, pushed by how the cursor moves
        const R = (L + 3) * F, c = a.cur, pc = a.pc || c, vx = (c.x - pc.x) / Math.max(dt, 1e-3), pvx = a.pvx || 0, acc = (vx - pvx) / Math.max(dt, 1e-3);
        a.pc = { ...c }; a.pvx = vx;
        a.thV += (-(900 / R) * Math.sin(a.th) - 3.2 * a.thV - B.clamp(acc / R, -60, 60) * 0.45 * Math.cos(a.th)) * dt; a.th = B.clamp(a.th + a.thV * dt, -0.9, 0.9);
        this.F = B.approach(this.F, this.Fbig, 8, dt);
        a.grips = [c.x, c.x]; a.gy = c.y; a.hold = [false, true];
        const S = { x: c.x + Math.sin(a.th) * R - 6 * F, y: c.y + Math.cos(a.th) * R }; a.phi = a.th * 0.8 + 0.18;
        a.H = B.sub(S, B.mul({ x: Math.sin(a.phi), y: -Math.cos(a.phi) }, TORSO * F));
        if (B.chance(dt * 0.6)) { this.mouthKind = B.chance(0.5) ? 'laugh' : 'hoot'; this.mouth = 0.8; }
        if (Math.abs(vx) > 900 && !(a.wheeT > 0)) { a.wheeT = 1.2; this.play('monkey.whee', 0.4, B.rnd(0.9, 1.15)); } a.wheeT = (a.wheeT || 0) - dt;
      } else if (a.kind === 'fall') {
        // free fall, arms up; it catches the first edge that passes under its hands, else it jumps back home
        const g = 700 * this.Fbig, t = a.t, R = L * F, S = { x: a.S0.x + a.v.x * t, y: a.S0.y + a.v.y * t + 0.5 * g * t * t }, prevY = a.prevY == null ? S.y : a.prevY;
        a.prevY = S.y; a.phi += -a.phi * Math.min(1, dt * 4);
        a.H = B.sub(S, B.mul({ x: Math.sin(a.phi), y: -Math.cos(a.phi) }, TORSO * F));
        for (const b of this.outBars()) {
          if (b.id === a.fromId && t < 0.3) continue;
          const reachX = 9 * F;   // the arms reach out: an edge a little to the side is caught too
          if (prevY - R - 4 * F < b.y && S.y - R >= b.y - 2 * F && S.x >= b.x0 - reachX && S.x <= b.x1 + reachX) { this.bar = { ...b }; this.gx = B.clamp(S.x, b.x0, b.x1); a.hold = [true, true]; this.play('monkey.grab', 0.22, 0.85); const vy = a.v.y + g * t; this.puff({ x: this.gx, y: b.y }, vy > 700 ? 9 : 5); if (vy > 700) { this.play('monkey.ooh', 0.4, 1.2); this.mouthKind = 'hoot'; this.mouth = 0.8; } return this.endAcro(B.clamp(a.v.x / 200, -2, 2) + (vy > 700 ? 3 : 1.5)); }
        }
        if (S.y > (this.host.floor || this.host.h) - 4 * F) {   // the bottom of the screen: it bounces up and climbs back up, edge after edge
          this.acro = null; this.climbHome = true; this.hurt({ x: S.x, y: (this.host.floor || this.host.h) }); this.hopFrom(S, { x: a.v.x * 0.3, y: 0 }); return;
        }
      }
      a.grip2 = a.kind === 'leap' && a.ph === 'fly' ? [a.to - GRIP * F, a.to + GRIP * F] : a.grips;
      this.stepLimbsAcro(dt, footMode, footK);
    }
    setFeetBar() { const a = this.acro, F = this.F; a.feetHold = true; }
    handsAt(grips, tol) { return this.hp.every((h, i) => B.dist(h.p, { x: grips[i], y: this.Y }) < tol * this.F); }
    // the free hands and the feet have weight: springs toward where they want to be, never farther than the limb
    stepLimbsAcro(dt, footMode, footK) {
      const a = this.acro, F = this.F, Y = this.Y, dirB = { x: Math.sin(a.phi), y: -Math.cos(a.phi) }, S = B.add(a.H, B.mul(dirB, (a.T || TORSO) * F)), sd = { x: -dirB.y, y: dirB.x };
      const sh = [B.sub(S, B.mul(sd, 7.4 * F)), B.add(S, B.mul(sd, 7.4 * F))], m = this.host.mouse;
      for (let i = 0; i < 2; i++) {
        const h = this.hp[i];
        if (a.hold[i]) { h.p = { x: a.grips[i], y: a.gy != null ? a.gy : Y }; h.v = { x: 0, y: 0 }; continue; }
        let tgt, k = 42, d = 7;
        if (a.kind === 'tail' && a.ph === 'curl') { tgt = { x: a.grips[i], y: Y }; k = 70; d = 11; }
        else if (a.kind === 'leap' && a.fly) { const u = a.t / a.fly.T; tgt = a.salto && u < 0.72 ? B.add(S, B.mul(dirB, 1 * F)) : { x: a.grip2[i], y: (a.toY != null ? a.toY : Y) + 1 * F }; k = 90; d = 13; }
        else if (a.kind === 'fall') { tgt = { x: sh[i].x + (i ? 4 : -4) * F, y: sh[i].y - 19 * F }; k = 70; d = 10; }
        else if (a.kind === 'nest') {
          const up = dirB, side = i ? 1 : -1;
          tgt = a.ph === 'stretch' ? B.add(sh[i], B.add(B.mul(up, 15 * F), B.mul(sd, side * 4 * F))) : B.add(a.H, B.add(B.mul(up, 6.8 * F), B.mul(sd, side * 3.6 * F)));
          if (a.ph === 'drop' || (a.ph === 'climb' && a.hold[i])) tgt = { x: a.grips[i], y: Y };
          k = 90; d = 13;
        }
        else if (a.kind === 'held') { tgt = { x: sh[i].x - 12 * F + Math.sin(this.t * 6) * 4 * F, y: sh[i].y - 10 * F + Math.cos(this.t * 6) * 3 * F }; k = 50; d = 8; }
        else {
          tgt = { x: sh[i].x + (i ? 2 : -2) * F + Math.sin(this.t * 1.7 + i) * 1.2 * F, y: sh[i].y + 17 * F };
          if (m.inside && B.dist(m, S) < 150) { tgt = B.vlerp(tgt, m, i ? 0.55 : 0.75); }
        }
        h.v.x += (k * (tgt.x - h.p.x) - d * h.v.x) * dt; h.v.y += (k * (tgt.y - h.p.y) - d * h.v.y + 60 * F) * dt;
        h.p.x += h.v.x * dt; h.p.y += h.v.y * dt;
        const dd = B.sub(h.p, sh[i]), Lr = Math.hypot(dd.x, dd.y), mx = 20.6 * F; if (Lr > mx) h.p = B.add(sh[i], B.mul(dd, mx / Lr));
        if (h.p.y < -1) h.p.y = -1;
      }
      const v1 = this.solveV1();
      for (let i = 0; i < 2; i++) {
        const f = this.fp[i], sx = i ? 1 : -1, root = B.add(a.H, B.mul(sd, sx * 3.4 * F));
        const bar = { x: a.H.x + (Math.sign((root.x - a.H.x) || sx)) * 4.6 * F, y: Y + 1.8 * F }, rest = i ? v1.fr : v1.fl;
        if (a.kind === 'nest') {   // knees up to the chest: the feet come close in under the hips
          const tuck = B.add(root, B.add(B.mul(dirB, 1.4 * F), B.mul(sd, sx * 1.2 * F)));
          f.p = B.vlerp(rest, tuck, a.curl || 0);
        }
        else if (footMode === 'bar') f.p = bar;
        else if (footMode === 'blend') f.p = B.vlerp(rest, bar, footK);
        else {   // flying: the legs tuck in a somersault, otherwise they trail behind
          const tuck = (a.salto && a.ph === 'fly') || (a.crouch || 0) > 0.5, kick = a.kind === 'held' ? Math.sin(this.t * 9 + i * Math.PI) * 4 * F : 0, tgt = B.add(B.add(root, B.mul(dirB, (tuck ? -7 : -14.5 + Math.abs(kick) * 0.3) * F)), { x: kick, y: 0 });
          f.v.x += (55 * (tgt.x - f.p.x) - 8 * f.v.x) * dt; f.v.y += (55 * (tgt.y - f.p.y) - 8 * f.v.y) * dt; f.p.x += f.v.x * dt; f.p.y += f.v.y * dt;
        }
        const dd = B.sub(f.p, root), Lr = Math.hypot(dd.x, dd.y), mx = 15.8 * F; if (Lr > mx) f.p = B.add(root, B.mul(dd, mx / Lr));
      }
    }
    solveAcro() {
      const a = this.acro, F = this.F, Y = this.Y;
      const ax = { x: Math.sin(a.phi), y: -Math.cos(a.phi) }, hip = { x: a.H.x, y: a.H.y }, S = B.add(hip, B.mul(ax, (a.T || TORSO) * F)), sd = { x: -ax.y, y: ax.x };
      const shL = B.sub(S, B.mul(sd, 7.4 * F)), shR = B.add(S, B.mul(sd, 7.4 * F)), head = B.add(S, B.mul(ax, (a.headUp != null ? a.headUp : 2.6) * F));
      const gy = a.gy != null ? a.gy : Y, hl = a.hold[0] ? { x: a.grips[0], y: gy } : this.hp[0].p, hr = a.hold[1] ? { x: a.grips[1], y: gy } : this.hp[1].p;
      return { S, hip, hl, hr, shL, shR, head, ax, sd, fl: this.fp[0].p, fr: this.fp[1].p, tailTip: a.tailPin > 0.01 ? { x: a.H.x + 13 * a.s * F, y: Y } : null, tailTight: a.ph === 'drop' || a.ph === 'hang' || a.ph === 'curl' ? 1 : 0, inv: (1 - Math.cos(a.phi)) / 2, holdL: a.hold[0], holdR: a.hold[1], tailPin: a.tailPin, curl: a.kind === 'nest' ? (a.curl || 0) : 0 };
    }

    // ---- the tail: a rope with weight; it comes out of the body downward, curls at the tip, follows every move a
    // little late, and never stops moving quite (a slow wave runs down it)
    stepRope(dt) {
      const q = this.pose, F = this.F, N = 16, seg = 2.0 * F, base = { x: q.hip.x - q.ax.x * F, y: q.hip.y - q.ax.y * F }, dn = { x: -q.ax.x, y: -q.ax.y };
      if (!this.rope) { this.curlSide = B.chance(0.5) ? 1 : -1; this.rope = Array.from({ length: N }, (_, i) => ({ x: base.x + dn.x * i * seg, y: base.y + dn.y * i * seg, px: base.x + dn.x * i * seg, py: base.y + dn.y * i * seg })); }
      const R = this.rope, g = 420 * F, damp = 0.978, k = Math.min(1, dt * 60);
      for (let i = 1; i < N; i++) { const n = R[i], vx = (n.x - n.px) * damp, vy = (n.y - n.py) * damp; n.px = n.x; n.py = n.y; n.x += vx; n.y += vy + g * dt * dt; }
      const pinK = q.tailPin || 0, pin = q.tailTip;
      let sg = seg; if (pin && pinK > 0.01) sg = B.lerp(seg, Math.max(0.9 * F, Math.min(seg, (B.dist(base, pin) * B.lerp(1.3, 1.06, q.tailTight || 0) + B.lerp(5, 2, q.tailTight || 0) * F) / (N - 1))), pinK);
      for (let it = 0; it < 8; it++) {
        R[0].x = base.x; R[0].y = base.y;
        for (let i = 1; i < N; i++) { const p = R[i - 1], c = R[i], dx = c.x - p.x, dy = c.y - p.y, Ld = Math.hypot(dx, dy) || 1, e = (Ld - sg) / Ld; if (i === 1) { c.x -= dx * e; c.y -= dy * e; } else { p.x += dx * e * 0.5; p.y += dy * e * 0.5; c.x -= dx * e * 0.5; c.y -= dy * e * 0.5; } }
        R[0].x = base.x; R[0].y = base.y;
        // shape: every point is pulled softly toward a rest curve carried by the body (down, then a curl at the
        // tip, a slow wave running down it); weak near the tip so the tip trails and swings
        const sd = { x: -dn.y, y: dn.x }, c = this.curlSide;
        let ang = 0.55 * c, rp = { x: base.x, y: base.y };   // it leaves the body down and out to one side, past the legs
        for (let i = 1; i < N; i++) {
          const u = i / (N - 1);
          ang += (u > 0.62 ? 0.72 * c : u > 0.3 ? -0.06 * c : 0) + Math.sin(this.t * 1.1 - i * 0.5) * 0.035 + this.lag.x * 0.03;
          rp = { x: rp.x + (dn.x * Math.cos(ang) + sd.x * Math.sin(ang)) * sg, y: rp.y + (dn.y * Math.cos(ang) + sd.y * Math.sin(ang)) * sg };
          const kk = (0.16 - u * 0.1) * k * (1 - pinK), n = R[i];
          n.x += (rp.x - n.x) * kk; n.y += (rp.y - n.y) * kk;
        }
        if (pin && pinK > 0.01) {   // the tip hooks round the edge
          const hk = [{ x: pin.x + 0.6 * F, y: pin.y + 2.6 * F }, { x: pin.x + 2.4 * F, y: pin.y + 0.9 * F }, { x: pin.x + 1.4 * F, y: pin.y - 0.4 * F }];
          for (let j = 0; j < 3; j++) { const c = R[N - 3 + j]; c.x = B.lerp(c.x, hk[j].x, pinK); c.y = B.lerp(c.y, hk[j].y, pinK); }
        }
        for (const n of R) if (n.y < this.Y - 1.5 * F) n.y = this.Y - 1.5 * F;
      }
      // the length is kept exactly: each piece is put back at its length from the one before (a tail never stretches)
      const fwd = () => { R[0].x = base.x; R[0].y = base.y; for (let i = 1; i < N; i++) { const p = R[i - 1], c = R[i], dx = c.x - p.x, dy = c.y - p.y, Ld = Math.hypot(dx, dy) || 1; c.x = p.x + dx / Ld * sg; c.y = p.y + dy / Ld * sg; } };
      if (pin && pinK > 0.5) {
        // hooked on the edge: both ends are held (the hips, the edge), the length is shared between them
        const tip = { x: pin.x + 1.4 * F, y: pin.y - 0.4 * F };
        for (let it = 0; it < 6; it++) {
          R[N - 1].x = tip.x; R[N - 1].y = tip.y;
          for (let i = N - 2; i >= 0; i--) { const p = R[i + 1], c = R[i], dx = c.x - p.x, dy = c.y - p.y, Ld = Math.hypot(dx, dy) || 1; c.x = p.x + dx / Ld * sg; c.y = p.y + dy / Ld * sg; }
          fwd();
        }
      } else fwd();   // free: the length is kept exactly from the body out (a tail never stretches)
    }

    flee(from) { this.play('monkey.screech', 0.5, B.rnd(0.95, 1.1)); this.mouth = 0.7; this.mouthKind = 'screech'; if (this.mode === 'go' || this.mode === 'task' || this.acro) return; this.mode = 'hang'; this.travel(this.gx + (from.x > this.gx ? -1 : 1) * B.rnd(260, 480), true); }

    // where everything is, in screen pixels: the two hands, shoulders, hips, head, feet, the tail
    solve() { return this.acro ? this.solveAcro() : this.solveV1(); }
    solveV1() {
      const F = this.F, Y = this.Y, R = REACH * F, inv = B.smooth(this.inv);
      let S, hl, hr, body = this.lag.x;   // body = how much the torso leans
      if (this.mode === 'go') {
        // a pendulum under the holding hand; the free hand lets go behind, dips, and takes the edge in front
        const e = B.easeInOut(this.p), lift = Math.sin(Math.PI * this.p) * 9 * F, d = this.dir * STEP * F * e;
        const lead = this.leadMoves ? { x: this.lx + d, y: Y + lift } : { x: this.lx, y: Y }, trail = this.leadMoves ? { x: this.tx, y: Y } : { x: this.tx + d, y: Y + lift };
        if (this.dir > 0) { hr = lead; hl = trail; } else { hl = lead; hr = trail; }
        const mid = (lead.x + trail.x) / 2, th = this.dir * (0.16 * Math.sin(Math.PI * this.p) + 0.06) + this.sway.x * 0.1;   // the body leans the way it goes
        S = { x: mid + Math.sin(th) * L * F, y: Y + Math.cos(th) * L * F };
      } else if (this.mode === 'turn') {   // a big swing on one hand: it pumps up to nearly level, then lets it die
        const th = 0.5 * Math.sin(Math.PI * this.turn) * Math.sin(TAU * 2 * this.turn);
        S = { x: this.gx + Math.sin(th) * L * F, y: Y + Math.cos(th) * L * F };
        hl = { x: this.gx - 5 * F, y: Y }; hr = { x: this.gx + 5 * F, y: Y }; body = th * 1.1 + this.lag.x;
      } else {
        const fr0 = !!this.ov[0], fr1 = !!this.ov[1], sh = (this._dt || 0.016);
        this.shift = B.approach(this.shift, fr0 && !fr1 ? 1 : fr1 && !fr0 ? -1 : 0, 3, sh);   // one hand let go: the body comes under the other one
        const th = this.sway.x * 0.12 + 0.03 * Math.sin(this.t * 1.3) - this.shift * 0.1;
        S = { x: this.gx + this.shift * GRIP * F * 0.8 + Math.sin(th) * L * F, y: Y + Math.cos(th) * L * F * (1 + 0.5 * inv) + Math.abs(this.shift) * 1.5 * F };
        body += -this.shift * 0.08;
        hl = { x: this.gx - GRIP * F, y: Y }; hr = { x: this.gx + GRIP * F, y: Y };
      }
      const up = null;
      let hip = up ? { x: S.x - up.x * TORSO * F, y: S.y - up.y * TORSO * F } : { x: S.x + Math.sin(body) * TORSO * F, y: S.y + Math.cos(body) * TORSO * F };
      let tailTip = null;
      if (inv > 0.01) {   // upside down: the tail holds the edge, the hips come up under it, the head goes down
        const hipI = { x: this.gx + this.sway.x * 3, y: Y + 15 * F }, SI = { x: hipI.x + Math.sin(this.sway.x * 0.15) * TORSO * F, y: hipI.y + TORSO * F };
        hip = B.vlerp(hip, hipI, inv); S = B.vlerp(S, SI, inv); tailTip = { x: this.gx, y: Y };
        const dn = (sx) => ({ x: SI.x + sx * 7 * F + Math.sin(this.t * 2 + sx) * 3, y: SI.y + 19 * F });
        hl = B.vlerp(hl, dn(1), inv); hr = B.vlerp(hr, dn(-1), inv);
      }
      const ax = B.norm({ x: S.x - hip.x, y: S.y - hip.y }), sd = { x: -ax.y, y: ax.x };   // along the torso, and across it
      const shL = { x: S.x - sd.x * 7.4 * F, y: S.y - sd.y * 7.4 * F }, shR = { x: S.x + sd.x * 7.4 * F, y: S.y + sd.y * 7.4 * F };
      const head = { x: S.x + ax.x * 2.6 * F, y: S.y + ax.y * 2.6 * F };
      // one hand leaves the edge to scratch the head, or to hold the banana
      // a hand that left the edge follows its own path (scratch, wave, banana), then comes back to its place
      const def = [hl, hr], dt = this._dt || 0.016;
      for (let i = 0; i < 2; i++) {
        const o = this.ov[i]; if (!o) continue;
        o.u = Math.min(1, o.u + dt / o.dur);
        const to = o.back ? def[i] : typeof o.tgt === 'function' ? o.tgt() : o.tgt, e = B.easeInOut(o.u);
        const c = { x: (o.from.x + to.x) / 2, y: (o.from.y + to.y) / 2 + (o.arc || 0) * F };
        o.p = o.u >= 1 ? to : { x: (1 - e) * (1 - e) * o.from.x + 2 * (1 - e) * e * c.x + e * e * to.x, y: (1 - e) * (1 - e) * o.from.y + 2 * (1 - e) * e * c.y + e * e * to.y };
        if (this.scratching === i && o.u >= 1) o.p = { x: o.p.x + Math.sin(this.t * 28) * 1.0 * F, y: o.p.y + Math.cos(this.t * 28) * 0.7 * F };
        if (i) hr = o.p; else hl = o.p;
        if (o.back && o.u >= 1) { this.ov[i] = null; this.play('monkey.grab', 0.14, B.rnd(0.85, 1.2)); }
      }
      // upside down, the hands reach for the pointer when it comes close
      if (inv > 0.5) { const m = this.host.mouse; if (m.inside && B.dist(m, S) < 160 * F / 1.5) { hl = B.vlerp(hl, m, 0.55 * inv); hr = B.vlerp(hr, m, 0.4 * inv); } }
      const leg = (sx) => { const a = this.lag.x * 1.6 + sx * 0.16 + (this.mode === 'go' ? Math.sin(this.p * Math.PI + sx) * 0.25 : 0); const d = inv > 0.5 ? { x: -sx * 5, y: -9 } : { x: sx * 3 + Math.sin(a) * 15, y: Math.cos(a) * 15.3 }; return { x: hip.x + (ax.x * -d.y + sd.x * d.x) * F * (inv > 0.5 ? -1 : 1) * (up ? 1 : 0) + (up ? 0 : d.x * F), y: hip.y + (up ? (ax.y * -d.y + sd.y * d.x) * F : d.y * F) }; };
      let fl = leg(-1), fr = leg(1);
      if (inv > 0.01) { const k = B.smooth((inv - 0.3) / 0.7); const sl = Math.sign(-sd.x) || -1; fl = B.vlerp(fl, { x: this.gx + sl * 5 * F, y: Y + 2.2 * F }, k); fr = B.vlerp(fr, { x: this.gx - sl * 5 * F, y: Y + 2.2 * F }, k); }
      return { S, hip, hl, hr, shL, shR, head, ax, sd, fl, fr, tailTip, inv };
    }

    stepPeels(dt) {
      const surfs = B.surfaces(this.host).filter((s) => s.id !== 'top');
      for (const k of this.peels) {
        k.age += dt; if (k.gone > 0) k.gone += dt;
        if (k.rest) { const s = surfs.find((q) => q.id === k.id); if (!s) { k.rest = false; k.vy = 0; continue; } if (s.win) k.x = s.win.x + k.off; k.y = s.y; continue; }
        const py = k.y; k.vy += 1100 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vr * dt;
        if (k.vy > 0) for (const s of surfs) if (py <= s.y && k.y >= s.y && k.x >= s.x0 - 8 && k.x <= s.x1 + 8 && !(s.win && B.hiddenAt(this.host, s.id, { x: k.x, y: s.y - 3 }))) { k.y = s.y; k.rest = true; k.id = s.id; k.off = s.win ? k.x - s.win.x : 0; k.rot = 0; this.play('monkey.plop', 0.3); break; }
        if (k.y > this.host.h + 40) k.age = 99;
      }
      this.peels = this.peels.filter((k) => k.age < 45 && k.gone < 0.3);
    }

    // ================= touching it, like a person would
    // press on it: if the mouse moves, you are carrying it (it hangs from your cursor by one hand); if not, it was a
    // click: it laughs (tickles). Right click: a small round menu around it. Peels on the screen: click, they go.
    down(p, e, count) {
      if (this.menu) { const it = this.menuItemAt(p); this.menu = null; if (it) { this.command(it.c); this.play('monkey.chirp', 0.25, 1.2); } return; }
      const k = this.peels.find((q) => q.rest && B.inRect(p, this.peelRect(q)));
      if (k && !B.inRect(p, this.rect())) { k.gone = 0.001; this.play('monkey.plop', 0.3, 1.5); return; }
      if (!B.inRect(p, this.rect())) return;
      this.press = { p: { ...p }, t: this.t, moved: false, v: { x: 0, y: 0 }, last: { ...p } };
    }
    move(p) {
      const pr = this.press; if (!pr) return;
      const dt = Math.max(1 / 120, this.t - (pr.lt || this.t - 1 / 60)); pr.lt = this.t;
      pr.v = { x: B.lerp(pr.v.x, (p.x - pr.last.x) / dt, 0.4), y: B.lerp(pr.v.y, (p.y - pr.last.y) / dt, 0.4) }; pr.last = { ...p };
      if (!pr.moved && B.dist(p, pr.p) > 6) { pr.moved = true; this.pickUp(p); }
      if (this.acro && this.acro.kind === 'held') { this.acro.cur = { ...p }; }
    }
    up(p) {
      const pr = this.press; this.press = null; if (!pr) return;
      if (pr.moved && this.acro && this.acro.kind === 'held') return this.drop(p, pr.v);
      if (this.acro && this.acro.kind === 'nest') { this.wake(); return; }
      this.tickle();
    }
    rightClick(p) { if (this.menu) { this.menu = null; return; } this.menu = { c: { x: B.clamp(this.pose.S.x, 140, this.host.w - 140), y: Math.min(this.host.h - 110, Math.max(this.host.top + 40, this.pose.hip.y + 4 * this.F)) }, t: 0 }; this.play('monkey.chirp', 0.2, 1.3); }
    // a click: it laughs and wriggles, as if tickled
    // ================= little effects: dust where the hands catch, speed lines, a bump with stars
    puff(p, n) { (this.fx = this.fx || []).push({ k: 'puff', x: p.x, y: p.y, t: 0, life: 0.55, n, s: this.F }); }
    streaks(p, v) { (this.fx = this.fx || []).push({ k: 'streak', x: p.x, y: p.y, vx: v.x, vy: v.y, t: 0, life: 0.3, s: this.F }); }
    hurt(p) {
      this.play('monkey.thud', 0.5, 1); setTimeout(() => this.play('monkey.ouch', 0.45, B.rnd(0.95, 1.05)), 120);
      this.puff(p, 10); this.hurtT = 2.4; this.rubbed = false; this.mouthKind = 'screech'; this.mouth = 0.5;
    }
    startRub() {   // it rubs the top of its head where it hurts, wincing
      const i = B.chance(0.5) ? 1 : 0, s = i ? 1 : -1;
      this.run([
        { start: () => this.free(i, () => this.headTop(s * 0.6), 0.35, 'claw', false, 3), time: 0.35 },
        { start: () => { this.scratching = i; this.squint = 1; }, time: 1.1 },
        { start: () => { this.scratching = -1; this.squint = 0; this.regrab(i, 0.38); }, done: () => !this.ov[i] },
      ]);
    }
    drawFx(ctx) {
      for (const f of this.fx || []) {
        const u = f.t / f.life, F = f.s;
        if (f.k === 'puff') {   // small dust clouds puffing out from where the hands caught
          for (let i = 0; i < f.n; i++) { const a = Math.PI + (i / (f.n - 1)) * Math.PI, r = (3 + 10 * B.easeOut(u)) * F, q = { x: f.x + Math.cos(a) * r * 1.3, y: f.y - Math.sin(a) * r * 0.5 + 2 * F };
            B.fillCircle(ctx, q.x, q.y, (1.6 + 1.4 * u) * F, `rgba(235,228,215,${0.55 * (1 - u)})`); }
        } else if (f.k === 'streak') {   // speed lines behind it
          const d = Math.hypot(f.vx, f.vy) || 1, ux = -f.vx / d, uy = -f.vy / d; ctx.lineCap = 'round';
          for (let i = -1; i <= 1; i++) { const o = { x: -uy * i * 6 * F, y: ux * i * 6 * F }, l = (14 + 6 * (1 - Math.abs(i))) * F * (1 - u);
            ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - u)})`; ctx.lineWidth = 1.4 * F; ctx.beginPath(); ctx.moveTo(f.x + o.x + ux * 8 * F, f.y + o.y + uy * 8 * F); ctx.lineTo(f.x + o.x + ux * (8 * F + l), f.y + o.y + uy * (8 * F + l)); ctx.stroke(); }
        }
      }
      if (this.hurtT > 0 && this.pose) {   // stars turning round its head
        const h = this.pose.head, F = this.F, a = Math.min(1, this.hurtT / 0.5);
        for (let i = 0; i < 3; i++) { const g = this.t * 4 + i * TAU / 3, x = h.x + Math.cos(g) * 11 * F, y = h.y - 9 * F + Math.sin(g) * 3.5 * F, r = (1.6 + 0.4 * Math.sin(g)) * F;
          ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(g); ctx.fillStyle = '#ffd94a'; ctx.beginPath();
          for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, aa = (k / 10) * TAU - Math.PI / 2; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      }
    }
    tickle() {
      this.play('monkey.laugh', 0.5, B.rnd(0.95, 1.1));
      this.mouthKind = 'laugh'; this.mouth = 1.0; this.happyBoost = 1; this.tickleT = 1.1; this.sway.v += B.rnd(-1.5, 1.5);
      this.fl.add({ kind: 'heart', x: this.pos.x + B.rnd(-12, 12), y: this.pos.y - 30, vy: -22, sway: 12, size: 11 });
    }
    // carried: it holds your cursor with one hand and dangles, legs kicking; it grows to its full size
    pickUp(p) {
      this.menu = null; this.plan = null; this.pending = null;
      if (this.task) { this.cutIn(); this.task = null; this.ov = [null, null]; this.banana = null; }
      this.acro = null; this.asleep = false; this.headDown = 0; this.wantNest = false;
      this.beginAcro({ kind: 'held', ph: 'held', s: 1, hold: [false, true], grips: [p.x, p.x], gy: p.y, cur: { ...p }, th: 0, thV: 0, F0: this.F });
      this.mouthKind = 'hoot'; this.mouth = 0.8; this.play('monkey.ooh', 0.45, B.rnd(0.95, 1.1));
    }
    // let go: on an edge (a window, the bar) it grabs it; in the free part of the menu bar it goes home; anywhere else
    // it flies on with the speed you gave it and catches the first edge it meets
    drop(p, v) {
      const a = this.acro, gap = B.homeGap(this.host);
      if (p.y <= this.host.top + 10 && p.x >= gap.x0 && p.x <= gap.x1) {
        const hb = this.homeBar(); this.acro = null; this.mode = 'hang';
        this.pending = { bar: hb, x: B.clamp(p.x, hb.x0, hb.x1), F: this.homeF(), out: false }; this.wait = 0;
        // it is already there: it shrinks back into the bar right away
        this.bar = { ...hb }; this.gx = this.pending.x; this.F = this.pending.F; this.out = false; this.pending = null; this.sway.v = 1.5;
        this.play('monkey.grab', 0.2, 1.1); return;
      }
      const near = this.outBars().find((b) => Math.abs(p.y - b.y) < 16 && p.x >= b.x0 - 10 && p.x <= b.x1 + 10);
      if (near) { this.acro = null; this.mode = 'hang'; this.wait = B.rnd(1.5, 3); this.bar = { ...near }; this.gx = B.clamp(p.x, near.x0, near.x1); this.out = true; this.F = this.Fbig; this.sway.v = B.clamp(v.x / 300, -3, 3); this.play('monkey.grab', 0.22, 0.95); return; }
      const S = { ...this.pose.S }; this.out = true;
      if (Math.hypot(v.x, v.y) > 500) { this.play('monkey.whee', 0.45, 1.05); this.streaks(S, v); }
      this.acro = null; this.beginAcro({ kind: 'fall', ph: 'fall', s: 1, S0: S, v: { x: B.clamp(v.x, -900, 900) * 0.7, y: B.clamp(v.y, -900, 900) * 0.7 }, hold: [false, false], fromId: null });
      this.mouthKind = 'hoot'; this.mouth = 1;
    }
    // a speech bubble beside its head
    drawBubble(ctx) {
      const b = this.bubble; if (!b) return;
      const a = Math.min(1, b.t / 0.2, (3.8 - b.t) / 0.3); if (a <= 0) return;
      const h = this.pose.head, F = this.F, right = h.x < this.host.w - 260, x = h.x + (right ? 14 : -14) * F, y = Math.max(this.host.top + 26, h.y);
      ctx.save(); ctx.globalAlpha = a; ctx.font = `600 13px ${B.FONT}`;
      const w = ctx.measureText(b.text).width + 24, bx = right ? x : x - w, by = y - 16, r = 14;
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = '#fffdf8';
      ctx.beginPath(); ctx.moveTo(bx + r, by); ctx.lineTo(bx + w - r, by); ctx.quadraticCurveTo(bx + w, by, bx + w, by + r); ctx.quadraticCurveTo(bx + w, by + 2 * r, bx + w - r, by + 2 * r);
      ctx.lineTo(bx + r, by + 2 * r); ctx.quadraticCurveTo(bx, by + 2 * r, bx, by + r); ctx.quadraticCurveTo(bx, by, bx + r, by); ctx.fill();
      ctx.beginPath(); const tx = right ? bx + 8 : bx + w - 8; ctx.moveTo(tx, by + 10); ctx.lineTo(right ? x - 7 : x + 7, y + 6); ctx.lineTo(tx, by + 20); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#2a1e17'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(b.text, bx + 12, by + r + 0.5);
      ctx.restore();
    }
    // the round menu: big pictures, the same for every animal
    menuItems() {
      const bed = !!(this.acro && this.acro.kind === 'nest');
      return [{ p: 'house', l: 'Maison', c: 'house' }, { p: bed ? 'wake' : 'sleep', l: bed ? 'Réveil' : 'Dodo', c: 'sleep', on: bed }, { p: 'quiet', l: 'Chut', c: 'quiet', on: this.muted },
        { p: 'calm', l: 'Tranquille', c: 'calm', on: this.calm }, { p: 'help', l: 'Aide', c: 'help' }, { p: 'leave', l: 'Partir', c: 'leave' }];
    }
    menuPos(i, n) { const m = this.menu, a = Math.PI / 2 - (i - (n - 1) / 2) * 0.74, R = 88; return { x: m.c.x + Math.cos(a) * R, y: m.c.y + Math.sin(a) * R - 18 }; }
    menuRect() { const m = this.menu; return { x: m.c.x - 150, y: m.c.y - 30, w: 300, h: 130 }; }
    menuItemAt(p) { const its = this.menuItems(); for (let i = 0; i < its.length; i++) { const q = this.menuPos(i, its.length); if (B.dist(p, q) < 22) return its[i]; } return null; }
    drawMenu(ctx) {
      const m = this.menu; if (!m) return;
      const its = this.menuItems(), k = B.back(Math.min(1, m.t / 0.25)), hov = this.menuItemAt(this.host.mouse);
      ctx.save(); ctx.globalAlpha = Math.min(1, m.t / 0.12);
      its.forEach((it, i) => {
        const q = this.menuPos(i, its.length), c = { x: B.lerp(m.c.x, q.x, k), y: B.lerp(m.c.y, q.y, k) }, r = (hov === it ? 21 : 19) * Math.min(1, 0.4 + k * 0.6);
        ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
        B.fillCircle(ctx, c.x, c.y, r + 2, it.on ? '#e2a93a' : C.fur); ctx.shadowColor = 'transparent';
        B.fillCircle(ctx, c.x, c.y, r, it.on ? '#fff1c4' : '#fbf1dd');
        ctx.save(); B.circle(ctx, c.x, c.y, r - 1); ctx.clip(); this.drawPict(ctx, it.p, c.x, c.y, r, it.on); ctx.restore();
        it._c = c; it._r = r;
      });
      for (const it of its) { const c = it._c, r = it._r; if (!c) continue;
        { ctx.font = `${hov === it ? 700 : 600} 11px ${B.FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(it.l, c.x, c.y + r + 11); ctx.fillStyle = '#fff'; ctx.fillText(it.l, c.x, c.y + r + 11); }
      }
      ctx.restore();
    }

    // ---------------- drawing ----------------
    // The skeleton above is the same as before (same size, same movement). What changed is how the body is
    // drawn round it: every arm and leg is ONE smooth shape (no tubes, no joints showing), real hands that curl
    // over the edge, real feet, a body with a shape, a smooth tail.
    held(p) { return Math.abs(p.y - this.Y) < 0.6 && !(this.inv > 0.3); }
    armGeo(sh, hd, bend, i) {
      const F = this.F, o = this.ov[i], q0 = this.pose || {}, hold = !o && (q0.holdL !== undefined ? (i ? q0.holdR : q0.holdL) : this.held(hd)), tgt = hold ? { x: hd.x, y: hd.y + 3.4 * F } : hd, s = i ? 1 : -1;
      let k;
      if (hold) k = B.ik(sh, tgt, 10.4 * F, 10.4 * F, bend);
      else {
        // a free arm: the elbow goes out and DOWN (or up toward the hips when it hangs upside down), never across the face
        const q = this.pose || {}, dn = this.inv > 0.5 ? { x: 0, y: -1 } : { x: -(q.ax ? q.ax.x : 0), y: -(q.ax ? q.ax.y : -1) }, sd = q.sd || { x: 1, y: 0 };
        const out = o && o.pose === 'wave' ? 14 : 8, low = o && o.pose === 'wave' ? 2 : 13;
        const pole = { x: sh.x + sd.x * s * out * F + dn.x * low * F, y: sh.y + sd.y * s * out * F + dn.y * low * F };
        k = ikPole(sh, tgt, 10.4 * F, 10.4 * F, pole);
      }
      return { sh, el: k.knee, wr: k.foot, hold, bend, pose: o ? o.pose : hold ? 'grip' : 'open', wave: o ? o.wave : 0, front: !!(o && o.front) };
    }
    legGeo(root, ft, bend) {
      const F = this.F, q = this.pose, out = norm(sub(root, q.hip)), dn = { x: -q.ax.x, y: -q.ax.y };
      const cu = (q.curl || 0) > 0.3, pole = cu ? add(root, add(mul(out, 5 * F), mul(dn, -12 * F))) : add(root, add(mul(out, 12 * F), mul(dn, 3 * F))), k = ikPole(root, ft, 8 * F, 8 * F, pole);
      return { hip: root, kn: k.knee, an: k.foot, bend };
    }

    // a part filled with fur: the colour, a soft light from the top left and shade on the other side, a thin dark
    // edge, a touch of light on the lit edge, small tufts on the silhouette
    fill(ctx, outline, base, opts = {}) {
      const F = this.F;
      if (opts.tufts) this.tufts(ctx, outline, opts.tuftCol || C.furD, opts.tufts, opts.flow);
      path(ctx, outline); ctx.fillStyle = base; ctx.fill();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of outline) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2 + 1;
      ctx.save(); path(ctx, outline); ctx.clip();
      if (opts.inside) opts.inside();
      ctx.fillStyle = B.lin(ctx, cx + LIGHT.x * r, cy + LIGHT.y * r, cx - LIGHT.x * r, cy - LIGHT.y * r, [[0, 'rgba(255,236,205,0.22)'], [0.42, 'rgba(255,236,205,0)'], [0.6, 'rgba(30,12,0,0)'], [1, 'rgba(30,12,0,0.3)']]);
      ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
      ctx.translate(-LIGHT.x * 0.8 * F, -LIGHT.y * 0.8 * F); path(ctx, outline); ctx.translate(LIGHT.x * 0.8 * F, LIGHT.y * 0.8 * F);
      ctx.strokeStyle = 'rgba(255,225,180,0.28)'; ctx.lineWidth = 1 * F; ctx.stroke();
      ctx.restore();
      path(ctx, outline); ctx.strokeStyle = rgba(C.dark, 0.5); ctx.lineWidth = 0.45 * F; ctx.stroke();
    }
    // little pointed tufts on an outline, lying the way the fur goes (`flow`), outward
    tufts(ctx, outline, col, every, flow) {
      const F = this.F, n = outline.length; let ar = 0; for (let i = 0; i < n; i++) { const p = outline[i], q = outline[(i + 1) % n]; ar += p.x * q.y - q.x * p.y; }
      const sg = ar > 0 ? -1 : 1; ctx.fillStyle = col;
      for (let i = 0; i < n; i += every) {
        const p = outline[i], t = norm(sub(outline[(i + 1) % n], outline[(i - 1 + n) % n])), out = mul(perp(t), sg), fl = flow ? flow(p) : out;
        const l = (0.45 + hash(i * 7.3 + n) * 0.55) * F, w = (0.8 + hash(i * 3.1) * 0.4) * F, tip = add(p, add(mul(out, l * 0.45), mul(fl, l * 0.9)));
        ctx.beginPath(); ctx.moveTo(p.x - t.x * w - out.x * 0.5 * F, p.y - t.y * w - out.y * 0.5 * F); ctx.quadraticCurveTo(p.x + out.x * l * 0.3, p.y + out.y * l * 0.3, tip.x, tip.y); ctx.lineTo(p.x + t.x * w - out.x * 0.5 * F, p.y + t.y * w - out.y * 0.5 * F); ctx.fill();
      }
    }

    draw(ctx) {
      const onWin = this.bar && this.bar.id !== 'home' && this.bar.id !== 'menu' && !(this.acro && (this.acro.ph === 'fly' || this.acro.kind === 'fall' || this.acro.kind === 'held'));
      if (onWin) { B.behind(ctx, this.host, this.bar.id, () => this.drawAll(ctx)); return; }
      this.drawAll(ctx);
    }
    drawAll(ctx) {
      if (this.hidden) return;
      if ((this.vis == null ? 1 : this.vis) < 1) { ctx.save(); ctx.globalAlpha = Math.max(0, this.vis); this.drawAll2(ctx); ctx.restore(); this.drawFx(ctx); return; }
      this.drawAll2(ctx); this.drawFx(ctx);
    }
    drawAll2(ctx) {
      for (const k of this.peels) { if (k.rest) B.behind(ctx, this.host, k.id, () => this.drawPeel(ctx, k)); else this.drawPeel(ctx, k); }
      const F = this.F, q = this.pose, { S, hip, head, ax, sd } = q;
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      this.drawTail(ctx, q);
      // legs: the far one a touch darker; knees out (the same bend as before)
      const legs = () => { for (const [sx, ft] of [[-1, q.fl], [1, q.fr]]) { const root = { x: hip.x + sd.x * sx * 3.4 * F, y: hip.y + sd.y * sx * 3.4 * F }; this.drawLeg(ctx, this.legGeo(root, ft, -sx), sx); } };
      const L = this.armGeo(q.shL, q.hl, -1, 0), R = this.armGeo(q.shR, q.hr, 1, 1);
      if ((q.curl || 0) > 0.35) {   // curled up: the body, the knees in front of it, the arms round the knees, the head on top
        this.drawTorso(ctx, q); legs(); this.drawArm(ctx, L, -1); this.drawArm(ctx, R, 1); this.drawHead(ctx, head, Math.atan2(ax.x, -ax.y));
        ctx.restore(); this.fl.draw(ctx); this.drawBubble(ctx); this.drawMenu(ctx); return;
      }
      legs();
      // an arm that comes in front (to eat, to scratch its side): the upper arm stays behind the head, only the
      // forearm and the hand come over the body and the face
      this.drawArm(ctx, L, -1, L.front ? 'upper' : 'all'); this.drawArm(ctx, R, 1, R.front ? 'upper' : 'all');
      this.drawTorso(ctx, q);
      this.drawHead(ctx, head, Math.atan2(ax.x, -ax.y));
      if (L.front) this.drawArm(ctx, L, -1, 'lower'); if (R.front) this.drawArm(ctx, R, 1, 'lower');
      ctx.restore();
      this.fl.draw(ctx);
      this.drawBubble(ctx);
      this.drawMenu(ctx);
    }

    // a limb = two rounded segments and a round joint, filled as ONE shape: the dark edge is drawn under the fill
    // (so no seam shows where the pieces meet) and the elbow / knee stays round however far it folds
    fillUnion(ctx, shapes, base, flow, tuftCol) {
      const F = this.F;
      for (const o of shapes) this.tufts(ctx, o, tuftCol, 4, flow);
      ctx.strokeStyle = rgba(C.dark, 0.5); ctx.lineWidth = 0.9 * F; ctx.lineJoin = 'round';
      for (const o of shapes) { path(ctx, o); ctx.stroke(); }
      ctx.fillStyle = base; for (const o of shapes) { path(ctx, o); ctx.fill(); }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of shapes) for (const p of o) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2 + 1;
      ctx.save(); ctx.beginPath(); for (const o of shapes) { const n = o.length; let m = mid(o[n - 1], o[0]); ctx.moveTo(m.x, m.y); for (let i = 0; i < n; i++) { m = mid(o[i], o[(i + 1) % n]); ctx.quadraticCurveTo(o[i].x, o[i].y, m.x, m.y); } ctx.closePath(); } ctx.clip('nonzero');
      ctx.fillStyle = B.lin(ctx, cx + LIGHT.x * r, cy + LIGHT.y * r, cx - LIGHT.x * r, cy - LIGHT.y * r, [[0, 'rgba(255,236,205,0.22)'], [0.42, 'rgba(255,236,205,0)'], [0.6, 'rgba(30,12,0,0)'], [1, 'rgba(30,12,0,0.3)']]);
      ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
      ctx.restore();
    }
    disc(c, r, n = 14) { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; o.push(V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)); } return o; }

    drawArm(ctx, g, s, part = 'all') {
      const F = this.F, { sh, el, wr } = g, root = add(sh, mul(norm(sub(sh, el)), 1.6 * F));
      const upper = limbShape([root, sh, el], (u) => { const w = keyed([[0, 2.9], [0.4, 2.65], [0.7, 2.45], [1, 2.1]], u) * F, bul = keyed([[0.2, 0], [0.55, 0.35], [0.95, 0]], u) * F; return g.bend * s > 0 ? [w + bul, w] : [w, w + bul]; });
      const fore = limbShape([el, wr], (u) => { const w = keyed([[0, 2.05], [0.3, 2.15], [0.8, 1.6], [1, 1.35]], u) * F; return [w, w]; }, 4);
      const elbow = this.disc(el, 2.1 * F);
      const col = B.lin(ctx, sh.x, sh.y, wr.x, wr.y, [[0, C.fur], [0.55, C.fur], [1, shade(C.fur, 0.88)]]);
      const flow = (p) => norm(sub(dist(p, sh) < dist(sh, el) ? el : wr, dist(p, sh) < dist(sh, el) ? sh : el));
      const shapes = part === 'upper' ? [upper.outline, elbow] : part === 'lower' ? [fore.outline, elbow] : [upper.outline, elbow, fore.outline];
      this.fillUnion(ctx, shapes, col, flow, C.fur);
      if (part !== 'upper') {   // the soft fold inside the elbow, deeper the more it folds
        const a1 = norm(sub(sh, el)), a2 = norm(sub(wr, el)), fold = Math.max(0, (1 + dot(a1, a2)) / 2), inn = norm(add(a1, a2));
        if (fold > 0.05) { const c = add(el, mul(inn, 1.5 * F)), t = perp(inn); ctx.strokeStyle = `rgba(25,12,4,${0.15 + fold * 0.3})`; ctx.lineWidth = 0.45 * F; ctx.beginPath(); ctx.moveTo(c.x - t.x * 1.2 * F, c.y - t.y * 1.2 * F); ctx.quadraticCurveTo(c.x - inn.x * 0.6 * F, c.y - inn.y * 0.6 * F, c.x + t.x * 1.2 * F, c.y + t.y * 1.2 * F); ctx.stroke(); }
        this.drawHand(ctx, g, s);
      }
    }

    drawLeg(ctx, g, sx) {
      const F = this.F, { hip, kn, an } = g, root = add(hip, mul(norm(sub(hip, kn)), 2.2 * F));
      const thigh = limbShape([root, hip, kn], (u) => { const w = keyed([[0, 3.6], [0.4, 3.2], [1, 2.35]], u) * F; return [w, w]; });
      const shin = limbShape([kn, an], (u) => { const w = keyed([[0, 2.3], [0.35, 2.5], [1, 1.5]], u) * F, calf = keyed([[0.1, 0], [0.4, 0.35], [0.85, 0]], u) * F; return [w + calf, w]; }, 4);
      const col = sx < 0 ? shade(C.fur, 0.84) : C.fur;
      const flow = (p) => norm(sub(dist(p, hip) < dist(hip, kn) ? kn : an, dist(p, hip) < dist(hip, kn) ? hip : kn));
      this.fillUnion(ctx, [thigh.outline, this.disc(kn, 2.35 * F), shin.outline], col, flow, col);
      this.drawFoot(ctx, g, sx);
    }

    drawTorso(ctx, q) {
      const F = this.F, { S, hip } = q, ax = norm(sub(hip, S)), sd = V(-ax.y, ax.x), br = 1 + Math.sin(this.t * TAU / 3.2) * 0.02;   // down the body, and across it
      const T = B.dist(S, hip) / F;   // shoulders to hips, as the movement sets it
      const toW = (x, y) => add(S, add(mul(sd, x * F), mul(ax, y * F)));
      const prof = [[-2.6, 4.8], [-0.6, 7.2], [2.2, 8.1], [5.2, 8.0] , [T * 0.62, 7.0], [T * 0.82, 7.4], [T, 6.6], [T + 2.6, 4.8], [T + 4.2, 2.2]];
      const right = prof.map(([y, w], i) => toW(w * (i > 0 && i < 6 ? br : 1), y)), left = prof.map(([y, w], i) => toW(-w * (i > 0 && i < 6 ? br : 1), y)).reverse();
      const outline = [...right, toW(0, T + 4.8), ...left, toW(0, -3.4)];
      const inside = () => {
        // the pale chest and belly: one soft shape whose edge melts into the brown fur
        const c = toW(0, T * 0.45), rx = 5.6 * F, ry = (T * 0.5 + 1.6) * F;
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(ax.y, ax.x) - Math.PI / 2);
        ctx.fillStyle = B.rad(ctx, -0.8 * F, -1.4 * F, 0, Math.max(rx, ry), B.prestige(this.host) ? [[0, rgba(C.furL, 0.9)], [0.62, rgba(C.furL, 0.55)], [1, rgba(C.furL, 0)]] : [[0, rgba(C.face, 1)], [0.62, rgba(C.faceD, 0.95)], [0.86, rgba(C.faceD, 0.35)], [1, rgba(C.faceD, 0)]]);
        ctx.scale(rx / ry, 1); B.circle(ctx, 0, 0, ry * 1.08); ctx.fill();
        ctx.restore();
        // the fur combed down over the edge of the pale part
        ctx.lineWidth = 0.35 * F;
        for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = Math.cos(a) * 5.3, y = T * 0.45 + Math.sin(a) * (T * 0.5 + 1.3), p = toW(x, y), e = toW(x * 1.04, y + 1.3);
          ctx.strokeStyle = rgba(i % 2 ? C.fur : C.furD, 0.5); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(e.x, e.y); ctx.stroke(); }
        // the shadow under the head
        const hc = toW(0, -1.2); ctx.fillStyle = B.rad(ctx, hc.x, hc.y, 0, 6.5 * F, [[0, 'rgba(30,14,4,0.38)'], [1, 'rgba(30,14,4,0)']]); ctx.fillRect(hc.x - 8 * F, hc.y - 8 * F, 16 * F, 16 * F);
      };
      this.fill(ctx, outline, B.rad(ctx, toW(-2.5, 3).x, toW(-2.5, 3).y, 1, (T + 6) * F, [[0, C.furL], [0.55, C.fur], [1, C.furD]]), { inside, tufts: 3, flow: () => ax, tuftCol: C.fur });
    }

    // a hand: holding the edge (the fingers curl over it, only the knuckles and the tips show), or free (palm, four
    // fingers, a thumb), round the banana when it eats
    drawHand(ctx, g, s) {
      const F = this.F, mth = g.pose === 'banana' ? this.mouthAt() : null;
      // holding: fingers up over the edge; the banana hand turns the fruit toward the mouth; otherwise along the forearm
      const ang = g.hold ? -Math.PI / 2 : mth ? Math.atan2(mth.y - g.wr.y, mth.x - g.wr.x) : Math.atan2(g.wr.y - g.el.y, g.wr.x - g.el.x) + (g.wave || 0);
      ctx.save(); ctx.translate(g.wr.x, g.wr.y); ctx.rotate(ang + Math.PI / 2); ctx.scale(F, F);
      const dark = shade(C.fur, 0.75);
      if (g.hold) {
        ctx.fillStyle = dark; B.ellipse(ctx, 0, -1.2, 2.25, 2.1); ctx.fill();
        ctx.fillStyle = B.rad(ctx, -0.6, -1.9, 0.2, 2.6, [[0, C.furL], [1, C.fur]]); B.ellipse(ctx, 0, -1.25, 1.95, 1.8); ctx.fill();
        for (let i = 0; i < 4; i++) {   // knuckles, then the finger tips over the edge
          const x = -1.5 + i * 1.0, top = -3.6 + (i === 0 || i === 3 ? 0.3 : 0);
          ctx.fillStyle = dark; B.ellipse(ctx, x, top + 0.5, 0.62, 1.05); ctx.fill();
          ctx.fillStyle = C.furL; B.ellipse(ctx, x - 0.1, top + 0.3, 0.38, 0.6); ctx.fill();
          ctx.fillStyle = C.faceD; B.ellipse(ctx, x, top - 0.45, 0.46, 0.38); ctx.fill();
        }
        ctx.fillStyle = dark; B.ellipse(ctx, s * 1.85, -0.3, 0.75, 1.15, -s * 0.4); ctx.fill();   // the thumb, under, on the outside
      } else {
        const curl = g.pose === 'banana' ? 0.95 : g.pose === 'claw' ? 0.75 : g.pose === 'wave' ? 0.05 : 0.35;
        if (g.pose === 'banana' && this.banana) this.drawBanana(ctx, s, 'body');
        ctx.fillStyle = dark; B.ellipse(ctx, 0, -1.3, 2.15, 2.05); ctx.fill();
        ctx.fillStyle = B.rad(ctx, -0.4, -1.5, 0.2, 2.2, [[0, mix(C.face, '#ffffff', 0.2)], [1, C.faceD]]); B.ellipse(ctx, 0, -1.3, 1.65, 1.6); ctx.fill();
        ctx.strokeStyle = rgba(C.furD, 0.35); ctx.lineWidth = 0.16; ctx.beginPath(); ctx.moveTo(-1.1, -1.8); ctx.quadraticCurveTo(0, -1.1, 1.1, -2.0); ctx.stroke();
        for (let i = 0; i < 4; i++) {
          let p = V(-1.4 + i * 0.93, -2.8), a = -Math.PI / 2 + (i - 1.5) * 0.1; const Ls = [1.35, 1.1, 0.85].map((l, j) => l * (i === 0 || i === 3 ? 0.86 : 1) * (1 - curl * (0.25 + j * 0.25)));
          const pts = [p]; for (let j = 0; j < 3; j++) { a -= s * curl * (j ? 0.32 : 0.12); p = add(p, V(Math.cos(a) * Ls[j], Math.sin(a) * Ls[j])); pts.push(p); }
          ctx.strokeStyle = dark; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const k of pts) ctx.lineTo(k.x, k.y); ctx.stroke();
          ctx.strokeStyle = C.faceD; ctx.lineWidth = 0.62; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const k of pts) ctx.lineTo(k.x, k.y); ctx.stroke();
        }
        const tb = V(-s * 1.7, -1.1), ta = -Math.PI / 2 - s * (0.85 - curl * 0.5), t1 = add(tb, V(Math.cos(ta) * 1.3, Math.sin(ta) * 1.3)), t2 = add(t1, V(Math.cos(ta + s * curl) * 0.95, Math.sin(ta + s * curl) * 0.95));
        ctx.strokeStyle = dark; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.moveTo(tb.x, tb.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
        ctx.strokeStyle = C.faceD; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(tb.x, tb.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
        if (g.pose === 'banana' && this.banana) this.drawBanana(ctx, s, 'strips');
      }
      ctx.restore();
    }

    drawFoot(ctx, g, sx) {
      const F = this.F, ang = Math.atan2(g.an.y - g.kn.y, g.an.x - g.kn.x);
      ctx.save(); ctx.translate(g.an.x, g.an.y); ctx.rotate(ang - Math.PI / 2); ctx.scale(F, F);
      // the toes point down the shin; a long sole, four toes, the big toe set apart like a thumb
      const dark = shade(C.fur, 0.72);
      ctx.fillStyle = dark; B.ellipse(ctx, 0, 1.7, 1.9, 2.6); ctx.fill();
      ctx.fillStyle = B.rad(ctx, -0.4, 1, 0.2, 2.6, [[0, C.furL], [1, C.fur]]); B.ellipse(ctx, 0, 1.6, 1.55, 2.2); ctx.fill();
      for (let i = 0; i < 4; i++) {
        let p = V(-1.1 + i * 0.78 + sx * 0.2, 3.6), a = Math.PI / 2 + (i - 1.5) * 0.13;
        const pts = [p]; for (let j = 0; j < 2; j++) { a += 0.25 * sx; p = add(p, V(Math.cos(a) * 1.05, Math.sin(a) * 1.05)); pts.push(p); }
        ctx.strokeStyle = dark; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const k of pts) ctx.lineTo(k.x, k.y); ctx.stroke();
        ctx.strokeStyle = C.faceD; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (const k of pts) ctx.lineTo(k.x, k.y); ctx.stroke();
      }
      const tb = V(-sx * 1.6, 1.6), t1 = add(tb, V(-sx * 1.2, 1.0)), t2 = add(t1, V(-sx * 0.2, 1.0));
      ctx.strokeStyle = dark; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(tb.x, tb.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
      ctx.strokeStyle = C.faceD; ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(tb.x, tb.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
      ctx.restore();
    }

    drawTail(ctx, q) {
      const F = this.F; if (!this.rope) return;
      const tail = this.rope.map((n) => ({ x: n.x, y: n.y }));
      const shp = limbShape(tail, (u) => { const w = keyed([[0, 2.2], [0.3, 1.75], [0.85, 1.15], [1, 0.8]], u) * F; return [w, w]; }, 3);
      this.fill(ctx, shp.outline, B.lin(ctx, tail[0].x, tail[0].y, tail[tail.length - 1].x, tail[tail.length - 1].y, [[0, C.fur], [1, shade(C.fur, 0.8)]]), { tufts: 5, tuftCol: shade(C.fur, 0.9), flow: (p) => norm(sub(tail[tail.length - 1], tail[0])) });
    }

    drawHead(ctx, c, rot) {
      const F = this.F, hd = this.headDown || 0, lx = this.look.x * 1.5 * (1 - hd), ly = this.look.y * 1.1 * (1 - hd) + hd * 1.6;
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(rot); ctx.scale(F, F);
      // the ears: a rim of fur, the shell lit at the front, a fold
      for (const s of [-1, 1]) {
        B.fillCircle(ctx, s * 7.7, 0.4, 3.2, C.furD);
        B.fillCircle(ctx, s * 7.75, 0.45, 2.45, B.rad(ctx, s * 7.4, -0.3, 0.2, 2.6, [[0, mix(C.pink, '#ffffff', 0.25)], [0.7, C.pink], [1, shade(C.pink, 0.7)]]));
        ctx.strokeStyle = rgba(shade(C.pink, 0.55), 0.7); ctx.lineWidth = 0.32; ctx.beginPath(); ctx.arc(s * 8.0, 0.7, 1.15, s > 0 ? -1.2 : 1.9, s > 0 ? 1.4 : 4.4); ctx.stroke();
      }
      // the ruff round the cheeks and chin, two rows
      for (const [row, r0, r1, n] of [[0, 7.2, 9.3, 22], [1, 7.0, 8.6, 18]]) for (let i = 0; i < n; i++) {
        const a = 0.18 + (i / (n - 1)) * (Math.PI - 0.36) + row * 0.07, rr = r1 + hash(i + row * 40) * 0.8;
        ctx.fillStyle = row ? (i % 2 ? C.fur : C.furL) : shade(C.fur, 0.8); ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.17) * r0, Math.sin(a - 0.17) * r0); ctx.quadraticCurveTo(Math.cos(a - 0.05) * (r0 + rr) / 2, Math.sin(a - 0.05) * (r0 + rr) / 2, Math.cos(a + 0.04) * rr, Math.sin(a + 0.04) * rr); ctx.lineTo(Math.cos(a + 0.17) * r0, Math.sin(a + 0.17) * r0); ctx.fill();
      }
      B.fillCircle(ctx, 0, 0, 8.3, C.furD); B.fillCircle(ctx, 0, 0, 7.75, B.rad(ctx, -2.2, -3.2, 0.5, 9, [[0, C.furL], [0.55, C.fur], [1, C.furD]]));
      // the dark cap, its point down the forehead, a tuft on top
      ctx.save();
      ctx.fillStyle = B.rad(ctx, -2, -6, 0.5, 8, [[0, shade(C.cap, 1.7)], [0.6, C.cap], [1, shade(C.cap, 0.8)]]);
      ctx.beginPath(); ctx.moveTo(-7.0, -2.6); ctx.bezierCurveTo(-7.2, -7.6, -3.6, -9.4, 0, -9.4); ctx.bezierCurveTo(3.6, -9.4, 7.2, -7.6, 7.0, -2.6);
      ctx.bezierCurveTo(5.4, -4.8, 3.0, -5.0, 1.2, -4.4); ctx.quadraticCurveTo(0.3, -3.6, 0, -3.0); ctx.quadraticCurveTo(-0.3, -3.6, -1.2, -4.4); ctx.bezierCurveTo(-3.0, -5.0, -5.4, -4.8, -7.0, -2.6); ctx.fill();
      ctx.clip(); ctx.lineWidth = 0.22; ctx.lineCap = 'round';
      for (let i = 0; i < 20; i++) { const x = -6 + i * 0.63, y = -4.6 - Math.cos(x / 7 * 1.4) * 3.2; ctx.strokeStyle = i % 3 ? 'rgba(120,85,55,0.45)' : 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x * 1.02, y - 1, x * 1.06, y - 2.2); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = C.cap; for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.8; ctx.beginPath(); ctx.moveTo(x - 0.6, -9.0); ctx.quadraticCurveTo(x, -9.8 - hash(i) * 0.3, x + 0.5 + (i - 1.5) * 0.25, -10.1 - hash(i + 3) * 0.3); ctx.lineTo(x + 0.6, -9.0); ctx.fill(); }
      // the pale face: two rounds for the eyes, one for the muzzle, merged into one soft shape
      ctx.save(); ctx.translate(lx * 0.5, ly * 0.4);
      ctx.fillStyle = B.rad(ctx, -1, -0.6, 0.4, 7, [[0, mix(C.face, '#ffffff', 0.35)], [0.55, C.face], [1, C.faceD]]);
      ctx.beginPath(); ctx.arc(-2.7, -0.6, 3.45, 0, TAU); ctx.moveTo(6.15, -0.6); ctx.arc(2.7, -0.6, 3.45, 0, TAU); ctx.moveTo(4.8, 3); ctx.ellipse(0, 3, 4.8, 3.7, 0, 0, TAU); ctx.fill('nonzero');
      ctx.fillStyle = 'rgba(150,100,60,0.16)'; for (const s of [-1, 1]) { B.ellipse(ctx, s * 2.7, -2.6, 2.6, 0.9, s * 0.1); ctx.fill(); }   // under the brow
      B.fillEllipse(ctx, 0, 4.4, 3.6, 1.9, B.rad(ctx, 0, 3.9, 0.2, 3.7, [[0, C.face], [1, C.faceD]]));   // the muzzle
      const shut = Math.max(Math.sin(this.blink * Math.PI), this.happy * 0.95, (this.squintV || 0) * 0.62, this.asleep ? 1 : 0, this.mouthKind === 'laugh' && this.mouth > 0.2 ? 1 : 0);
      for (const s of [-1, 1]) {
        const ex = s * 2.7, ey = -0.7;
        if (shut > 0.6) { ctx.strokeStyle = C.dark; ctx.lineWidth = 0.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - 1.3, -0.5); ctx.quadraticCurveTo(ex, -1.7, ex + 1.3, -0.5); ctx.stroke(); continue; }
        const ix = ex + lx * 0.4, iy = ey + ly * 0.3, sy = 1 - shut * 0.5;
        B.fillEllipse(ctx, ix, iy, 1.85, 2.0 * sy, B.rad(ctx, ix - 0.3, iy - 0.5, 0.1, 2.1, [[0, '#c48a3a'], [0.55, '#7f4d1a'], [1, '#3e2208']]));
        B.fillEllipse(ctx, ix + lx * 0.1, iy + ly * 0.1, 1.1, 1.25 * sy, C.dark);
        B.fillCircle(ctx, ix - 0.5, iy - 0.6, 0.48, '#fff'); B.fillCircle(ctx, ix + 0.55, iy + 0.55, 0.2, 'rgba(255,255,255,0.7)');
        ctx.strokeStyle = C.dark; ctx.lineWidth = 0.42; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(ex, ey + 0.1, 2.0, 2.15 * sy, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      }
      ctx.strokeStyle = C.furD; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { const up = this.happy * 0.6 - (this.mouth > 0.3 ? 0.7 : 0); ctx.beginPath(); ctx.moveTo(s * 1.3, -3.5 - up * 0.3 + (this.mouth > 0.3 ? 0.9 : 0)); ctx.quadraticCurveTo(s * 2.9, -4.2 - up * 0.3, s * 4.3, -3.0 - up * 0.2); ctx.stroke(); }   // the brows
      // the nose: a small lit tip, two nostrils, the line down to the lip
      B.fillEllipse(ctx, 0, 2.1, 1.3, 0.7, 'rgba(150,95,60,0.4)'); B.fillEllipse(ctx, -0.2, 1.8, 0.6, 0.3, 'rgba(255,240,220,0.6)');
      B.fillEllipse(ctx, -0.65, 2.35, 0.42, 0.3, C.dark, -0.3); B.fillEllipse(ctx, 0.65, 2.35, 0.42, 0.3, C.dark, 0.3);
      ctx.strokeStyle = 'rgba(120,75,45,0.45)'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(0, 2.7); ctx.lineTo(0, 3.7); ctx.stroke();
      if (this.cheek > 0.01) for (const s of [-1, 1]) B.fillEllipse(ctx, s * (3.4 + this.cheek * 0.5), 4.2, 1.3 + this.cheek * 0.6, 1.1 + this.cheek * 0.4, rgba(mix(C.face, '#ffffff', 0.15), 0.85 * this.cheek));
      this.drawMouth(ctx, 0, 4.4 + (this.chew > 0 ? Math.abs(Math.sin(this.chew * 18)) * 0.35 : 0));
      B.fillEllipse(ctx, 0, 6.2, 1.6, 0.55, 'rgba(160,110,70,0.25)');
      for (const s of [-1, 1]) B.fillEllipse(ctx, s * 3.6, 2.6, 1.1, 0.7, 'rgba(235,140,120,0.2)');
      ctx.restore(); ctx.restore();
    }

    drawMouth(ctx, x, y) {
      const o = Math.min(1, this.mouth * 2.2), k = this.mouthKind, hp = this.happy;
      ctx.lineCap = 'round';
      if (o < 0.06 || k === 'smile') {
        ctx.strokeStyle = C.dark; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 2.1, y - 0.3); ctx.quadraticCurveTo(x, y + 1.0 + hp * 0.8, x + 2.1, y - 0.3); ctx.stroke();
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * 2.25, y - 0.5, 0.35, s > 0 ? 0.6 : 1.6, s > 0 ? 1.6 : 2.6); ctx.stroke(); }
        return;
      }
      if (k === 'hoot') { B.fillEllipse(ctx, x, y + 0.4, 1.05 + o * 0.25, 0.9 + o * 0.5, C.lip); B.fillEllipse(ctx, x, y + 0.45, 0.6 + o * 0.2, 0.45 + o * 0.45, C.mouth); return; }
      if (k === 'laugh') {   // a big open smile
        ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.moveTo(x - 2.3, y - 0.3); ctx.quadraticCurveTo(x, y + 0.1, x + 2.3, y - 0.3); ctx.quadraticCurveTo(x + 1.9, y + 2.6 * o, x, y + 2.8 * o); ctx.quadraticCurveTo(x - 1.9, y + 2.6 * o, x - 2.3, y - 0.3); ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = C.teeth; ctx.fillRect(x - 2.3, y - 0.6, 4.6, 0.8); ctx.fillStyle = C.tongue; B.ellipse(ctx, x, y + 2.5 * o, 1.4, 0.9 * o); ctx.fill(); ctx.restore();
        return;
      }
      const w = k === 'screech' ? 2.3 : 1.7, h = (k === 'screech' ? 1.9 : 1.3) * o;
      ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 0.5, x + w, y); ctx.quadraticCurveTo(x + w * 0.8, y + h * 1.4, x, y + h * 1.5); ctx.quadraticCurveTo(x - w * 0.8, y + h * 1.4, x - w, y); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = C.teeth; ctx.fillRect(x - w, y - 0.6, w * 2, 0.75);
      if (k === 'screech') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 1.3, y); ctx.lineTo(x + s * 1.05, y + 0.9); ctx.lineTo(x + s * 0.8, y); ctx.fill(); } ctx.fillRect(x - w, y + h * 1.5 - 0.6, w * 2, 0.7); }
      ctx.fillStyle = C.tongue; B.ellipse(ctx, x, y + h * 1.45, w * 0.6, h * 0.5); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = C.lip; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 0.5, x + w, y); ctx.stroke();
    }
    crumbs() { const m = this.mouthAt(); for (let i = 0; i < 5; i++) this.fl.add({ text: '•', x: m.x + B.rnd(-4, 4), y: m.y + 4, vx: B.rnd(-30, 30), vy: B.rnd(10, 40), life: 0.7, size: B.rnd(5, 8), color: '#f6ecc6', outline: 'rgba(120,90,40,0.5)' }); }
    // ---------- the banana (in the hand's frame: fingers up, held by its lower third, curving outward)
    // part 'body': the fruit (skin below the peel line, flesh above it once peeled); part 'strips': the three strips
    // of peel (upright round the top while closed, hanging round the fist once pulled down), drawn over the fingers
    bananaGeo(s) {
      const L = 10.6, tb = 2.1, n = 18, c = [], w = [];
      for (let i = 0; i <= n; i++) { const t = i / n; c.push({ x: s * 1.9 * Math.sin(Math.PI * t * 0.85), y: B.lerp(tb, -L, t) }); w.push(Math.max(0.36, 1.45 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * t)), 0.5))); }
      return { c, w, n, tp: 0.45 };
    }
    bananaPart(g, t0, t1, k = 1) {   // an outline of the banana between t0 and t1, k = how much of its width
      const P = [], Q = [], n = g.n;
      for (let i = 0; i <= 12; i++) {
        const t = B.lerp(t0, t1, i / 12), f = t * n, j = Math.min(n - 1, Math.floor(f)), u = f - j, a = g.c[j], b = g.c[j + 1];
        const c = { x: B.lerp(a.x, b.x, u), y: B.lerp(a.y, b.y, u) }, d = norm({ x: b.x - a.x, y: b.y - a.y }), nn = { x: -d.y, y: d.x }, w = B.lerp(g.w[j], g.w[j + 1], u) * k;
        P.push({ x: c.x + nn.x * w, y: c.y + nn.y * w }); Q.push({ x: c.x - nn.x * w, y: c.y - nn.y * w });
      }
      return P.concat(Q.reverse());
    }
    bananaAt(g, t) { const f = t * g.n, j = Math.min(g.n - 1, Math.floor(f)), u = f - j, a = g.c[j], b = g.c[j + 1]; return { p: { x: B.lerp(a.x, b.x, u), y: B.lerp(a.y, b.y, u) }, d: norm({ x: b.x - a.x, y: b.y - a.y }), w: B.lerp(g.w[j], g.w[j + 1], u) }; }
    drawBanana(ctx, s, part) {
      const b = this.banana, g = this.bananaGeo(s), open = b.peel + (b.peelT || 0), tTop = 1 - b.bites * 0.17;
      ctx.save(); ctx.translate(-s * 0.15, -2.5);
      const fill = (P) => { ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y); ctx.closePath(); };
      const skin = (a0, a1) => { const m = this.bananaAt(g, (a0 + a1) / 2), nn = { x: -m.d.y, y: m.d.x }, gr = B.lin(ctx, m.p.x - nn.x * 1.2, m.p.y - nn.y * 1.2, m.p.x + nn.x * 1.2, m.p.y + nn.y * 1.2, [[0, '#c8921a'], [0.3, '#f2cf3c'], [0.55, '#fbe25a'], [1, '#d9a51e']]); return gr; };
      if (part === 'body') {
        // below the peel line: the skin, its ridges, a few brown speckles, the dark tip at the bottom
        const low = this.bananaPart(g, 0, g.tp + 0.02); fill(low); ctx.fillStyle = skin(0, g.tp); ctx.fill();
        ctx.strokeStyle = 'rgba(150,100,15,0.5)'; ctx.lineWidth = 0.13; for (const k of [-0.35, 0.35]) { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const m = this.bananaAt(g, 0.04 + (g.tp - 0.04) * i / 8), nn = { x: -m.d.y, y: m.d.x }; const q = { x: m.p.x + nn.x * m.w * k, y: m.p.y + nn.y * m.w * k }; if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.stroke(); }
        for (const [t, o] of [[0.12, 0.3], [0.22, -0.4], [0.33, 0.1]]) { const m = this.bananaAt(g, t), nn = { x: -m.d.y, y: m.d.x }; B.fillCircle(ctx, m.p.x + nn.x * m.w * o, m.p.y + nn.y * m.w * o, 0.11, 'rgba(110,70,20,0.6)'); }
        const e0 = this.bananaAt(g, 0); B.fillCircle(ctx, e0.p.x, e0.p.y + 0.15, 0.36, '#4a3010'); B.fillCircle(ctx, e0.p.x, e0.p.y + 0.05, 0.2, '#2a1a06');
        const band = (t0, t1, off, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const m = this.bananaAt(g, B.lerp(t0, t1, i / 10)), nn = { x: -m.d.y, y: m.d.x }, q = { x: m.p.x + nn.x * m.w * off * s, y: m.p.y + nn.y * m.w * off * s }; if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.stroke(); };
        band(0.06, g.tp, -0.45, 0.5, 'rgba(255,250,200,0.55)'); band(0.05, g.tp, 0.62, 0.45, 'rgba(150,95,10,0.35)');   // the lit facet, the shaded one
        // above it: the white flesh where the strips are pulled down, shorter after each bite (tooth marks on top)
        if (open > 0.02) {
          const fl = this.bananaPart(g, g.tp - 0.02, tTop, 0.78); fill(fl);
          const m = this.bananaAt(g, (g.tp + tTop) / 2), nn = { x: -m.d.y, y: m.d.x };
          ctx.fillStyle = B.lin(ctx, m.p.x - nn.x, m.p.y - nn.y, m.p.x + nn.x, m.p.y + nn.y, [[0, '#e6d49c'], [0.45, '#fdf4d6'], [1, '#e2cf94']]); ctx.fill();
          ctx.strokeStyle = 'rgba(200,175,110,0.45)'; ctx.lineWidth = 0.08; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const q = this.bananaAt(g, B.lerp(g.tp, tTop - 0.02, i / 6)).p; if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.stroke();
          ctx.strokeStyle = 'rgba(214,190,120,0.5)'; ctx.lineWidth = 0.07; for (const o of [-0.5, 0.45]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const m = this.bananaAt(g, B.lerp(g.tp, tTop - 0.03, i / 6)), nn = { x: -m.d.y, y: m.d.x }, q = { x: m.p.x + nn.x * m.w * 0.78 * o, y: m.p.y + nn.y * m.w * 0.78 * o }; if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); } ctx.stroke(); }
          if (b.bites > 0) { const tt = this.bananaAt(g, tTop), tn = { x: -tt.d.y, y: tt.d.x }; for (const o of [-0.45, 0.05, 0.5]) B.fillCircle(ctx, tt.p.x + tn.x * tt.w * o + tt.d.x * 0.1, tt.p.y + tn.y * tt.w * o + tt.d.y * 0.1, 0.3, 'rgba(236,222,180,1)'); }
        }
      } else {
        // the three strips: each turns from upright (closed round the top) to hanging down round the fist
        const base = this.bananaAt(g, g.tp), nn = { x: -base.d.y, y: base.d.x }, up = Math.atan2(base.d.y, base.d.x), Ls = 10.6 * (1 - g.tp) + 0.4;
        for (let k = 0; k < 3; k++) {
          const o = B.clamp(open - k, 0, 1), e = B.easeInOut(o), side = (k - 1) || (s * 0.3);
          if (o <= 0.001 && open > 0.02 && false) continue;
          const root = { x: base.p.x + nn.x * base.w * 0.62 * (k - 1), y: base.p.y + nn.y * base.w * 0.62 * (k - 1) };
          const ang = B.lerp(up + (k - 1) * 0.12, Math.PI / 2 + side * 0.75, e), bend = B.lerp(0, side * 0.9, e);
          const dir = { x: Math.cos(ang), y: Math.sin(ang) }, tip = { x: root.x + dir.x * Ls, y: root.y + dir.y * Ls }, mid = { x: (root.x + tip.x) / 2 - dir.y * bend, y: (root.y + tip.y) / 2 + dir.x * bend };
          const ww = base.w * 0.48, pts = B.qpts(root, mid, tip, 8);
          B.taper(ctx, pts, ww * 2, ww * 0.55, o > 0.5 ? '#f1cf43' : skin(g.tp, 1));
          if (o > 0.35) { B.taper(ctx, pts, ww * 1.35, ww * 0.3, `rgba(255,246,210,${Math.min(1, (o - 0.35) * 2.5)})`); ctx.strokeStyle = `rgba(222,200,140,${Math.min(0.6, (o - 0.35) * 2)})`; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(pts[1].x, pts[1].y); for (const q of pts.slice(2, -2)) ctx.lineTo(q.x, q.y); ctx.stroke(); }   // the pale inside of the peel, a fibre
          B.fillCircle(ctx, tip.x, tip.y, ww * 0.42, '#6a4512');   // a brown tip
          if (o < 0.5) { ctx.strokeStyle = 'rgba(150,100,15,0.35)'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.moveTo(pts[1].x, pts[1].y); for (const q of pts.slice(2, -1)) ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        if (open < 0.05) {   // closed: the stem on top
          const t1 = this.bananaAt(g, 1); ctx.fillStyle = '#5b4a18'; ctx.save(); ctx.translate(t1.p.x, t1.p.y); ctx.rotate(Math.atan2(t1.d.y, t1.d.x) + Math.PI / 2); ctx.fillRect(-0.36, -1.6, 0.72, 1.7); ctx.fillStyle = '#7a6624'; ctx.fillRect(-0.36, -1.6, 0.25, 1.7); ctx.fillStyle = '#2e220a'; ctx.fillRect(-0.42, -1.8, 0.84, 0.38); ctx.restore();
        }
      }
      ctx.restore();
    }
    // the thrown peel: the three strips spread round the dark bottom, the pale inside up
    drawPeel(ctx, k) {
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot); const sc = (k.gone > 0 ? 1 + k.gone * 2 : 1) * (k.k || 1) * this.Fbig * 1.5; ctx.scale(sc, sc);
      ctx.globalAlpha = (k.gone > 0 ? 1 - k.gone / 0.3 : 1) * Math.min(1, (45 - k.age) / 3);
      if (k.rest) B.contactShadow(ctx, 0, 0, 7.5, 1.3, 0.28);
      // three strips fanned from the stem, each curling at its end; outside yellow with speckles, the pale inside up
      for (const [a, curl] of [[-2.35, -0.9], [-1.57, 0.25], [-0.8, 0.9]]) {
        const dir = { x: Math.cos(a), y: Math.sin(a) }, root = { x: 0, y: -0.8 }, tip = { x: root.x + dir.x * 6.2, y: root.y + dir.y * 6.2 * 0.75 }, mid = { x: (root.x + tip.x) / 2 + dir.y * curl, y: (root.y + tip.y) / 2 - dir.x * curl * 0.7 };
        const pts = B.qpts(root, mid, tip, 10), end = pts[pts.length - 1];
        B.taper(ctx, pts, 2.1, 0.8, '#efc935'); B.taper(ctx, pts, 1.35, 0.35, '#fff1c6');
        ctx.strokeStyle = 'rgba(214,190,120,0.6)'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.moveTo(pts[1].x, pts[1].y); for (const q of pts.slice(2, -2)) ctx.lineTo(q.x, q.y); ctx.stroke();
        for (const t of [0.35, 0.62]) { const q = pts[Math.round(t * (pts.length - 1))]; B.fillCircle(ctx, q.x + dir.y * 0.7, q.y - dir.x * 0.5, 0.16, 'rgba(110,70,20,0.65)'); }
        B.fillCircle(ctx, end.x, end.y, 0.45, '#6a4512');
      }
      B.fillEllipse(ctx, 0, -0.5, 1.3, 1.0, '#d8a823'); B.fillEllipse(ctx, -0.3, -0.75, 0.6, 0.35, 'rgba(255,240,170,0.6)');
      ctx.fillStyle = '#5b4a18'; ctx.fillRect(-0.35, -2.4, 0.7, 1.8); ctx.fillStyle = '#2e220a'; ctx.fillRect(-0.42, -2.6, 0.84, 0.38);   // the stem
      ctx.restore();
    }
  }

  B.Monkey = Monkey;
})();
