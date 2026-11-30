// LE CANARD (v2): a mallard drake seen from the side, walking along the bottom of the screen with its ducklings.
//
// How it is made (the same method as the monkey):
//  - Nothing is a picture: every frame a skeleton is solved (body, a soft curved neck, the head, two legs, two webbed
//    feet), then each part is drawn round it in code: soft light from the top left, a thin dark edge, rows of feathers.
//  - Two real legs. Like every bird, the joint in the middle bends BACKWARD (IK with a pole behind the leg); a foot on
//    the ground stays flat and still while the body passes over it; the other one lifts, folds its web and swings
//    ahead. The body bobs with the steps and the tail answers; the head keeps the beat.
//  - The ducklings are built the same way, smaller, in yellow down.
(function () {
  'use strict';
  const B = window.B, TAU = B.TAU, A = B.audio, S = B.snd;

  // ---------------------------------------------------------------- sounds
  // a quack: a reedy buzz from the syrinx, shaped by the bill, falling a little
  const quack = (t, s0, d, f0) => {
    const u = t - s0; if (u < 0 || u > d) return 0;
    const f = f0 * (1 - 0.22 * u / d), tp = (u * f) % 1; let v = 0;
    for (const [fr, a] of [[900, 1], [1750, 0.8], [2900, 0.4]]) v += a * Math.sin(TAU * fr * tp / f);
    return v * Math.exp(-tp * 3.2) * Math.pow(Math.sin(Math.PI * u / d), 0.45) * 0.42;
  };
  A.def('duck.quack', 0.3, (t) => quack(t, 0, 0.26, 240));
  A.def('duck.quacks', 0.9, (t) => quack(t, 0, 0.22, 250) + quack(t, 0.27, 0.2, 240) + quack(t, 0.52, 0.19, 226) + quack(t, 0.72, 0.16, 212) * 0.8);
  A.def('duck.murmur', 0.5, (t) => (quack(t, 0, 0.12, 190) + quack(t, 0.18, 0.1, 180) + quack(t, 0.33, 0.1, 185)) * 0.45);
  A.def('duck.peep', 0.16, (t) => S.chirp(t, 3100, 4200, 0.16) * Math.pow(Math.sin(Math.PI * t / 0.16), 0.6) * 0.3);
  A.def('duck.flap', 0.11, (t, st) => S.noise(st, 0.25) * Math.sin(Math.PI * t / 0.11) * 0.6);
  A.def('duck.step', 0.05, (t, st) => S.noise(st, 0.06) * Math.sin(Math.PI * t / 0.05) * 0.9);
  A.def('duck.peck', 0.05, (t) => S.sine(t, 1500) * Math.exp(-t * 90) * 0.5);

  // ---------------------------------------------------------------- colours
  const MALLARD = {
    head: '#0f6b3c', headL: '#36c47c', headD: '#073a22', sheen: '#6a4ad0', ring: '#f8f7f1',
    breast: '#6c3820', breastL: '#a0603a', breastD: '#45210f', flank: '#d9dad5', flankL: '#f3f3ef', flankD: '#a7a8a2',
    back: '#7c6e5f', backD: '#52483d', wing: '#9a9185', wingL: '#c3bbae', wingD: '#5e564b', spec: '#2a58d8', specL: '#8fbaff',
    rump: '#16120e', tail: '#f4f1e8', tailD: '#c9c4b8', bill: '#ecc927', billL: '#fbe46a', billD: '#b8900c', nail: '#3a3320',
    leg: '#f47d1c', legL: '#ffab55', legD: '#bf560a', eye: '#17110c', line: '#1a140f',
  };
  const MANDARIN = {
    head: '#2b1c5c', headL: '#4a7bd0', headD: '#170f34', sheen: '#e08a34', ring: '#f8f7f1',
    breast: '#5a2148', breastL: '#8a3a6e', breastD: '#3a1230', flank: '#dba64a', flankL: '#f2c977', flankD: '#b47a26',
    back: '#3a2a1c', backD: '#231810', wing: '#4a3a2c', wingL: '#6e5a46', wingD: '#2a2018', spec: '#1c8f7a', specL: '#7fe8cf',
    rump: '#231810', tail: '#3a2a1c', tailD: '#231810', bill: '#e23a44', billL: '#ff7a80', billD: '#b21c2a', nail: '#f6e7c8',
    leg: '#f29a1a', legL: '#ffc066', legD: '#c26a0a', eye: '#17110c', line: '#120c08',
  };
  const C = Object.assign({}, MALLARD);
  const LIGHT = (() => { const l = Math.hypot(-0.55, -0.85); return { x: -0.55 / l, y: -0.85 / l }; })();

  // ---------------------------------------------------------------- small helpers
  const V = (x, y) => ({ x, y }), add = (a, b) => V(a.x + b.x, a.y + b.y), sub = (a, b) => V(a.x - b.x, a.y - b.y), mul = (a, k) => V(a.x * k, a.y * k);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), norm = (a) => { const l = Math.hypot(a.x, a.y) || 1; return V(a.x / l, a.y / l); };
  const perp = (a) => V(-a.y, a.x), mid = (a, b) => V((a.x + b.x) / 2, (a.y + b.y) / 2), lerp = B.lerp, clamp = B.clamp;
  const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return V(p.x * c - p.y * s, p.x * s + p.y * c); };
  const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.min(255, Math.round(((n >> s) & 255) * k)).toString(16).padStart(2, '0')).join(''); };
  const mix = (h1, h2, t) => { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const path = (ctx, P) => { const n = P.length; ctx.beginPath(); let m = mid(P[n - 1], P[0]); ctx.moveTo(m.x, m.y); for (let i = 0; i < n; i++) { m = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i].x, P[i].y, m.x, m.y); } ctx.closePath(); };
  const spline = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(V(0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3))); } }
    out.push(pts[pts.length - 1]); return out; };
  // one outline round a line (a neck, a leg), a width each side along it
  const tube = (pts, w0, w1, n = 5) => { const c = spline(pts, n), N = c.length, L = [], R = []; for (let i = 0; i < N; i++) { const t = norm(sub(c[Math.min(N - 1, i + 1)], c[Math.max(0, i - 1)])), nn = perp(t), w = lerp(w0, w1, i / (N - 1)); L.push(add(c[i], mul(nn, w))); R.push(sub(c[i], mul(nn, w))); } return L.concat(R.reverse()); };
  // two-bone IK with a pole: the joint goes to the side of the pole (for a bird leg: behind)
  const ik = (a, t, l1, l2, pole) => {
    let d = sub(t, a), L = Math.hypot(d.x, d.y); const mx = (l1 + l2) * 0.999; if (L > mx) { d = mul(d, mx / L); L = mx; } if (L < 0.5) L = 0.5;
    const base = Math.atan2(d.y, d.x), off = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1));
    const j1 = V(a.x + Math.cos(base + off) * l1, a.y + Math.sin(base + off) * l1), j2 = V(a.x + Math.cos(base - off) * l1, a.y + Math.sin(base - off) * l1);
    return { joint: dist(j1, pole) < dist(j2, pole) ? j1 : j2, end: add(a, d) };
  };
  // fill with light from the top left, a thin dark edge
  const orient = (P) => { let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p.x * q.y - q.x * p.y; } return A < 0 ? [...P].reverse() : P; };   // all parts turn the same way: the union never has holes
  const vlerpN = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const shapeFill = (ctx, P, base, edge = 0.5) => {
    path(ctx, P); ctx.fillStyle = base; ctx.fill();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2 + 0.5;
    ctx.save(); path(ctx, P); ctx.clip();
    ctx.fillStyle = B.lin(ctx, cx + LIGHT.x * r, cy + LIGHT.y * r, cx - LIGHT.x * r, cy - LIGHT.y * r, [[0, 'rgba(255,245,225,0.24)'], [0.45, 'rgba(255,245,225,0)'], [0.62, 'rgba(20,10,0,0)'], [1, 'rgba(20,10,0,0.28)']]);
    ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2); ctx.restore();
    if (edge) { path(ctx, P); ctx.strokeStyle = rgba(C.line, 0.45); ctx.lineWidth = edge * 0.35; ctx.stroke(); }
  };

  // ---------------------------------------------------------------- the body plan (duck units; x forward, y DOWN, 0 = the ground)
  const D = { tibia: 6.2, tarsus: 5.4, hipX: -1.6, hipY: -9.2, stride: 8.6, lift: 3.2, neckBase: V(8.6, -17.6) };
  const BODY = [V(12.4, -13.2), V(10.6, -8.6), V(4, -6.6), V(-4, -6.8), V(-10.6, -8.8), V(-15.2, -11.6), V(-18.4, -14.2), V(-14.4, -16.2), V(-8.4, -19.8), V(0, -20.8), V(6.6, -19.8), V(10.6, -17.4)];
  const WING = [V(7, -17.6), V(1, -19.6), V(-7.6, -19.2), V(-14.6, -15.6), V(-16.6, -13.4), V(-11.6, -12), V(-3.4, -11.6), V(4.2, -13.2)];

  class Duck {
    static title = 'Canard';
    static skills = [
      { id: 'quack', name: 'Cancaner', level: 1 }, { id: 'follow', name: 'Venir sous le curseur', level: 1 },
      { id: 'pet', name: 'Caresses', level: 1 }, { id: 'sleep', name: 'Dormir la tête dans les plumes', level: 1 },
      { id: 'preen', name: 'Se lisser les plumes', level: 1 }, { id: 'ducklings', name: 'Canetons à la file', level: 2 },
      { id: 'bread', name: 'Manger le pain', level: 2 }, { id: 'stretch', name: 'S’étirer les ailes', level: 2 },
      { id: 'fly', name: 'S’envoler', level: 2 },
    ];
    constructor(host) {
      this.host = host; this.mandarin = B.prestige(host);
      Object.assign(C, this.mandarin ? MANDARIN : MALLARD);
      this.F = host.web ? 1.6 : 1.5;
      this.fl = new B.Floaters(); this.mw = new B.MouseWatch();
      this.t = 0; this.muted = false;
      this.x = host.w * 0.45; this.facing = 1; this.v = 0; this.goal = null; this.fast = false;
      this.mode = 'idle'; this.wait = 1.2; this.surf = null; this.y = null; this.vis = 1; this.hidden = false; this.calm = !!host.calm;
      this.wingOpen = 0; this.wingPh = 0; this.sitK = 0; this.backK = 0; this.eyesShut = false; this.crumbs = []; this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !', 'Double-clic ailleurs : du pain !']; this.tipT = -1.5;
      this.bob = 0; this.pitch = 0; this.tailWag = 0; this.billOpen = 0; this.quackT = 0; this.blink = 0; this.blinkIn = 2;
      this.head = V(12.2, -25.4); this.look = 0;
      this.feet = this.newFeet(this.x, this.F);
      this.kids = B.can(this, 'ducklings') ? [0, 1, 2].map((i) => this.newKid(this.x - (i + 1) * 34)) : [];
      if (this.kids.length) this.kids[this.kids.length - 1].dumb = true;   // the last one is a bit of a dummy
    }
    get G() { return this.y != null ? this.y : this.floorY(); }
    floorY() { const h = this.host; return h.dock ? h.h - 2 : h.floor; }
    // the edges it can stand on: the floor, the top of every window not covered there
    grounds() { return B.surfaces(this.host).filter((s) => s.id !== 'top'); }
    groundAt(x, y, below = true) { let best = null; for (const s of this.grounds()) if (x >= s.x0 - 4 && x <= s.x1 + 4 && (!below || s.y >= y - 2) && !(s.win && B.hiddenAt(this.host, s.id, { x, y: s.y - 3 }))) if (!best || s.y < best.y) best = s; return best; }
    get pos() { return { x: this.x, y: this.G - 16 * this.F }; }
    play(n, v, r, x) { if (!this.muted && !this.hidden) A.play(n, v, r, ((x === undefined ? this.x : x) / this.host.w) * 2 - 1); }
    rect() { const F = this.F; return { x: this.x - 20 * F, y: this.G - 34 * F, w: 40 * F, h: 34 * F }; }
    hits() { if (this.hidden) return []; const r = [this.rect()]; if (this.menu) r.push(this.menuRect()); return r; }
    newFeet(x, F) { return [-1, 1].map((s) => ({ s, x: x + s * 1.2 * F, lift: 0, sw: null })); }
    newKid(x) { return { surf: null, quest: null, peckT: 0, x, facing: 1, v: 0, feet: this.newFeet(x, this.F * 0.45), bob: 0, head: V(6.4, -15.5), peepIn: B.rnd(2, 8), cheep: 0, blink: 0, turn: 0, sit: 0, hop: 0, hopV: 0, flap: 0, tumble: 0, tumbleT: 0, trip: 0, oops: 0, dumb: false }; }

    // ------------------------------------------------------------ the walk: real steps (a foot down stays put)
    // `who` = the duck or a duckling: x, facing, v (speed px/s), feet, F; hipX in units
    stepFeet(who, F, dt) {
      const hip = who.x + who.facing * D.hipX * F, stride = D.stride * F, moving = who.v > 4;
      let up = 0;
      for (const f of who.feet) {
        if (f.sw) {   // in the air: an arc ahead, the web folded
          f.sw.t += dt / f.sw.d; const e = B.easeInOut(Math.min(1, f.sw.t));
          f.x = lerp(f.sw.from, f.sw.to + who.facing * who.v * f.sw.d * 0.15, e); f.lift = Math.sin(Math.PI * Math.min(1, f.sw.t)) * D.lift; up = Math.max(up, f.lift);
          if (f.sw.t >= 1) { f.sw = null; f.lift = 0; if (who === this) this.play('duck.step', 0.07, B.rnd(0.8, 1.3)); }
        }
      }
      for (const f of who.feet) if (!f.sw && Math.abs(f.x - hip) > stride * 1.5) f.x = hip + (f.x > hip ? 1 : -1) * stride * 0.5;   // a foot left far behind (a jump, a window that moved) is caught up: never stuck
      const planted = who.feet.filter((f) => !f.sw);
      if (planted.length === 2) {
        // the foot furthest behind the hip goes next, if it is far enough behind (or settling when it stops)
        const behind = (f) => (hip - f.x) * who.facing, f = behind(who.feet[0]) > behind(who.feet[1]) ? who.feet[0] : who.feet[1];
        const rest = hip + who.facing * f.s * 0.6 * F, need = moving ? behind(f) > stride * 0.35 : Math.abs(f.x - rest) > 1.6 * F;
        if (need) { const d = moving ? clamp(stride / Math.max(who.v, 1) * 0.5, 0.13, 0.36) : 0.2; f.sw = { from: f.x, to: moving ? hip + who.facing * stride * 0.55 : rest, t: 0, d }; }
      }
      return up / D.lift;   // 0..1: how high a foot is (the body bobs with it)
    }

    // ------------------------------------------------------------ one frame
    step(dt) {
      dt = Math.min(dt, 1 / 30);
      const h = this.host, m = h.mouse, F = this.F;
      this.t += dt; this.mw.step(m, dt);
      const dx = m.x - this.x, near = m.inside ? B.dist(m, this.pos) : 1e9;
      let speed = 0;
      if (this.hidden) { this.fl.step(dt); return; }   // in its house: still and silent
      this.stepGround(dt);
      if (this.menu) { this.menu.t += dt; if (this.menu.t > 7) this.menu = null; }
      if (this.tips.length) { this.tipT += dt; if (this.tipT > 0 && (!this.bubble || this.bubble.t > 3.6)) { this.bubble = { text: this.tips.shift(), t: 0 }; } }
      if (this.bubble) { this.bubble.t += dt; if (this.bubble.t > 3.8 && !this.tips.length) this.bubble = null; }
      let wingTgt = 0, sitTgt = 0, backTgt = 0, headTgt = null;
      if (this.air) { wingTgt = this.air.kind === 'held' ? 0.9 : 1; this.stepAir(dt); }
      else if (this.mode === 'idle') { this.wait -= dt; if (this.wait <= 0) this.next(m, dx); }
      else if (this.mode === 'preen') {   // the neck curls back, the bill works through the feathers of the back
        this.wait -= dt; const q = this.t * 7; backTgt = 1; headTgt = V(-3 + Math.sin(q * 0.31) * 3, -21.2 + Math.abs(Math.sin(q)) * 1.4);
        if (this.wait <= 0) { this.mode = 'idle'; this.wait = B.rnd(1, 3); this.tailWag = 0.7; }
      } else if (this.mode === 'stretch') {   // up on its toes, neck high, wings open, three beats, then the tail shake
        this.wait -= dt; const u = 1 - this.wait / 2.0; wingTgt = u > 0.15 && u < 0.85 ? 1 : 0; headTgt = V(11.4, -28.6);
        if (this.wait <= 0) { this.mode = 'idle'; this.wait = B.rnd(1.5, 3); this.tailWag = 0.8; }
      } else if (this.mode === 'sleep') {   // sits down, the head turned onto its back, the eyes shut
        sitTgt = 1; backTgt = 1; headTgt = V(-1.6, -19.6); if (B.chance(dt * 0.35)) this.fl.add({ text: B.pick(['z', 'Z']), x: this.x, y: this.G - 26 * F, vy: -16, sway: 9, color: '#7d8a99', size: B.rnd(10, 14), life: 2 });
        if (!this.asleep) { this.wait -= dt; if (this.wait <= 0) { this.mode = 'idle'; this.wait = 1.5; } }
      } else if (this.mode === 'board') {   // calling the ducklings, they climb on; then off she flies
        const b = this.board; b.t += dt; headTgt = V(10.8, -26.6);
        if (b.ph === 'gather' && (this.kids.every((k) => Math.abs(k.x - (this.x - this.facing * (12 + this.kids.indexOf(k) * 11) * F)) < 10) || b.t > 3)) { b.ph = 'hop'; b.t = 0; }
        if (b.ph === 'hop' && b.t > 0.55 && b.next < this.kids.length) {
          const k = this.kids[b.next], slot = b.next;
          if (k.dumb && !k.missed) { k.missed = true; this.kidJump(k, () => V(this.x + this.facing * 16 * F, this.G), 0.55, 'miss'); b.t = -1.2; }   // the dummy jumps right over her, lands on its back
          else if (k.dumb) { if (!k.jump && !(k.tumbleT > 0)) { this.kidJump(k, () => this.seat('tail'), 0.5, 'tail'); b.next++; b.t = 0; } }   // second try: it catches her tail
          else { this.kidJump(k, () => this.seat(slot), 0.45, slot); b.next++; b.t = 0; }
        }
        if (b.ph === 'hop' && b.next >= this.kids.length && this.kids.every((k) => k.ride != null) && b.t > 0.6) { const d = b.dest; this.board = null; this.unboardAfter = d.then !== 'house'; this.flyTo(d.x, d.y, d.then); }
      } else if (this.mode === 'unboard') {   // landed: they hop down, the dummy lets go of the tail and drops on its bottom
        const b = this.board; b.t += dt;
        if (b.t > 0.5 && b.next < this.kids.length) { const k = this.kids[b.next], i = b.next; this.kidJump(k, () => V(clamp(this.x - this.facing * (14 + i * 11) * F, this.surf.x0 + 8, this.surf.x1 - 8), this.G), k.dumb ? 0.35 : 0.45, k.dumb ? 'drop' : 'down'); b.next++; b.t = 0; }
        if (b.next >= this.kids.length && this.kids.every((k) => !k.jump) && b.t > 0.8) { this.board = null; this.mode = 'idle'; this.wait = 1; this.quack(false); }
      } else if (this.mode === 'lesson') {
        const t = this.lesson ? this.lesson.t : 9; wingTgt = t > 0.3 && t < 1.5 ? 1 : 0; headTgt = V(11.6, -27.6);
      } else if (this.mode === 'peck') {   // pecks the bread on the ground in front of it
        this.wait -= dt; const u = (this.wait % 0.42) / 0.42, dn = Math.sin(Math.PI * u); headTgt = V(13 + 4.5 * dn, -25 + 20 * dn);
        if (Math.floor(this.wait / 0.42) !== Math.floor((this.wait + dt) / 0.42)) { const c = this.crumbs.find((k) => k.rest && Math.abs(k.x - (this.x + this.facing * 20 * F)) < 30); if (c) c.gone = true; this.play('duck.peck', 0.3, B.rnd(0.9, 1.2)); }
        if (this.wait <= 0) { this.mode = 'idle'; this.wait = 0.4; }
      }
      else if (this.mode === 'go') {
        const d = this.goal - this.x;
        if (Math.abs(d) < 4) { this.mode = 'idle'; this.wait = B.rnd(0.8, 2.5); if (this.then === 'quack') this.quack(false); this.then = null; }
        else { this.facing = d > 0 ? 1 : -1; speed = (this.fast ? 130 : 46) * Math.min(1, 0.35 + Math.abs(d) / 60); }
      }
      this.v = this.air ? 0 : B.approach(this.v, speed, 6, dt);
      if (!this.air) { const s0 = this.surf; this.x = clamp(this.x + this.facing * this.v * dt, s0 ? s0.x0 + 10 : 30, s0 ? s0.x1 - 10 : h.w - 30); }
      const run = this.air && this.air.kind === 'fly' && this.air.ph === 'run'; if (run) this.v = 150;
      const lifted = this.air && !run ? 0 : this.stepFeet(this, F, dt);
      this.wingOpen = B.approach(this.wingOpen, wingTgt, 9, dt); this.sitK = B.approach(this.sitK, sitTgt, 5, dt); this.backK = B.approach(this.backK, backTgt, 6, dt);
      if (this.wingOpen > 0.3) { const b0 = this.wingPh; this.wingPh += dt * TAU * (this.air && this.air.kind !== 'held' ? 4.5 : 5.2); if (Math.floor(b0 / TAU) !== Math.floor(this.wingPh / TAU)) this.play('duck.flap', 0.18, B.rnd(0.85, 1.15)); }
      this.eyesShut = this.mode === 'sleep' && this.sitK > 0.6;
      this.stepCrumbs(dt);
      this.callT = (this.callT || 0) - dt; this.flewT = (this.flewT || 0) - dt;
      const apart = this.kids.length && !this.air && this.surf && this.mode === 'idle' && this.kids.every((k) => !this.sameGround(k) && !k.jump && k.ride == null);
      this.lonelyT = apart ? (this.lonelyT || 0) + dt : 0;
      if (this.lonelyT > 7) { this.lonelyT = 0; const k = this.kids[0]; this.quack(true); this.flyTo(clamp(k.x + 30 * F, k.surf.x0 + 20, k.surf.x1 - 20), k.surf.y, 'land'); }   // she goes back to her ducklings
      // the body bobs up as a foot swings and settles as it lands; it rocks a little fore and aft; the tail answers
      const acc = (this.v - (this.vPrev ?? this.v)) / Math.max(dt, 1e-3); this.vPrev = this.v; this.accS = B.approach(this.accS || 0, clamp(acc, -400, 400), 10, dt);
      const spring = (x, vx, to, k, d) => { vx += ((to - x) * k - vx * d) * dt; return [x + vx * dt, vx]; };
      [this.bob, this.bobV] = spring(this.bob, this.bobV || 0, lifted * 0.9, 260, 15);   // a step lands: the body sinks and bounces back
      if (this.wingOpen > 0.5 && this.air && this.air.kind === 'fly' && this.air.ph !== 'run') this.bob += Math.cos(this.wingPh) * 0.9 * this.wingOpen;   // each down stroke lifts the body
      [this.pitch, this.pitchV] = spring(this.pitch, this.pitchV || 0, (this.v > 4 ? Math.sin(this.t * 9) * 0.03 : 0) + (this.stretchT > 0 ? -0.2 : 0) + this.accS * 0.00035, 120, 13);   // leans into a start, back when it brakes
      [this.tailY, this.tailV] = spring(this.tailY || 0, this.tailV || 0, -this.bob * 0.06 - this.pitch * 0.6, 160, 7);   // the tail answers the body, a beat late
      this.tailWag = Math.max(0, this.tailWag - dt);
      // the head: keeps the beat walking, looks at the pointer, opens the bill to quack
      const walkK = Math.min(1, this.v / 40), beat = Math.sin(this.t * 9.5) * 1.1 * walkK;
      const lookUp = m.inside && near < 500 ? clamp((this.G - 26 * F - m.y) / 300, -0.6, 1) : 0;
      this.look = B.approach(this.look, lookUp, 5, dt);
      const flying = this.air && this.air.kind === 'fly' && this.air.ph !== 'run' && !this.air.landing;
      const tgt = headTgt || (flying ? V(17.6, -18.6) : V(12.2 + beat + this.v * 0.02, -25.4 - this.look * 1.4));   // in the air the neck stretches forward
      const hx = tgt.x - this.accS * 0.006, hy = tgt.y + Math.abs(beat) * 0.5;   // the head lags a start and swings on when it stops
      const hv = this.headV || V(0, 0); const kH = headTgt ? 220 : 150, dH = headTgt ? 22 : 15;
      hv.x += ((hx - this.head.x) * kH - hv.x * dH) * dt; hv.y += ((hy - this.head.y) * kH - hv.y * dH) * dt; this.headV = hv;
      this.head = V(this.head.x + hv.x * dt, this.head.y + hv.y * dt);
      this.quackT = Math.max(0, this.quackT - dt); this.billOpen = this.quackT > 0 ? Math.abs(Math.sin(this.quackT * (this.quackN > 1 ? 20 : 12))) : B.approach(this.billOpen, 0, 12, dt);
      this.blinkIn -= dt; if (this.blinkIn <= 0) { this.blink = 1; this.blinkIn = B.rnd(2, 6); } this.blink = Math.max(0, this.blink - dt * 6);
      this.stepKids(dt);
      this.fl.step(dt);
    }
    next(m, dx) {
      if (this.asleep) { this.mode = 'sleep'; return; }
      const food = this.crumbs.find((c) => c.rest && this.surf && Math.abs(c.y - this.surf.y) < 4);
      if (food) { const at = food.x - this.facing * 20 * this.F; if (Math.abs(at - this.x) < 10) { this.mode = 'peck'; this.wait = 1.26; } else { this.go(food.x - Math.sign(food.x - this.x) * 20 * this.F, false); } return; }
      const r = Math.random();
      if (this.calm) { if (r < 0.25) { this.mode = 'preen'; this.wait = B.rnd(2.5, 4); } else this.wait = B.rnd(2, 5); return; }
      // her life: a weighted draw, and what she did lately counts much less (never the same thing over and over)
      const F = this.F, s0 = this.surf, wins = this.grounds().filter((g) => g.id !== (s0 && s0.id) && g.x1 - g.x0 > 120 && g.y > this.host.top + 60);
      const flyOk = !this.calm && (this.flewT || 0) <= 0 && B.can(this, 'fly');
      const acts = [
        ['walk', 3, () => this.go(this.x + (B.chance(0.5) ? 1 : -1) * B.rnd(60, 200), false)],
        ['trot', 1.2, () => this.go(this.x + (B.chance(0.5) ? 1 : -1) * B.rnd(220, 480), true)],
        ['forage', 1.6, () => { this.mode = 'peck'; this.wait = 0.42 * Math.round(B.rnd(2, 5)) + 0.001; }],
        ['preen', 1.3, () => { if (B.can(this, 'preen')) { this.mode = 'preen'; this.wait = B.rnd(2.5, 4.5); } }],
        ['stretch', 0.8, () => { if (B.can(this, 'stretch')) { this.mode = 'stretch'; this.wait = 2.0; } }],
        ['quack', 1, () => { this.quack(B.chance(0.4)); this.wait = B.rnd(1, 2.5); }],
        ['turn', 0.8, () => { this.facing *= -1; this.wait = B.rnd(1, 2.5); }],
        ['rest', 1, () => { this.wait = B.rnd(1.5, 4); }],
        ['nap', 0.35, () => { if (B.can(this, 'sleep')) { this.mode = 'sleep'; this.wait = B.rnd(8, 16); } }],
        ['lesson', this.kids.length ? 0.6 : 0, () => this.startLesson()],
        ['follow', m.inside && Math.abs(dx) > 150 && B.can(this, 'follow') ? 1.2 : 0, () => this.go(m.x - Math.sign(dx) * 40, false, 'quack')],
        ['flyWindow', flyOk && wins.length ? 0.9 : 0, () => { const g = B.pick(wins); this.flewT = B.rnd(25, 50); this.takeFamily(B.rnd(g.x0 + 30, g.x1 - 30), g.y, 'land'); }],
        ['flyDown', flyOk && s0 && s0.id !== 'floor' ? 1.1 : 0, () => { const g = this.grounds().find((q) => q.id === 'floor'); this.flewT = B.rnd(20, 40); this.takeFamily(clamp(this.x + B.rnd(-300, 300), g.x0 + 30, g.x1 - 30), g.y, 'land'); }],
      ];
      this.recent = this.recent || [];
      const wt = acts.map(([n, w]) => w * (this.recent[0] === n ? 0.08 : this.recent.includes(n) ? 0.35 : 1));
      let t = Math.random() * wt.reduce((u, v) => u + v, 0), i = 0; while (i < acts.length - 1 && (t -= wt[i]) > 0) i++;
      this.recent.unshift(acts[i][0]); this.recent.length = Math.min(this.recent.length, 4);
      acts[i][2]();
    }
    go(x, fast, then) { const s0 = this.surf; this.goal = clamp(x, s0 ? s0.x0 + 12 : 50, s0 ? s0.x1 - 12 : this.host.w - 50); this.fast = !!fast; this.then = then || null; this.mode = 'go'; }
    quack(many) { if (!B.can(this, 'quack')) return; this.quackN = many ? 4 : 1; this.quackT = many ? 0.9 : 0.28; this.tailWag = 0.5; this.play(many ? 'duck.quacks' : 'duck.quack', 0.6, B.rnd(0.95, 1.07)); }

    // ------------------------------------------------------------ the edge it stands on (it moves with its window)
    stepGround(dt) {
      if (this.air) return;
      if (!this.surf) { const g = this.grounds().find((q) => q.id === 'floor') || { id: 'floor', y: this.floorY(), x0: 14, x1: this.host.w - 14 }; this.surf = { ...g }; this.y = g.y; }   // it starts on the floor
      const s0 = this.surf;
      if (s0.id === 'floor') { const g = this.grounds().find((q) => q.id === 'floor'); if (g) { s0.y = g.y; s0.x0 = g.x0; s0.x1 = g.x1; } this.y = s0.y; return; }
      const w = (this.host.windows || []).find((q) => q.id === s0.id);
      if (!w || B.hiddenAt(this.host, s0.id, { x: this.x, y: w.y - 3 })) return this.startFall({ x: 0, y: 0 });
      const dx = w.x - s0.win.x, dy = w.y - s0.win.y;
      if (dx || dy) { this.x += dx; for (const f of this.feet) f.x += dx; s0.win = { x: w.x, y: w.y, w: w.w, h: w.h }; s0.y = w.y; s0.x0 = w.x + 12; s0.x1 = w.x + w.w - 12; if (Math.abs(dx) + Math.abs(dy) > 14 && !(this.shookT > 0)) { this.shookT = 1.4; this.quack(false); } }
      this.shookT = (this.shookT || 0) - dt; this.y = s0.y;
      if (this.x < s0.x0 - 6 || this.x > s0.x1 + 6) this.startFall({ x: this.facing * 60, y: 0 });
    }
    // ------------------------------------------------------------ in the air: a flight on a curve, carried, or falling
    flyTo(x, y, then) {
      // a take-off run (a few quick steps, wings beating), a climb, level flight, then the landing: feet forward,
      // wings wide to brake. To its house: it stops under the icon, flutters on the spot, then rises into it.
      this.mode = 'idle'; const from = { x: this.x, y: this.G }, d = Math.hypot(x - from.x, y - from.y);
      this.facing = x >= from.x ? 1 : -1;
      const top = Math.min(from.y, y), h = clamp(d * 0.22, 40, 160);
      this.air = { kind: 'fly', ph: 'run', from, to: { x, y }, t: 0, T: clamp(0.7 + d / 380, 0.9, 2.6), h: Math.min(h, top - this.host.top - 40), then };
      this.quack(false); this.y = from.y;
    }
    startFall(v) { this.mode = 'idle'; this.air = { kind: 'fall', vx: v.x, vy: v.y, t: 0 }; this.surf = null; this.quack(true); }
    stepAir(dt) {
      const a = this.air, F = this.F; a.t += dt;
      if (a.kind === 'fly') {
        if (a.ph === 'run') {   // the run-up: quick steps, wings already beating, then off
          this.x += this.facing * 150 * dt; this.pitch = B.approach(this.pitch, -0.08, 6, dt);
          if (a.t > 0.4) { a.ph = 'air'; a.t = 0; a.from = { x: this.x, y: this.G }; this.play('duck.flap', 0.3, 0.9); }
          return;
        }
        if (a.ph === 'air') {
          const u = Math.min(1, a.t / a.T), e = B.easeInOut(u), lift = Math.sin(Math.PI * Math.min(1, u * 1.15)) * a.h;
          const tx = a.then === 'house' ? a.to.x - this.facing * 6 : a.to.x, ty = a.then === 'house' ? this.host.top + 30 * F : a.to.y;
          this.x = lerp(a.from.x, tx, e); this.y = lerp(a.from.y, ty, B.smooth(u)) - (a.then === 'house' ? Math.sin(Math.PI * u) * 30 : lift);
          a.landing = a.then !== 'house' && u > 0.78;
          this.pitch = B.approach(this.pitch, a.landing ? 0.28 : u < 0.3 ? -0.14 : 0, 5, dt);   // nose up to climb, level, nose up to land
          if (u >= 1) { if (a.then === 'house') { a.ph = 'hover'; a.t = 0; } else { this.land(); } }
          return;
        }
        if (a.ph === 'hover') {   // under its house: it flutters on the spot, then rises into the icon and is gone
          this.pitch = B.approach(this.pitch, 0.15, 6, dt); this.y = this.host.top + 30 * F + Math.sin(this.t * 18) * 1.2;
          if (a.t > 0.5) { a.ph = 'enter'; a.t = 0; this.play('duck.quack', 0.3, 1.3); }
          return;
        }
        if (a.ph === 'enter') {
          const u = Math.min(1, a.t / 0.4); this.x = B.approach(this.x, a.to.x, 10, dt); this.y = lerp(this.host.top + 30 * F, a.to.y, B.easeIn(u)); this.vis = 1 - B.smooth((u - 0.25) / 0.75);
          if (u >= 1) { this.air = null; this.hidden = true; this.vis = 0; this.menu = null; this.sendIcon(); }
          return;
        }
      } else if (a.kind === 'fall') {   // flapping, it comes down slowly and lands on the first edge under it
        a.vy = Math.min(a.vy + 900 * dt, 230); a.vx *= Math.pow(0.4, dt); const y0 = this.G;
        this.x = clamp(this.x + a.vx * dt, 20, this.host.w - 20); this.y = y0 + a.vy * dt;
        const g = this.grounds().filter((s) => this.x >= s.x0 && this.x <= s.x1 && s.y >= y0 - 1 && s.y <= this.y + 1 && !(s.win && B.hiddenAt(this.host, s.id, { x: this.x, y: s.y - 3 }))).sort((p, q) => p.y - q.y)[0];
        if (g) { this.y = g.y; this.land(g); }
      } else if (a.kind === 'held') {   // carried by the scruff: dangles under the cursor, wings beating, feet paddling
        const c = this.host.mouse; this.x = B.approach(this.x, c.x, 18, dt); this.y = B.approach(this.y, c.y + 26 * F, 18, dt);
        this.pitch = Math.sin(this.t * 7) * 0.12; if (B.chance(dt * 0.8)) this.quack(false);
      }
    }
    land(g) {
      const unboard = this.unboardAfter; this.unboardAfter = false;
      g = g || this.groundAt(this.x, this.y - 2) || this.grounds().find((s) => s.id === 'floor');
      this.air = null; this.surf = { ...g }; this.y = g.y; this.feet = this.newFeet(this.x, this.F); this.pitch = 0; this.mode = 'idle'; this.wait = B.rnd(0.8, 2); this.tailWag = 0.8;
      if (unboard) { this.mode = 'unboard'; this.board = { t: 0, next: 0 }; }   // landed with the ducklings aboard: they hop off
      this.play('duck.step', 0.2, 0.8);
    }
    // ------------------------------------------------------------ its house: an icon in the menu bar with its face
    houseX() { return this.host.house > 0 ? this.host.house : this.host.w - 420; }
    toggleHouse() { if (this.hidden) this.comeOut(); else this.goIn(); }
    goIn() { this.asleep = false; this.menu = null; this.takeFamily(this.houseX(), this.host.top * 0.5, 'house'); }
    // a trip somewhere: the ducklings near her climb on first (the dummy on her tail), then she flies
    takeFamily(x, y, then) {
      const near = this.kids.filter((k) => this.sameGround(k) && Math.abs(k.x - this.x) < 260 && !k.jump && k.ride == null);
      if (!near.length) { this.flyTo(x, y, then); return; }
      this.mode = 'board'; this.board = { ph: 'gather', t: 0, next: 0, dest: { x, y, then } }; this.quack(true);
    }
    sameGround(k) { return !this.air && this.surf && k.surf && k.surf.id === this.surf.id; }
    // where a duckling rides: two seats on her back, and her tail (for the one that missed)
    seat(slot) {
      const F = this.F, fc = this.facing, bodyY = -this.bob * 0.9 + this.sitK * 5.6 - (this.air ? 4 : 0);
      const p = slot === 'tail' ? V(-18.6, -13.4) : slot === 0 ? V(-0.8, -20.6) : V(-6.4, -19.6), q = rot(sub(p, V(0, -13)), this.pitch);
      return V(this.x + fc * q.x * F, this.G + (q.y - 13 + bodyY) * F);
    }
    // a duckling's hop from where it is to a point (a seat, or the ground)
    kidJump(k, to, T, then) { k.jump = { from: V(k.x, k.gy != null ? k.gy : k.surf.y), to, T, t: 0, then }; k.ride = null; this.play('duck.peep', 0.25, B.rnd(1.1, 1.3), k.x); k.cheep = 0.3; }
    comeOut() {
      this.hidden = false; this.vis = 1; this.x = this.houseX(); this.y = this.host.top * 0.5;
      const g = this.groundAt(this.x, this.host.top + 10) || this.grounds().find((s) => s.id === 'floor'); this.flyTo(clamp(this.x, g.x0 + 20, g.x1 - 20), g.y, 'land');
      this.kids.forEach((k, i) => { k.ride = k.dumb ? 'tail' : i; k.jump = null; k.missed = false; });
      this.unboardAfter = this.kids.length > 0;
      this.sendIcon();
    }
    // the same commands as every animal
    command(c) {
      if (c === 'house') this.toggleHouse();
      else if (c === 'quiet') { this.muted = !this.muted; this.sendIcon(); }
      else if (c === 'calm') this.calm = !this.calm;
      else if (c === 'sleep') { if (this.hidden) this.comeOut(); this.asleep = !this.asleep; if (this.asleep) { this.mode = 'sleep'; this.wait = 99; } else { this.mode = 'idle'; this.wait = 1; } this.sendIcon(); }
      else if (c === 'help') { this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic sur moi : je cancane', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !', 'Double-clic ailleurs : du pain !']; this.tipT = 0; this.bubble = null; }
      else if (c === 'come') this.comeTo(this.host.mouse);
      else if (c === 'leave') this.host.quit && this.host.quit();
      return { muted: this.muted, calm: this.calm, asleep: !!this.asleep };
    }
    comeTo(p) {   // walks there if it is on the same edge, flies there otherwise (with the ducklings aboard)
      if (this.hidden) this.comeOut();
      if (this.calm || this.air) return;
      const g = this.groundAt(p.x, p.y - 30) || this.grounds().find((s) => s.id === 'floor'), same = this.surf && g.id === this.surf.id;
      if (same) this.go(p.x, true, 'quack'); else this.takeFamily(clamp(p.x, g.x0 + 20, g.x1 - 20), g.y, 'land');
    }
    // ------------------------------------------------------------ bread
    stepCrumbs(dt) {
      for (const c of this.crumbs) if (!c.rest) { c.vy += 1200 * dt; const y0 = c.y; c.y += c.vy * dt; c.x += c.vx * dt; const g = this.grounds().find((s) => c.x >= s.x0 && c.x <= s.x1 && y0 <= s.y && c.y >= s.y); if (g) { c.y = g.y - 1; if (c.vy > 150) { c.vy *= -0.3; c.vx *= 0.5; } else c.rest = true; } }
      for (const c of this.crumbs) c.age = (c.age || 0) + dt;
      this.crumbs = this.crumbs.filter((c) => !c.gone && c.age < 60 && c.y < this.host.h + 20);
      if (this.mode === 'idle' && this.crumbs.some((c) => c.rest && this.surf && Math.abs(c.y + 1 - this.surf.y) < 4)) this.wait = Math.min(this.wait, 0.2);
    }
    // ------------------------------------------------------------ the ducklings: each follows the one in front
    stepKids(dt) {
      const s = 0.45, F = this.F, asleep = this.mode === 'sleep' && this.sitK > 0.4, L = this.lesson;
      const floor = this.grounds().find((g) => g.id === 'floor') || { id: 'floor', y: this.floorY(), x0: 14, x1: this.host.w - 14 };
      const m = this.host.mouse;
      this.kids.forEach((k, i) => {
        k.gy = null;
        // their ground: the floor, or the window they were brought to (it moves with the window; gone, they drop to the floor)
        if (!k.surf) k.surf = { ...floor };
        if (k.surf.id === 'floor') Object.assign(k.surf, { y: floor.y, x0: floor.x0, x1: floor.x1 });
        else if (!k.jump && k.ride == null) { const w = (this.host.windows || []).find((q) => q.id === k.surf.id); if (!w) { k.surf = { ...floor }; k.x = clamp(k.x, floor.x0, floor.x1); k.tumbleT = 1.2; this.play('duck.peep', 0.3, 0.8, k.x); } else { const dx = w.x - k.surf.win.x; k.x += dx; for (const f of k.feet) f.x += dx; k.surf.win = { ...w }; k.surf.y = w.y; k.surf.x0 = w.x + 12; k.surf.x1 = w.x + w.w - 12; } }
        if (k.jump || k.ride != null) for (const f of k.feet) { if (k.ride !== 'tail') { f.x = k.x + f.s * 0.5; f.lift = k.jump ? 1.5 : 0; } }   // its feet stay with it in the air (no stretched legs)
        if (k.jump) {   // an arc from where it was to where it goes (the seat moves with her)
          const j = k.jump; j.t += dt / j.T; const e = Math.min(1, j.t), to = j.to(), h = 22 * F * 0.45 * 1.6;
          k.x = lerp(j.from.x, to.x, e); k.gy = lerp(j.from.y, to.y, e) - Math.sin(Math.PI * e) * h; k.flap = 1; k.sit = 0;
          if (j.t >= 1) {
            k.jump = null;
            if (j.then === 'miss' || j.then === 'drop' || j.then === 'down') { k.surf = this.surf ? { ...this.surf } : k.surf; k.gy = null; k.feet = this.newFeet(k.x, F * s); if (j.then !== 'down') { k.tumbleT = 1.4; this.play('duck.peep', 0.3, 0.8, k.x); } }
            else k.ride = j.then;
          }
          if (k.tumbleT > 0) { k.tumbleT -= dt; k.tumble = B.approach(k.tumble, k.tumbleT > 0.5 ? Math.PI : 0, 7, dt); }
          return;
        }
        if (k.ride != null) {   // riding: sits on her back; the dummy hangs from her tail by its bill, legs paddling
          const p = this.seat(k.ride); k.facing = this.facing; k.x = p.x; k.v = 0; k.flap = k.ride === 'tail' ? 0.6 : 0;
          if (k.ride === 'tail') { k.gy = p.y + 15 * F * 0.45 * 1.6; k.sit = 0; k.trip = 0; k.dangle = Math.sin(this.t * 6) * 0.25; for (const f of k.feet) { f.x = k.x + Math.sin(this.t * 14 + f.s) * 2; f.lift = 1.2 + Math.sin(this.t * 14 + f.s); } }
          else { k.gy = p.y; k.sit = 1; k.dangle = 0; }
          k.head = V(6.4, -15.5 + k.sit * 2.5); k.peepIn -= dt; if (k.peepIn <= 0) { k.peepIn = B.rnd(1, 4); this.play('duck.peep', 0.14, B.rnd(1, 1.3), k.x); k.cheep = 0.18; }
          k.cheep = Math.max(0, k.cheep - dt); return;
        }
        k.dangle = 0;
        if (k.tumbleT > 0 && !L) { k.tumbleT -= dt; k.tumble = B.approach(k.tumble, k.tumbleT > 0.5 ? Math.PI : 0, 7, dt); }
        const lead = i === 0 ? this : this.kids[i - 1], gap = (i === 0 ? 30 : 20) * F, withMum = this.sameGround(k);
        let to = lead.x - lead.facing * gap;
        // little quests of their own: a look round, pecking the ground, chasing a brother, the mouse; the dummy gets lost more
        if (withMum && !asleep && !L && this.mode !== 'board' && !k.quest && B.chance(dt * (k.dumb ? 0.12 : 0.06))) {
          const r = Math.random(), mo = m.inside && Math.abs(m.y - k.surf.y) < 140 && Math.abs(m.x - k.x) < 320;
          if (mo && r < 0.35) k.quest = { kind: 'mouse', t: 3 };
          else if (r < 0.6) { const j = this.kids[(i + 1 + B.irnd(0, 1)) % this.kids.length]; if (j !== k) k.quest = { kind: 'chase', who: j, t: 2.5 }; }
          else k.quest = { kind: 'look', x: clamp(k.x + (B.chance(0.5) ? 1 : -1) * B.rnd(60, 170), k.surf.x0 + 10, k.surf.x1 - 10), t: 6 };
        }
        if (k.quest) {
          const q = k.quest; q.t -= dt;
          if (q.kind === 'mouse') to = m.x; else if (q.kind === 'chase') { to = q.who.x; if (Math.abs(q.who.x - k.x) < 12 * F && !q.who.quest) { q.who.quest = { kind: 'look', x: clamp(q.who.x + Math.sign(q.who.x - k.x || 1) * 70, k.surf.x0, k.surf.x1), t: 2 }; this.play('duck.peep', 0.25, 1.4, k.x); } }
          else { to = q.x; if (Math.abs(q.x - k.x) < 5) { k.peckT = 1.2; q.t = Math.min(q.t, 1.2); } }
          if (q.t <= 0) k.quest = null;
        }
        // too far: she calls (a quack) and they come running back; the dummy stops once on the way to peck something
        if (withMum && Math.abs(k.x - this.x) > 230 && !k.called && !this.air) { k.called = true; k.quest = null; if (!(this.callT > 0)) { this.callT = 3; this.quack(false); this.facing = k.x > this.x ? 1 : -1; } if (k.dumb) k.stopOnce = true; }
        if (k.called) { to = this.x - this.facing * (24 + i * 12) * F; if (k.dumb && k.stopOnce && Math.abs(to - k.x) < 120) { k.stopOnce = false; k.peckT = 1.4; } if (Math.abs(to - k.x) < 30) k.called = false; }
        if (!withMum) { to = k.x; if (B.chance(dt * 0.4)) { this.play('duck.peep', 0.22, 1.35, k.x); k.cheep = 0.25; } }   // apart from her: they wait and call
        if (k.peckT > 0) { k.peckT -= dt; to = k.x; }
        for (const o of this.kids) if (o !== k && !o.jump && o.ride == null && Math.abs(o.x - to) < 11 * F && !asleep) to += (to >= o.x ? 1 : -1) * (11 * F - Math.abs(o.x - to));   // room between them
        // the mother sleeps: they come and tuck themselves under her (under the breast, the belly, the wing)
        if (asleep) to = this.x + this.facing * [13.5, 3, -13][i % 3] * F;   // one peeks out in front of her breast, one under her, one by her tail
        // the flying lesson: they stand in a row in front of her
        if (L) to = this.x + L.dir * (24 + i * 15) * F;
        if (this.mode === 'board') to = this.x - this.facing * (12 + i * 11) * F;
        if (k.oops > 0) { k.oops -= dt; to = k.x - k.facing * 60; if (k.oops <= 0) { k.cheep = 0.3; this.play('duck.peep', 0.25, 1.3, k.x); } }   // the dummy wanders the wrong way a moment
        const d = to - k.x, run = Math.abs(d) > 80;
        const sp = k.tumble > 0.05 || k.sit > 0.5 ? 0 : Math.abs(d) > 3 ? (run || k.called || (k.quest && k.quest.kind === 'chase') ? 120 : 52) * Math.min(1, Math.abs(d) / 20) * (k.dumb ? 0.85 : 1) : 0;
        k.v = B.approach(k.v, sp, 9, dt);
        if (k.v > 3) { k.facing = d > 0 ? 1 : -1; k.x = clamp(k.x + k.facing * k.v * dt, k.surf.x0 + 6, k.surf.x1 - 6); } else if (L) k.facing = -L.dir; else if (asleep) k.facing = this.facing; else k.facing = lead.x > k.x ? 1 : -1;
        const lifted = k.hop > 0 ? 0 : this.stepFeet(k, F * s, dt);
        k.bob = B.approach(k.bob, lifted, 20, dt);
        // sitting down to sleep against her
        k.sit = B.approach(k.sit, asleep && Math.abs(d) < 6 ? 1 : 0, 3, dt); k.asleep = k.sit > 0.8;
        // a hop (the lesson), little wings beating; the dummy lands on its back, kicks, rolls back up
        if (k.hop > 0 || k.hopV > 0) { k.hopV -= 700 * dt; k.hop = Math.max(0, k.hop + k.hopV * dt); if (k.hop === 0) { k.hopV = 0; if (k.dumb && L) { k.tumbleT = 1.6; this.play('duck.peep', 0.3, 0.8, k.x); } } }
        k.flap = B.approach(k.flap, k.hop > 0 ? 1 : 0, 12, dt);
        if (k.tumbleT > 0) { k.tumbleT -= dt; k.tumble = B.approach(k.tumble, k.tumbleT > 0.5 ? Math.PI : 0, 7, dt); } else k.tumble = B.approach(k.tumble, 0, 7, dt);
        // the dummy trips now and then while it walks, and sometimes wanders off the wrong way
        if (k.dumb && !asleep && !L) { if (k.v > 20 && B.chance(dt * 0.07)) { k.trip = 1; this.play('duck.peep', 0.25, 0.85, k.x); } if (k.v > 20 && B.chance(dt * 0.04)) k.oops = 0.9; }
        k.trip = Math.max(0, k.trip - dt * 1.4);
        k.head = k.peckT > 0 ? V(8.6, -9 + Math.abs(Math.sin(k.peckT * 10)) * 3) : k.quest && k.quest.kind === 'mouse' && k.v < 5 ? V(6, -17.5) : V(6.4 + Math.sin(this.t * 13 + i) * 0.6 * Math.min(1, k.v / 30), -15.5 + k.sit * 2.5);   // pecking, looking up at the mouse
        if (!k.asleep) { k.peepIn -= dt; if (k.peepIn <= 0) { k.peepIn = B.rnd(run ? 0.3 : 3, run ? 0.9 : 11); this.play('duck.peep', 0.16, B.rnd(0.9, 1.25), k.x); k.cheep = 0.18; } }
        k.cheep = Math.max(0, k.cheep - dt); k.blink = Math.max(0, k.blink - dt * 6); if (B.chance(dt * 0.3)) k.blink = 1;
      });
      // the lesson: the mother beats her wings and quacks, then each duckling in turn tries a hop with its little wings
      if (L) {
        L.t += dt;
        if (L.t > 1.6 + L.next * 1.2 && L.next < this.kids.length) { const k = this.kids[L.next]; k.hopV = k.dumb ? 150 : 210 + L.next * 25; k.hop = 0.01; k.cheep = 0.4; this.play('duck.peep', 0.3, 1.3, k.x); L.next++; }
        if (L.t > 2 + this.kids.length * 1.2 + 1.4) { this.lesson = null; this.mode = 'idle'; this.wait = 1.5; this.quack(true); }
      }
    }
    // a flying lesson for the ducklings
    startLesson() {
      if (!this.kids.length || this.air) return;
      const dir = this.kids[0].x > this.x ? 1 : -1; this.facing = dir; this.mode = 'lesson'; this.lesson = { t: 0, next: 0, dir }; this.quack(false);
    }
    down(p, e, count) {
      if (this.menu) { const it = this.menuItemAt(p); this.menu = null; if (it) this.command(it.c); return; }
      if (!B.inRect(p, this.rect())) return;
      this.press = { p: { ...p }, moved: false };
    }
    move(p) { const pr = this.press; if (!pr) return; if (!pr.moved && B.dist(p, pr.p) > 6) { pr.moved = true; this.air = { kind: 'held', t: 0 }; this.mode = 'idle'; this.surf = null; this.asleep = false; this.quack(true); } }
    up(p) {
      const pr = this.press; this.press = null; if (!pr) return;
      if (pr.moved && this.air && this.air.kind === 'held') { const v = this.mw.speed > 300 ? { x: clamp((p.x - pr.p.x) * 2, -400, 400), y: -120 } : { x: 0, y: 0 }; this.startFall(v); return; }
      if (this.mode === 'sleep') { this.asleep = false; this.mode = 'idle'; this.wait = 1; }
      this.quack(false); this.tailWag = 0.8; this.fl.add({ kind: 'heart', x: this.x + this.facing * 14 * this.F, y: this.G - 38 * this.F, vy: -22, sway: 12, size: 11 });
    }
    rightClick(p) { this.menu = this.menu ? null : { c: { x: clamp(this.x, 150, this.host.w - 150), y: Math.min(this.G - 50 * this.F, this.host.h - 140) }, t: 0 }; }
    globalClick(p, n) {
      if (n === 3) { this.comeTo(p); return; }
      if (n === 2 && B.can(this, 'bread') && !this.hidden && this.crumbs.length < 10 && !B.inRect(p, this.rect())) for (let i = 0; i < 4; i++) this.crumbs.push({ x: p.x + B.rnd(-16, 16), y: p.y, vx: B.rnd(-30, 30), vy: B.rnd(-60, 20), rest: false, age: 0, r: B.rnd(2, 3.2), rot: B.rnd(0, 3) });
    }
    // ------------------------------------------------------------ its menu: an arc of round pictures in its own style
    menuItems() { return [{ p: 'house', l: 'Maison', c: 'house' }, { p: 'sleep', l: this.asleep ? 'Réveil' : 'Dodo', c: 'sleep', on: !!this.asleep }, { p: 'quiet', l: 'Chut', c: 'quiet', on: this.muted }, { p: 'calm', l: 'Tranquille', c: 'calm', on: this.calm }, { p: 'help', l: 'Aide', c: 'help' }, { p: 'leave', l: 'Partir', c: 'leave' }]; }
    menuPos(i, n) { const m = this.menu, a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.74, R = 88; return { x: m.c.x + Math.cos(a) * R, y: m.c.y + Math.sin(a) * R + 30 }; }
    menuRect() { const m = this.menu; return { x: m.c.x - 150, y: m.c.y - 80, w: 300, h: 130 }; }
    menuItemAt(p) { const its = this.menuItems(); for (let i = 0; i < its.length; i++) if (B.dist(p, this.menuPos(i, its.length)) < 22) return its[i]; return null; }
    drawMenu(ctx) {
      const m = this.menu; if (!m) return;
      const its = this.menuItems(), k = B.back(Math.min(1, m.t / 0.25)), hov = this.menuItemAt(this.host.mouse);
      ctx.save(); ctx.globalAlpha = Math.min(1, m.t / 0.12);
      its.forEach((it, i) => {
        const q = this.menuPos(i, its.length), c = { x: lerp(m.c.x, q.x, k), y: lerp(m.c.y, q.y, k) }, r = (hov === it ? 21 : 19) * Math.min(1, 0.4 + k * 0.6);
        ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; B.fillCircle(ctx, c.x, c.y, r + 2, it.on ? '#e2a93a' : C.head); ctx.shadowColor = 'transparent';
        B.fillCircle(ctx, c.x, c.y, r, it.on ? '#fff1c4' : '#f4f2ea'); ctx.save(); B.circle(ctx, c.x, c.y, r - 1); ctx.clip(); this.drawPict(ctx, it.p, c.x, c.y, r, it.on); ctx.restore(); it._c = c; it._r = r;
      });
      for (const it of its) { const c = it._c, r = it._r; ctx.font = `${hov === it ? 700 : 600} 11px ${B.FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(it.l, c.x, c.y + r + 11); ctx.fillStyle = '#fff'; ctx.fillText(it.l, c.x, c.y + r + 11); }
      ctx.restore();
    }
    // its head as a small picture (eyes open or shut, a wing over the bill = quiet)
    headIcon(ctx, cx, cy, px, o = {}) {
      const keep = [this.billOpen, this.blink, this.eyesShut]; this.billOpen = 0; this.blink = 0; this.eyesShut = !!o.shut;
      ctx.save(); ctx.translate(cx - px * 0.18, cy + px * 0.05); const k = px / 17; ctx.scale(k, k);
      this.neckHead(ctx, V(3, 9), V(4.5, 0), false, 'neck'); this.neckHead(ctx, V(3, 9), V(4.5, 0), false, 'head');   // the head facing forward (x >= 4)
      if (o.wing) {   // the wing raised in front of the bill, its long feathers up like a finger on the lips
        ctx.save(); ctx.translate(11.2, 8.5); for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.16, L = 11.5 - Math.abs(i - 1.5) * 1.4; const tip = V(Math.cos(a) * L, Math.sin(a) * L); const P = [V(-1.2 + i * 0.4, 0), V(tip.x - 1.1, tip.y + 2), V(tip.x, tip.y), V(tip.x + 1.1, tip.y + 2), V(1.2 + i * 0.4, 0)]; shapeFill(ctx, P, i === 1 ? C.spec : shade(C.wing, 1 - i * 0.06), 0.7); ctx.strokeStyle = rgba(C.wingD, 0.6); ctx.lineWidth = 0.22; ctx.beginPath(); ctx.moveTo(i * 0.4, 0); ctx.lineTo(tip.x, tip.y + 0.6); ctx.stroke(); } ctx.restore(); }
      ctx.restore(); [this.billOpen, this.blink, this.eyesShut] = keep;
    }
    drawPict(ctx, kind, cx, cy, r, on) {
      ctx.save();
      if (kind === 'house') {   // a nest of twigs with an egg
        B.fillEllipse(ctx, cx, cy + r * 0.25, r * 0.62, r * 0.3, '#7a5530'); ctx.strokeStyle = '#a07a48'; ctx.lineWidth = r * 0.07; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(cx - r * 0.6 + i * r * 0.18, cy + r * 0.1); ctx.lineTo(cx - r * 0.45 + i * r * 0.16, cy + r * 0.45); ctx.stroke(); }
        B.fillEllipse(ctx, cx, cy - r * 0.05, r * 0.3, r * 0.38, '#f6f1e4'); B.fillEllipse(ctx, cx - r * 0.08, cy - r * 0.18, r * 0.1, r * 0.13, 'rgba(255,255,255,0.8)');
        B.fillEllipse(ctx, cx, cy + r * 0.12, r * 0.6, r * 0.16, '#8c6338');
      } else if (kind === 'sleep') { this.headIcon(ctx, cx, cy, r * 1.4, { shut: true }); ctx.fillStyle = '#f3c84a'; ctx.beginPath(); ctx.arc(cx + r * 0.5, cy - r * 0.5, r * 0.28, 0, TAU); ctx.arc(cx + r * 0.61, cy - r * 0.59, r * 0.24, 0, TAU, true); ctx.fill('evenodd'); }
      else if (kind === 'quiet') this.headIcon(ctx, cx, cy, r * 1.4, { wing: true });
      else if (kind === 'calm') this.headIcon(ctx, cx, cy, r * 1.4, { shut: true });
      else if (kind === 'help') { this.headIcon(ctx, cx - r * 0.1, cy, r * 1.35); ctx.font = `800 ${Math.round(r * 0.8)}px ${B.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#f4f2ea'; ctx.strokeText('?', cx + r * 0.55, cy - r * 0.45); ctx.fillStyle = C.headD; ctx.fillText('?', cx + r * 0.55, cy - r * 0.45); }
      else if (kind === 'leave') { ctx.translate(cx, cy); ctx.rotate(-0.5); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate((i - 2) * 0.22); B.fillEllipse(ctx, 0, -r * 0.4, r * 0.17, r * 0.55, i === 2 ? C.spec : shade(C.wing, 1 - i * 0.05)); ctx.restore(); } }
      ctx.restore();
    }
    iconPNG(px = 44) { const c = document.createElement('canvas'); c.width = c.height = px * 3; this.headIcon(c.getContext('2d'), px * 1.5, px * 1.5, px * 2.2, { wing: this.muted, shut: !!this.asleep }); return B.fitIcon(c, px); }
    sendIcon() { if (this.host.setIcon) try { this.host.setIcon(this.iconPNG()); } catch (e) {} }
    drawBubble(ctx) {
      const b = this.bubble; if (!b) return; const a = Math.min(1, b.t / 0.2, (3.8 - b.t) / 0.3); if (a <= 0) return;
      const x = this.x + this.facing * 16 * this.F, y = this.G - 40 * this.F, right = x < this.host.w - 280;
      ctx.save(); ctx.globalAlpha = a; ctx.font = `600 13px ${B.FONT}`; const w = ctx.measureText(b.text).width + 24, bx = right ? x : x - w, by = y - 28;
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, 28, 14) : ctx.rect(bx, by, w, 28); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#1f2a20'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, bx + 12, by + 14.5); ctx.restore();
    }

    // ================================================================ drawing
    draw(ctx) {
      const G = this.G;
      for (const c of this.crumbs) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); B.fillEllipse(ctx, 0, 0, c.r * 1.3, c.r, '#e2b768'); B.fillEllipse(ctx, -0.4, -0.4, c.r * 0.7, c.r * 0.5, '#f5dca0'); ctx.restore(); }
      if (this.hidden) return;
      ctx.save(); ctx.globalAlpha = this.vis;
      for (const k of this.kids) if (k.ride == null) this.drawKid(ctx, k);
      const onWin = this.surf && this.surf.win && !this.air;
      if (onWin) B.behind(ctx, this.host, this.surf.id, () => this.drawDuck(ctx, this.x, G, this.facing, this.F)); else this.drawDuck(ctx, this.x, G, this.facing, this.F);
      for (const k of this.kids) if (k.ride != null) this.drawKid(ctx, k);   // on her back, or hanging from her tail
      ctx.restore();
      this.fl.draw(ctx); this.drawBubble(ctx); this.drawMenu(ctx);
    }
    // an open wing from the shoulder: the arm, the long primaries fanned at the tip, the secondaries with the blue mirror
    openWing(ctx, sh, far) {
      // a real wing: the arm (shoulder to wrist) carries the secondaries with the blue mirror, the hand carries the long primaries.
      // In flight it spreads wide on the way down and folds at the wrist on the way up (the hand tucks in, the tip trails).
      const fl = this.air && this.air.kind === 'fly' && this.air.ph !== 'run', k = this.wingOpen, ph = this.wingPh;
      const top = fl ? (Math.sin(ph) + 1) / 2 : 0.5;   // 1 = wing at the top of the stroke, 0 = at the bottom
      const fold = fl ? Math.max(0, Math.cos(ph)) * 0.65 : 0.1;   // going up: the hand folds back at the wrist
      const landing = this.air && this.air.landing;
      // the arm always swings through the BACK (up, level behind, down under the body), never forward over the head
      const armA = landing ? -1.45 : fl ? -1.92 - (1 - top) * 2.44 : -2.25 + Math.sin(ph) * 0.6;
      const arm = V(Math.cos(armA), Math.sin(armA)), wrist = add(sh, mul(arm, 9.5 * k));
      const tr = norm(V(-1, 0.18));   // the trailing edge faces the tail
      const hand = norm(add(mul(arm, 1 - (0.12 + fold * 0.6)), mul(tr, 0.12 + fold * 0.6)));
      // the primaries: 8 long feathers fanned from the hand, the longest at the front
      const prim = [];
      for (let i = 0; i < 8; i++) { const t = i / 7, d = norm(add(mul(hand, 1 - t * 0.75), mul(tr, t * 0.75))), L = (16 - t * 6.5) * k * (1 - fold * 0.3); prim.push({ base: add(wrist, mul(sub(sh, wrist), t * 0.12)), tip: add(wrist, mul(d, L)), d }); }
      // the secondaries: 9 feathers along the arm, hanging back
      const sec = [];
      for (let i = 0; i < 9; i++) { const t = i / 8, base = V(lerp(wrist.x, sh.x, t), lerp(wrist.y, sh.y, t)), L = (9 - t * 2.4) * k; sec.push({ base, tip: add(base, mul(norm(add(tr, mul(arm, 0.15 - t * 0.3))), L)) }); }
      const col = far ? shade(C.wing, 0.78) : C.wing, colD = far ? shade(C.wingD, 0.8) : C.wingD, edge = rgba(C.line, 0.55);
      const feather = (b, t, w, fill) => { const d = norm(sub(t, b)), n = perp(d), m = V(lerp(b.x, t.x, 0.55), lerp(b.y, t.y, 0.55)); ctx.beginPath(); ctx.moveTo(b.x + n.x * w * 0.6, b.y + n.y * w * 0.6); ctx.quadraticCurveTo(m.x + n.x * w, m.y + n.y * w, t.x, t.y); ctx.quadraticCurveTo(m.x - n.x * w * 0.8, m.y - n.y * w * 0.8, b.x - n.x * w * 0.6, b.y - n.y * w * 0.6); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 0.35; ctx.stroke(); };
      ctx.lineJoin = 'round';
      for (let i = prim.length - 1; i >= 0; i--) feather(prim[i].base, prim[i].tip, 1.7 * k, shade(col, 0.82 + i * 0.02));   // back to front
      for (let i = sec.length - 1; i >= 0; i--) { const s0 = sec[i]; feather(s0.base, s0.tip, 1.55 * k, i >= 2 && i <= 6 ? (far ? shade(C.spec, 0.8) : C.spec) : col); }
      // the mirror's white edges, across the secondaries
      const mi = (t, f) => { const s0 = sec[t]; return V(lerp(s0.base.x, s0.tip.x, f), lerp(s0.base.y, s0.tip.y, f)); };
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 0.6; for (const f of [0.92, 0.3]) { ctx.beginPath(); ctx.moveTo(mi(2, f).x, mi(2, f).y); for (let t = 3; t <= 6; t++) ctx.lineTo(mi(t, f).x, mi(t, f).y); ctx.stroke(); }
      if (!far) { ctx.fillStyle = shade(C.specL, 1); for (let t = 2; t <= 6; t++) { const q = mi(t, 0.6); B.fillCircle(ctx, q.x, q.y, 0.45, rgba(C.specL, 0.6)); } }
      // the coverts: the arm itself, two rows of small rounded feathers over the bases
      const cov = [sh, wrist, add(wrist, mul(tr, 3.4 * k)), add(sh, mul(tr, 3.8 * k))];
      shapeFill(ctx, cov, far ? shade(C.wingL, 0.8) : C.wingL, 0.6);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const t = (i + r * 0.5) / 6, b0 = V(lerp(sh.x, wrist.x, t), lerp(sh.y, wrist.y, t)), q = add(b0, mul(tr, (1.6 + r * 1.6) * k)); ctx.fillStyle = rgba(r ? colD : C.wing, 0.55); ctx.beginPath(); ctx.ellipse(q.x, q.y, 1.4 * k, 0.9 * k, Math.atan2(arm.y, arm.x), 0, TAU); ctx.fill(); }
      ctx.strokeStyle = edge; ctx.lineWidth = 0.7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(wrist.x, wrist.y); ctx.stroke();   // the leading edge
    }
    // a leg: the thigh hidden in the body, the shin feathered at the top, the bare orange tarsus, the webbed foot
    leg(ctx, hipW, foot, F, far, kid, fc) {
      const tib = (kid ? 4.4 : D.tibia) * F, tar = (kid ? 3.4 : D.tarsus) * F, ground = V(foot.x, foot.y);
      const ankle = ik(hipW, ground, tib, tar, V(hipW.x - fc * 30, hipW.y + tib * 0.6)).joint;   // the joint bends BACKWARD, as in every bird
      const col = far ? shade(C.leg, 0.78) : C.leg, colD = shade(C.legD, far ? 0.8 : 1);
      ctx.lineCap = 'round';
      // the tarsus: a slim orange stalk, scaled
      ctx.strokeStyle = colD; ctx.lineWidth = (kid ? 1.7 : 2.1) * F; ctx.beginPath(); ctx.moveTo(ankle.x, ankle.y); ctx.lineTo(ground.x, ground.y); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = (kid ? 1.15 : 1.45) * F; ctx.beginPath(); ctx.moveTo(ankle.x, ankle.y); ctx.lineTo(ground.x, ground.y); ctx.stroke();
      // the lower shin, feathered, comes out of the belly
      const shin = tube([hipW, mid(hipW, ankle), ankle], 2.2 * F, 1.0 * F, 3);
      path(ctx, shin); ctx.fillStyle = far ? shade(C.flankD, 0.85) : C.flankD; ctx.fill();
      ctx.strokeStyle = colD; ctx.lineWidth = 1.3 * F; ctx.beginPath(); ctx.moveTo(ankle.x, ankle.y); ctx.lineTo(lerp(ankle.x, hipW.x, 0.25), lerp(ankle.y, hipW.y, 0.25)); ctx.stroke();
      // the foot: a flat paddle on the ground (three toes and the web between); lifted, it tips down and the web folds
      const lift = clamp(foot.lift / D.lift, 0, 1), len = (kid ? 3.2 : 4.8) * F;
      ctx.save(); ctx.translate(ground.x, ground.y); ctx.scale(fc, 1); ctx.rotate(lift * 1.15);
      const k = 1 - lift * 0.55, web = [V(-0.6 * F, -0.2 * F), V(len * 0.3, -1.25 * F * k), V(len * 0.75, -1.05 * F * k), V(len * 1.05, -0.2 * F), V(len * 1.02, 0.35 * F), V(len * 0.5, 0.5 * F), V(0, 0.45 * F)];
      ctx.fillStyle = far ? shade(C.leg, 0.75) : C.leg; ctx.beginPath(); ctx.moveTo(web[0].x, web[0].y); for (const q of web) ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = far ? shade(C.legL, 0.75) : rgba(C.legL, 0.9); ctx.beginPath(); ctx.moveTo(0.2 * F, -0.1 * F); ctx.lineTo(len * 0.35, -0.55 * F * k); ctx.lineTo(len * 0.95, -0.25 * F * k); ctx.lineTo(len * 0.55, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = colD; ctx.lineWidth = 0.32 * F; for (const yy of [-0.45, 0.05]) { ctx.beginPath(); ctx.moveTo(0.3 * F, 0); ctx.lineTo(len * 0.97, yy * F * k); ctx.stroke(); }   // the toes
      B.fillCircle(ctx, len * 1.0, 0, 0.32 * F, colD);
      ctx.restore();
      if (!lift) { ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(fc > 0 ? ground.x - 0.5 * F : ground.x - len - 0.5 * F, ground.y + 0.3 * F, len + F, 0.45 * F); }
    }
    // the duck itself, in its own frame (x forward with `facing`, y down, the ground at y = 0)
    drawDuck(ctx, X, G, facing, F) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      B.contactShadow(ctx, X, G, 15 * F, 2.4 * F, 0.22);
      const bodyY = -this.bob * 0.9 + this.sitK * 5.6 - (this.air && !(this.air.kind === 'fly' && this.air.ph === 'run') ? 4 : 0), piv = V(0, -13 + bodyY);
      const toWorld = (p) => V(X + facing * p.x * F, G + p.y * F);
      const bodyPt = (p) => { const q = rot(sub(p, V(0, -13)), this.pitch); return V(q.x, q.y - 13 + bodyY); };
      // legs: far one first (darker), then the body over their tops
      const hipL = bodyPt(V(D.hipX, D.hipY));
      if (this.sitK < 0.7) for (const f of [...this.feet].sort((a, b) => a.s - b.s)) {
        const far = f.s < 0, hw = toWorld(V(hipL.x + (far ? -0.6 : 0.6), hipL.y));
        if (this.air && !(this.air.kind === 'fly' && this.air.ph === 'run')) { const held = this.air.kind === 'held', land = this.air.landing || this.air.kind === 'fall', pad = Math.sin(this.t * 14 + f.s) * (held ? 2.2 : 0); this.leg(ctx, hw, land ? V(hw.x + facing * 4 * F, hw.y + 8 * F) : V(hw.x - facing * (held ? 4 + pad : 8.5) * F, hw.y + (held ? 6 - Math.abs(pad) : 2.2) * F), F, far, false, facing); }   // tucked back in flight, forward to land   // flying: the legs tucked back; carried: paddling
        else this.leg(ctx, hw, V(f.x, G - f.lift * F), F, far, false, facing);
      }
      ctx.save(); ctx.translate(X, G); ctx.scale(facing * F, F);
      if (this.wingOpen >= 0.35) this.openWing(ctx, bodyPt(V(3.4, -18.6)), true);
      // the tail: white fan, the black curled drake feathers on top (the tail wags after a quack)
      const wag = Math.sin(this.t * 30) * this.tailWag * 0.12 + (this.tailY || 0);
      ctx.save(); ctx.translate(-14.6, -14.2 + bodyY); ctx.rotate(this.pitch + wag);
      shapeFill(ctx, [V(0, 0), V(-4.6, -1.2), V(-5.6, 1.2), V(-2.2, 2.6), V(1.2, 2.2)], C.tail);
      ctx.strokeStyle = C.rump; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-0.8, -0.6); ctx.quadraticCurveTo(-2.4, -4.2, -0.4, -4.4); ctx.quadraticCurveTo(0.8, -4.2, 0.2, -3.2); ctx.stroke();
      ctx.restore();
      // ONE silhouette: the body, the neck and the head are filled as one shape (no part shows where it joins), then
      // coloured inside: green head and neck, the white collar, the chestnut breast, the grey flanks, the black rump
      const body = BODY.map(bodyPt), hc = V(this.head.x, this.head.y + bodyY * 0.6), back = hc.x < 4;
      const nb = bodyPt(D.neckBase), nm = V(lerp(nb.x, hc.x, 0.5) + (back ? -1 : 1.4), lerp(nb.y, hc.y, 0.55));
      const spn = spline([bodyPt(V(4.4, -14.6)), nb, nm, hc], 8), neck = spn.map((c, i) => ({ c, r: lerp(5.6, 3.7, i / (spn.length - 1)) }));   // the neck = a chain of discs: it bends any way and never opens a hole
      const HD = [V(4.4, -0.2), V(3.6, -3.6), V(0.2, -5.0), V(-3.6, -4.0), V(-4.8, -0.4), V(-3.6, 3.0), V(0, 4.1), V(3.8, 2.6)];
      const head = HD.map((p) => V(hc.x + (back ? -p.x : p.x), hc.y + p.y));
      const all = [body, neck, head], addP = (P0) => { if (P0[0].r) { for (const d of P0) { ctx.moveTo(d.c.x + d.r, d.c.y); ctx.arc(d.c.x, d.c.y, d.r, 0, TAU); } return; } const P = orient(P0), n = P.length; let m = mid(P[n - 1], P[0]); ctx.moveTo(m.x, m.y); for (let i = 0; i < n; i++) { m = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i].x, P[i].y, m.x, m.y); } ctx.closePath(); };
      const union = () => { ctx.beginPath(); for (const P of all) addP(P); };
      ctx.lineWidth = 1.0; ctx.strokeStyle = rgba(C.line, 0.55); for (const P of all) { ctx.beginPath(); addP(P); ctx.stroke(); }   // the dark edge, drawn under the fill: no line inside
      ctx.fillStyle = C.flank; union(); ctx.fill('nonzero');
      ctx.save(); union(); ctx.clip('nonzero');
      // neck and head green, chestnut below the collar
      ctx.save(); ctx.beginPath(); addP(neck); addP(head); ctx.clip('nonzero');
      ctx.fillStyle = B.rad(ctx, hc.x - 1.2, hc.y - 2.6, 0.4, 11, [[0, C.headL], [0.35, C.head], [1, C.headD]]); ctx.fillRect(hc.x - 20, hc.y - 20, 40, 40);
      ctx.fillStyle = B.rad(ctx, hc.x + (back ? -1.8 : 1.8), hc.y + 1.8, 0.2, 3.8, [[0, rgba(C.sheen, 0.5)], [1, rgba(C.sheen, 0)]]); ctx.fillRect(hc.x - 6, hc.y - 6, 12, 12);
      const cn = vlerpN(nb, hc, 0.16), dn = norm(sub(hc, nb)), pn = perp(dn);   // the collar low on the neck, just above the breast
      ctx.fillStyle = C.breast; ctx.beginPath(); ctx.moveTo(cn.x + pn.x * 14, cn.y + pn.y * 14); ctx.lineTo(cn.x - pn.x * 14, cn.y - pn.y * 14); ctx.lineTo(cn.x - pn.x * 14 - dn.x * 24, cn.y - pn.y * 14 - dn.y * 24); ctx.lineTo(cn.x + pn.x * 14 - dn.x * 24, cn.y + pn.y * 14 - dn.y * 24); ctx.fill();
      ctx.strokeStyle = C.ring; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(cn.x + pn.x * 6, cn.y + pn.y * 6); ctx.lineTo(cn.x - pn.x * 6, cn.y - pn.y * 6); ctx.stroke();   // the white collar
      ctx.restore();
      // the body: chestnut breast, black rump, fine barring, the darker back
      ctx.save(); path(ctx, body); ctx.clip();
      const br = bodyPt(V(10, -14));
      ctx.fillStyle = B.rad(ctx, br.x + 1, br.y - 2, 0.5, 9, [[0, C.breastL], [0.55, C.breast], [1, C.breastD]]); ctx.beginPath(); ctx.ellipse(br.x + 2.4, br.y + 0.2, 8.2, 8.6, 0, 0, TAU); ctx.fill();
      const rp = bodyPt(V(-14, -12)); ctx.fillStyle = B.rad(ctx, rp.x, rp.y, 0.5, 6, [[0, shade(C.rump, 1.8)], [1, C.rump]]); ctx.beginPath(); ctx.ellipse(rp.x - 1, rp.y, 5.6, 5.4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(C.flankD, 0.45); ctx.lineWidth = 0.18;
      for (let i = 0; i < 26; i++) { const p = bodyPt(V(-9 + (i % 9) * 2.1 + (i > 8 ? 1 : 0), -8.4 - Math.floor(i / 9) * 1.4)); ctx.beginPath(); ctx.moveTo(p.x - 0.7, p.y); ctx.quadraticCurveTo(p.x, p.y - 0.25, p.x + 0.7, p.y); ctx.stroke(); }
      for (let i = 0; i < 9; i++) { const p = bodyPt(V(6 + (i % 3) * 2, -15 + Math.floor(i / 3) * 2.2)); ctx.strokeStyle = rgba(C.breastD, 0.4); ctx.lineWidth = 0.2; ctx.beginPath(); ctx.arc(p.x, p.y, 0.9, 0.2, Math.PI - 0.2); ctx.stroke(); }   // scalloped breast feathers
      const bk = bodyPt(V(-2, -20)); ctx.fillStyle = B.lin(ctx, bk.x, bk.y - 1, bk.x, bk.y + 6, [[0, C.backD], [1, rgba(C.back, 0)]]); ctx.fillRect(bk.x - 14, bk.y - 2, 26, 8);
      ctx.restore();
      // the light over the whole silhouette: from the top left, shade underneath
      ctx.fillStyle = B.lin(ctx, 0, -32, 6, -4, [[0, 'rgba(255,245,225,0.2)'], [0.45, 'rgba(255,245,225,0)'], [0.7, 'rgba(20,10,0,0)'], [1, 'rgba(20,10,0,0.22)']]); ctx.fillRect(-26, -40, 52, 40);
      ctx.restore();
      // the folded wing: soft grey-brown, rows of feathers, the blue mirror edged white near the back
      const wing = WING.map(bodyPt);
      ctx.save(); const showFolded = this.wingOpen < 0.35;   // never see-through: the folded wing is there, or the open one replaces it
      if (showFolded) shapeFill(ctx, wing, C.wing, 0.9);
      ctx.save(); path(ctx, wing); ctx.clip(); if (!showFolded) ctx.globalAlpha = 0;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {   // rows of covert feathers, rounded tips
        const p = bodyPt(V(4 - i * 3.2 - r * 1.6, -17.6 + r * 1.9)); ctx.fillStyle = rgba(r % 2 ? C.wingL : C.wingD, 0.35);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 1.9, 1.05, -0.15, 0, Math.PI); ctx.fill();
      }
      const s0 = bodyPt(V(-11.2, -14.2)), s1 = bodyPt(V(-6.0, -13.7));   // the speculum: a narrow band, curved with the wing
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(s0.x - 0.2, s0.y - 1.05); ctx.quadraticCurveTo((s0.x + s1.x) / 2, s0.y - 1.6, s1.x + 0.3, s1.y - 1.15); ctx.lineTo(s1.x + 0.3, s1.y + 0.85); ctx.quadraticCurveTo((s0.x + s1.x) / 2, s0.y + 0.4, s0.x - 0.2, s0.y + 1.0); ctx.fill();
      ctx.fillStyle = B.lin(ctx, s0.x, s0.y, s1.x, s1.y, [[0, C.spec], [0.55, C.specL], [1, C.spec]]); ctx.beginPath(); ctx.moveTo(s0.x, s0.y - 0.7); ctx.quadraticCurveTo((s0.x + s1.x) / 2, s0.y - 1.2, s1.x, s1.y - 0.8); ctx.lineTo(s1.x, s1.y + 0.5); ctx.quadraticCurveTo((s0.x + s1.x) / 2, s0.y + 0.1, s0.x, s0.y + 0.65); ctx.fill();
      for (let i = 0; i < 5; i++) { const p = bodyPt(V(-15.4 + i * 1.3, -13.6 + i * 0.25)); ctx.fillStyle = rgba(C.wingD, 0.75); ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.4, 0.7, -0.2, 0, TAU); ctx.fill(); }   // the long tertials at the tip
      ctx.restore(); ctx.restore();
      // the neck: a soft curve from the shoulders up to the head; chestnut low, the white ring, green up to the head
      this.neckHead(ctx, bodyPt(D.neckBase), V(this.head.x, this.head.y + bodyY * 0.6), false, 'face');   // the bill and the eye, on the head of the silhouette
      if (this.wingOpen >= 0.35) this.openWing(ctx, bodyPt(V(4.4, -18.2)), false);
      ctx.restore(); ctx.restore();
    }
    neckHead(ctx, base, head, kid, part) {
      const midP = V(lerp(base.x, head.x, 0.45) + 1.6, lerp(base.y, head.y, 0.55));
      const neck = tube([V(base.x - 1, base.y + 3.5), V(base.x + 0.6, base.y + 1.4), midP, V(head.x - 1.0, head.y + 1.8)], 3.9, 3.3, 6);   // its base stays inside the body (no edge sticks out over the back)
      if (part === 'neck') {
      shapeFill(ctx, neck, C.head, 0.8);
      ctx.save(); path(ctx, neck); ctx.clip();
      const q = mid(base, midP); ctx.fillStyle = C.breast; ctx.fillRect(base.x - 6, q.y, 14, 12);   // chestnut low on the neck
      ctx.strokeStyle = C.ring; ctx.lineWidth = 0.95; ctx.beginPath(); ctx.moveTo(q.x - 5, q.y + 0.2); ctx.lineTo(q.x + 5, q.y - 0.6); ctx.stroke();   // the white collar
      ctx.restore();
      return; }
      // the head: round, green with a purple sheen, the eye, the bill (it opens to quack); turned back over the body when it preens or sleeps
      ctx.save(); ctx.translate(head.x, head.y); if (head.x < 4) ctx.scale(-1, 1);
      const hd = [V(4.2, -0.4), V(3.4, -3.6), V(0, -4.9), V(-3.6, -3.8), V(-4.6, -0.4), V(-3.4, 2.8), V(0, 3.9), V(3.6, 2.6)];
      if (part !== 'face') shapeFill(ctx, hd, C.head, 0.8);
      ctx.save(); path(ctx, hd); ctx.clip(); if (part === 'face') ctx.globalAlpha = 0;
      ctx.fillStyle = B.rad(ctx, -1.2, -2.4, 0.2, 4.4, [[0, rgba(C.headL, 0.85)], [1, rgba(C.headL, 0)]]); ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = B.rad(ctx, 1.8, 1.8, 0.2, 3.6, [[0, rgba(C.sheen, 0.55)], [1, rgba(C.sheen, 0)]]); ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
      // the bill: upper half fixed, lower half drops when it quacks; the nail at the tip, the nostril
      const o = this.billOpen * 0.42;
      ctx.save(); ctx.translate(3.0, 0.5); ctx.rotate(o);
      shapeFill(ctx, [V(0, 0.3), V(3.4, 0.8), V(7.2, 1.1), V(7.6, 0.4), V(3.6, -0.1), V(0, -0.2)], C.billD, 0.6);
      ctx.restore();
      shapeFill(ctx, [V(2.6, -1.6), V(5.4, -1.3), V(8.2, -0.6), V(10.2, 0.2), V(10.2, 0.9), V(7.6, 0.9), V(3.4, 0.9), V(2.6, 0.6)], C.bill, 0.6);
      ctx.fillStyle = rgba(C.billL, 0.7); ctx.beginPath(); ctx.ellipse(5.6, -0.7, 2.2, 0.45, 0.08, 0, TAU); ctx.fill();
      B.fillEllipse(ctx, 9.8, 0.45, 0.65, 0.55, C.nail); B.fillEllipse(ctx, 5.0, -0.5, 0.55, 0.22, rgba(C.line, 0.6));
      // the eye: dark, a catch light, it blinks
      const sh = this.eyesShut ? 1 : Math.sin(this.blink * Math.PI);
      B.fillEllipse(ctx, 0.9, -1.4, 1.0, 1.0 * (1 - sh * 0.9), C.eye); if (sh < 0.5) B.fillCircle(ctx, 1.2, -1.8, 0.33, '#ffffff');
      ctx.restore();
    }
    // a duckling: the same build, smaller; fluffy yellow down, a brown cap and back, a dark stripe through the eye
    drawKid(ctx, k) {
      const F = this.F * 0.45, G = k.gy != null ? k.gy : k.surf ? k.surf.y : this.floorY(), X = k.x, fc = k.facing, bodyY = -k.bob * 0.7 + k.sit * 4;   // the ducklings stay on the floor
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (k.gy == null) B.contactShadow(ctx, X, G, 9 * F * 1.6, 1.6 * F * 1.6, 0.16 * (1 - Math.min(1, k.hop / 40)));
      // a hop lifts it, a trip pitches it onto its nose, a tumble turns it over (round the middle of its body)
      const pv = V(X, G - 9 * F * 1.6 - k.hop); ctx.translate(pv.x, pv.y); ctx.rotate(fc * (k.tumble + k.trip * 1.1 - (k.ride === 'tail' ? 0.9 + (k.dangle || 0) : 0))); ctx.translate(-pv.x, -pv.y + -k.hop);
      const toWorld = (p) => V(X + fc * p.x * F * 1.6, G + p.y * F * 1.6);
      if (k.sit < 0.6) for (const f of [...k.feet].sort((a, b) => a.s - b.s)) this.leg(ctx, toWorld(V(-0.8 + (f.s < 0 ? -0.4 : 0.4), -7.6 + bodyY)), V(f.x, G - f.lift * F), F * 1.15, f.s < 0, true, fc);
      ctx.save(); ctx.translate(X, G); ctx.scale(fc * F * 1.6, F * 1.6);
      const body = [V(6.4, -10.4), V(5.4, -7), V(0, -5.4), V(-5.6, -6.6), V(-8.2, -9.2), V(-7.4, -12.2), V(-3, -14.6), V(3.2, -14.2)].map((p) => V(p.x, p.y + bodyY));
      // ONE fluffy silhouette: body, neck and a big round baby head together; down tufts all round its edge
      const hp = V(k.head.x, k.head.y + bodyY), hdL = [V(3.4, 0), V(2.8, -3.0), V(0, -3.9), V(-3.0, -3.0), V(-3.6, 0), V(-2.6, 2.6), V(0, 3.2), V(2.8, 2.4)];
      const headP = hdL.map((p) => add(hp, p)), neckP = tube([V(1.8, -9.6 + bodyY), V(3.6, -13 + bodyY), hp], 3.4, 3.0, 4), parts = [body, neckP, headP];
      const addP = (P0) => { const P = orient(P0), n = P.length; let m = mid(P[n - 1], P[0]); ctx.moveTo(m.x, m.y); for (let i = 0; i < n; i++) { m = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i].x, P[i].y, m.x, m.y); } ctx.closePath(); };
      for (const P of [body, headP]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (let j = 0; j < 3; j++) { const q = V(lerp(a.x, b.x, j / 3), lerp(a.y, b.y, j / 3)); B.fillCircle(ctx, q.x, q.y, 0.95, '#efc936'); } }   // the down
      ctx.lineWidth = 0.75; ctx.strokeStyle = 'rgba(120,85,20,0.5)'; for (const P of parts) { path(ctx, P); ctx.stroke(); }
      ctx.fillStyle = '#f7d84a'; ctx.beginPath(); for (const P of parts) addP(P); ctx.fill('nonzero');
      ctx.save(); ctx.beginPath(); for (const P of parts) addP(P); ctx.clip('nonzero');
      ctx.fillStyle = B.rad(ctx, -3, -13 + bodyY, 0.5, 7, [[0, '#8a6a32'], [1, 'rgba(138,106,50,0)']]); ctx.fillRect(-10, -16 + bodyY, 18, 12);   // the brown back
      ctx.fillStyle = '#8a6a32'; ctx.beginPath(); ctx.ellipse(hp.x - 0.6, hp.y - 3.6, 3.6, 1.9, 0.1, 0, TAU); ctx.fill();   // the cap
      ctx.fillStyle = B.lin(ctx, 0, -20 + bodyY, 4, -4 + bodyY, [[0, 'rgba(255,250,220,0.3)'], [0.5, 'rgba(255,250,220,0)'], [1, 'rgba(120,80,10,0.22)']]); ctx.fillRect(-10, -22 + bodyY, 20, 20);   // light from above
      ctx.restore();
      ctx.save(); ctx.translate(-0.6, -10.4 + bodyY); ctx.rotate(-k.flap * (0.9 + Math.sin(this.t * 40) * 0.7)); ctx.fillStyle = 'rgba(150,110,40,0.7)'; ctx.beginPath(); ctx.ellipse(-2.2, 0.6, 3, 1.4, -0.2, 0, TAU); ctx.fill(); ctx.restore();   // the little wing (it beats when it tries to fly)
      ctx.save(); ctx.translate(hp.x, hp.y);
      ctx.strokeStyle = 'rgba(90,60,20,0.7)'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(-2.6, -0.6); ctx.lineTo(2.6, -0.9); ctx.stroke();   // the stripe through the eye
      const o = k.cheep > 0 ? 0.35 : 0;
      ctx.save(); ctx.translate(2.4, 0.5); ctx.rotate(o); B.fillEllipse(ctx, 1.5, 0.2, 1.7, 0.45, '#b5772a'); ctx.restore();
      B.fillEllipse(ctx, 3.9, -0.1, 1.9, 0.6, '#d39a3e');
      const sh = k.asleep ? 1 : Math.sin(k.blink * Math.PI); B.fillEllipse(ctx, 1.2, -0.9, 0.75, 0.75 * (1 - sh * 0.9), C.eye); if (sh < 0.5) B.fillCircle(ctx, 1.4, -1.2, 0.25, '#fff');
      ctx.restore(); ctx.restore(); ctx.restore();
    }
  }

  B.Duck = Duck;
})();
