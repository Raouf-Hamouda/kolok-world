// L'OISEAU: a wallcreeper (tichodrome echelette), ash grey with a black throat and crimson wings.
// Its woven nest sits in the menu bar (Mac) or on the taskbar (Windows). It breathes, looks around, flicks
// its tail and wings, sings (notes float out of its open bill), sleeps fluffed up in the nest, and goes out
// for short flap-and-glide flights. Scared, it gives an alarm call, flees and lays an egg that breaks on the
// Dock or the taskbar. Pet it: it fluffs up and trills. Click it: it takes fright. Click a broken egg: it is
// cleaned away. Drag the nest: it moves (remembered). Double click the nest: quiet / song again.
(function () {
  'use strict';
  const B = window.B, TAU = B.TAU, A = B.audio, S_ = B.snd;

  // ---------- sounds: thin high whistles like the real bird ----------
  const tone = (t, parts) => {   // parts: [start, dur, f0, f1, vol]
    let v = 0;
    for (const [s0, d, f0, f1, vol] of parts) {
      const u = t - s0; if (u < 0 || u > d) continue;
      const env = Math.sin(Math.PI * u / d), ph = TAU * (f0 * u + ((f1 - f0) * u * u) / (2 * d));
      v += (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * env * (vol || 1);
    }
    return v * 0.5;
  };
  A.def('bird.song', 1.5, (t) => tone(t, [[0, 0.22, 2600, 3000], [0.3, 0.18, 3400, 3000], [0.56, 0.22, 2700, 3100], [0.88, 0.5, 3000, 4600]]));
  A.def('bird.song2', 1.3, (t) => tone(t, [[0, 0.16, 3100, 3500], [0.22, 0.16, 3100, 3500], [0.46, 0.6, 2800, 4300, 1.1]]));
  A.def('bird.alarm', 0.2, (t) => tone(t, [[0, 0.06, 4300, 3600], [0.1, 0.06, 4300, 3600]]));
  A.def('bird.trill', 0.6, (t) => tone(t, Array.from({ length: 8 }, (_, i) => [i * 0.07, 0.06, 3600 + (i % 2) * 300, 3900, 0.7])));
  A.def('bird.crack', 0.12, (t, st) => S_.noise(st, 0.6) * Math.pow(1 - t / 0.12, 3) * 1.4);
  A.def('bird.splat', 0.25, (t, st) => S_.noise(st, 0.12) * Math.exp(-t * 18) * 1.6);
  A.def('bird.flap', 0.09, (t, st) => S_.noise(st, 0.3) * Math.sin(Math.PI * t / 0.09) * 0.5);
  A.def('bird.wipe', 0.3, (t, st) => S_.noise(st, 0.4) * Math.sin(Math.PI * t / 0.3) * 0.35);

  const C = {
    greyL: '#b9bdc3', grey: '#9aa0a7', greyD: '#787e86', mantle: '#828890', black: '#141416', white: '#ffffff',
    crimson: '#dc1c38', crimsonL: '#f2475e', crimsonD: '#94091f', cream: '#f7f2e6', yolk: '#fcb20f', yolkL: '#ffe58a',
  };
  const BASE = Object.assign({}, C);
  // Prestige: the kingfisher's colours, blue back and orange wings
  const PRESTIGE = { greyL: '#7fd0f2', grey: '#2a9fe0', greyD: '#1668b0', mantle: '#1b7fc8', black: '#0c2a4a', crimson: '#ff8a1c', crimsonL: '#ffb45a', crimsonD: '#c2560a' };

  // ---------- bird shapes (bird space: facing +x, y UP, origin at the body centre) ----------
  const P2 = (f) => { const p = new Path2D(); f(p); return p; };
  const BODY = P2((p) => {
    p.moveTo(-14, 4);
    p.quadraticCurveTo(-3, 9.6, 7.5, 8.2);
    p.quadraticCurveTo(10.5, 8.6, 11.5, 6.5);
    p.lineTo(13.5, -2.5);
    p.quadraticCurveTo(10, -8.8, 3, -8.6);
    p.quadraticCurveTo(-5, -8.6, -12, -4);
    p.quadraticCurveTo(-16, 0, -14, 4);
    p.closePath();
  });
  const HEAD = P2((p) => {   // head and neck, drawn around the neck pivot (10, 5)
    p.moveTo(4, 7.5);
    p.quadraticCurveTo(7, 11.6, 12, 11.4);
    p.quadraticCurveTo(17.5, 11.4, 20.6, 7.6);
    p.lineTo(20.8, 4.4);
    p.quadraticCurveTo(19, 0.2, 14, -2.6);
    p.lineTo(6, -2);
    p.closePath();
  });
  const FOLDED = P2((p) => {
    p.moveTo(10, 5.5); p.quadraticCurveTo(-3, 9.8, -21, 2.4);
    p.quadraticCurveTo(-24.4, 1.4, -23.6, -0.6); p.quadraticCurveTo(-5, -5.4, 10, 0); p.closePath();
  });
  const feather = (L, w) => P2((p) => {
    p.moveTo(0, w * 0.7); p.lineTo(L - w * 1.3, w); p.quadraticCurveTo(L + w * 0.7, 0, L - w * 1.3, -w); p.lineTo(0, -w * 0.7); p.closePath();
  });
  const FEATHERS = Array.from({ length: 11 }, (_, i) => { const L = 37 - i * 1.1 - (i > 7 ? (i - 7) * 1.6 : 0); return { L, path: feather(L, 2.8) }; });
  const TAILF = feather(21, 2.7);

  // ---------- the nest, drawn once into two sprites (back half, and the front rim that hides the feet) ----------
  const nestArt = (NS) => {
    const r = B.seeded(0x7ec4);
    const browns = ['#664729', '#85613d', '#4f3520', '#9a7850', '#755433', '#5c3f24'];
    const twig = (pts, w, c) => ({ pts, w, c });
    const woven = (rx, ry, cy, t0, span) => twig(Array.from({ length: 8 }, (_, k) => { const t = t0 + span * k / 7; return { x: Math.cos(t) * rx + r.r(-0.6, 0.6), y: cy + Math.sin(t) * ry + r.r(-0.6, 0.6) }; }), r.r(1.3, 2.6), r.pick(browns));
    const W = [];
    for (let row = 0; row < 9; row++) { const k = row / 8, rx = 40 * Math.sqrt(1 - k * k * 0.85), cy = -3 - k * 25, ry = 7 * (1 - k * 0.6); for (let i = 0; i < 10; i++) W.push(woven(rx, ry, cy, r.r(Math.PI * 0.95, Math.PI * 1.85), r.r(0.5, 1.1))); }
    const strays = Array.from({ length: 14 }, () => { const side = r() < 0.5 ? -1 : 1, y = r.r(-22, -2), x0 = side * r.r(26, 37); const a = { x: x0, y }, b = { x: x0 + side * r.r(8, 16), y: y + r.r(-6, 5) }; return twig([a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + r.r(-2, 2) }, b], r.r(0.9, 1.6), r.pick(browns)); });
    const backRim = Array.from({ length: 12 }, () => woven(38, 6, 0, r.r(0.05, 2.5), r.r(0.6, 1.2)));
    const frontRim = Array.from({ length: 16 }, () => woven(39, 6.5, -0.5, r.r(Math.PI, Math.PI * 1.78), r.r(0.5, 1)));
    const moss = []; for (let c = 0; c < 6; c++) { const t = r.r(Math.PI * 1.1, Math.PI * 1.9), k = r.r(0, 0.6), cx = Math.cos(t) * 38 * (1 - k * 0.35), cy = -3 - k * 20 + Math.sin(t) * 6; for (let i = 0; i < 7; i++) moss.push({ x: cx + r.r(-4, 4), y: cy + r.r(-2, 2), r: r.r(0.8, 1.8), c: r.pick(['#5c782f', '#728f3f', '#47602a', '#8aa04f']) }); }
    const wool = Array.from({ length: 12 }, () => ({ x: r.r(-26, 26), y: r.r(-1.5, 2.5), r: r.r(3, 6), a: r.r(-0.4, 0.4) }));
    const down = Array.from({ length: 4 }, () => ({ x: r.r(-22, 22), y: r.r(0, 2), a: r.r(-0.7, 0.7) }));
    const drawTwig = (ctx, t) => {
      ctx.beginPath(); t.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(30,18,10,0.85)'; ctx.lineWidth = t.w + 0.9; ctx.stroke();
      ctx.strokeStyle = t.c; ctx.lineWidth = t.w; ctx.stroke();
      ctx.save(); ctx.translate(0, t.w * 0.25); ctx.strokeStyle = 'rgba(232,205,160,0.38)'; ctx.lineWidth = t.w * 0.35; ctx.stroke(); ctx.restore();
    };
    const box = { w: 100 * NS, h: 56 * NS }, ox = 50, oy = 14;   // sprite space: x -50..50, y +14..-42 (y up)
    const prep = (ctx) => { ctx.translate(ox * NS, oy * NS); ctx.scale(NS, -NS); };
    const back = B.sprite(box.w, box.h, (ctx) => {
      prep(ctx);
      const bowl = P2((p) => { p.moveTo(-41, 0); p.bezierCurveTo(-36, -40, 36, -40, 41, 0); p.bezierCurveTo(30, 7, -30, 7, -41, 0); p.closePath(); });
      ctx.save(); ctx.clip(bowl); ctx.fillStyle = B.lin(ctx, 0, 4, 0, -30, [[0, '#5e4226'], [1, '#2a1b0f']]); ctx.fillRect(-45, -35, 90, 45); ctx.restore();
      strays.forEach((t) => drawTwig(ctx, t));
      [...W].reverse().forEach((t) => drawTwig(ctx, t));
      moss.forEach((m) => B.fillEllipse(ctx, m.x, m.y, m.r, m.r * 0.7, m.c));
      backRim.forEach((t) => drawTwig(ctx, t));
      ctx.save(); B.ellipse(ctx, 0, 1, 33, 6); ctx.clip();
      ctx.fillStyle = B.lin(ctx, 0, 7, 0, -5, [[0, '#120b06'], [1, '#3d2a19']]); ctx.fillRect(-35, -6, 70, 14); ctx.restore();
      wool.forEach((w) => { ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.a); B.fillEllipse(ctx, 0, 0, w.r, w.r * 0.4, 'rgba(240,236,226,0.9)'); ctx.restore(); });
    });
    const front = B.sprite(box.w, box.h, (ctx) => {
      prep(ctx);
      frontRim.forEach((t) => drawTwig(ctx, t));
      moss.slice(0, 14).forEach((m) => B.fillEllipse(ctx, m.x * 0.95, -2.5, m.r, m.r * 0.6, m.c));
      down.forEach((d) => { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a); B.fillEllipse(ctx, 0, 0, 5, 1.6, 'rgba(215,218,222,0.95)'); ctx.strokeStyle = '#7a7f87'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(5, 0); ctx.stroke(); ctx.restore(); });
    });
    return { back, front, ox: ox * NS, oy: oy * NS, w: box.w, h: box.h };
  };

  class Bird {
    static title = 'Oiseau';
    static skills = [
      { id: 'sing', name: 'Chanter', level: 1 }, { id: 'sleep', name: 'Dormir dans son nid', level: 1 },
      { id: 'fly', name: 'Voler', level: 1 }, { id: 'egg', name: 'Pondre un œuf quand il a peur', level: 2 },
    ];
    constructor(host) {
      Object.assign(C, BASE, B.prestige(host) ? PRESTIGE : {});
      this.host = host;
      this.S = host.web ? 0.81 : 0.66;     // 10% bigger than before (26 nov)
      this.NS = host.web ? 0.64 : 0.52;
      this.muted = false;
      this.fl = new B.Floaters();
      this.mw = new B.MouseWatch();
      this.t = 0;
      this.art = nestArt(this.NS);
      this.inBar = host.top > 20;   // a menu bar to nest in (Mac, website); otherwise the taskbar
      const saved = this.loadNest();
      this.nest = saved || this.defaultNest();
      this.pos = this.perch(); this.vel = { x: 0, y: 0 }; this.facing = -1;
      this.mode = 'perched';   // perched, sleeping, flying, fleeing
      this.onNest = true; this.landing = false; this.landingNest = false; this.target = null; this.hops = 0;
      this.clock = { perch: B.rnd(20, 40), sing: B.rnd(2, 4), flick: B.rnd(1, 3), look: B.rnd(2, 5), tail: B.rnd(1, 3), sleep: 0, z: 0 };
      this.flap = 0; this.glide = 0; this.nextGlide = Math.PI / 2 + 6 * Math.PI;
      this.flick = 0; this.tailKick = 0; this.hopT = 0; this.singing = 0; this.noteIn = 0; this.fluff = 0; this.blink = 0; this.blinkIn = 3;
      this.head = { tilt: 0, turn: 0 };
      this.scareCool = 0; this.petT = 0; this.petCool = 0;
      this.eggs = []; this.shells = []; this.drips = []; this.splats = [];
      this.drag = null;
    }
    play(n, v, r) { if (!this.muted) A.play(n, v, r, (this.pos.x / this.host.w) * 2 - 1); }
    defaultNest() {
      const h = this.host;
      if (this.inBar) return { x: h.status ? h.status - 36 : h.w - (h.web ? 150 : 260), y: h.top - 15 * (this.NS / 0.47) * 0.9 };
      return { x: h.w - 220, y: h.floor - 26 * this.NS };
    }
    loadNest() {
      try { const v = JSON.parse(localStorage.getItem('bestioles.nest.' + (this.host.web ? 'web' : 'app'))); if (v && v.x > 20 && v.x < this.host.w - 20 && v.y > 10 && v.y < this.host.h) return v; } catch (_) {}
      return null;
    }
    saveNest() { try { localStorage.setItem('bestioles.nest.' + (this.host.web ? 'web' : 'app'), JSON.stringify(this.nest)); } catch (_) {} }
    perch() { return { x: this.nest.x, y: this.nest.y - 6.5 * this.S }; }
    nestRect() { const N = this.NS; return { x: this.nest.x - 46 * N, y: this.nest.y - 12 * N, w: 92 * N, h: 44 * N }; }
    birdRect() { const S = this.S; return { x: this.pos.x - 34 * S, y: this.pos.y - 24 * S, w: 68 * S, h: 46 * S }; }
    splatRect(s) { return { x: s.x - 34, y: s.y - 12, w: 68, h: 24 }; }
    hits() { return [this.birdRect(), this.nestRect(), ...this.splats.map((s) => this.splatRect(s))]; }
    get flying() { return this.mode === 'flying' || this.mode === 'fleeing'; }
    get inNest() { return this.onNest && !this.flying; }
    floorAt(x) { const h = this.host; return !h.dock || (x >= h.dock.x0 && x <= h.dock.x1) ? h.floor : h.h; }
    skyPoint() { const h = this.host; return { x: B.rnd(80, h.w - 80), y: B.rnd(h.top + 40, h.floor - 110) }; }

    // ---------------- behaviour ----------------
    step(dt) {
      const h = this.host, m = h.mouse;
      this.t += dt; this.mw.step(m, dt);
      this.scareCool -= dt; this.petCool -= dt;
      const near = m.inside ? B.dist(m, this.pos) : 1e9;
      if (!this.drag && this.scareCool <= 0 && near < 50 && this.mw.speed > 900 && !this.flying) this.scare(m);
      // petting
      const onMe = m.inside && B.inRect(m, B.grow(this.birdRect(), 4)) && !this.flying;
      if (onMe && this.mw.speed < 45 && !this.drag) {
        this.petT += dt;
        if (this.petT > 0.55 && this.petCool <= 0) {
          this.petCool = 2; this.play('bird.trill', 0.35); this.flick = 1;
          if (this.mode === 'sleeping') { this.mode = 'perched'; this.clock.perch = B.rnd(10, 20); }
          this.fl.add({ kind: 'heart', x: this.pos.x + this.facing * 8, y: this.pos.y - 18, vy: -24, sway: 12, size: 10, color: '#e8384f' });
        }
      } else this.petT = Math.max(0, this.petT - dt * 2);
      this.fluff = B.approach(this.fluff, this.mode === 'sleeping' ? 1 : this.petT > 0.4 ? 0.7 : 0, 5, dt);
      // the head looks at the mouse when it is near
      const lookAt = m.inside && near < 260 && !this.flying ? m : null;
      const tilt = lookAt ? B.clamp(-(lookAt.y - this.pos.y) / 160, -0.35, 0.45) * 0.6 : this.singing > 0 ? 0.28 : 0;
      this.head.tilt = B.approach(this.head.tilt, tilt + Math.sin(this.t * 0.9) * 0.04, 8, dt);
      if (lookAt && this.mode === 'perched' && Math.abs(lookAt.x - this.pos.x) > 30) { const f = lookAt.x > this.pos.x ? 1 : -1; if (f !== this.facing && this.hopT <= 0) { this.facing = f; this.hopT = 0.2; } }
      this.blinkIn -= dt; if (this.blinkIn <= 0) { this.blink = 1; this.blinkIn = B.rnd(2.5, 6); }
      this.blink = Math.max(0, this.blink - dt * 7);

      switch (this.mode) {
        case 'perched': {
          if (this.inNest) this.pos = this.perch();
          const c = this.clock;
          c.perch -= dt; c.sing -= dt; c.flick -= dt; c.look -= dt; c.tail -= dt;
          if (c.flick <= 0) { this.flick = 1; c.flick = B.rnd(1.2, 4.5); }
          if (c.tail <= 0) { this.tailKick = 1; c.tail = B.rnd(0.8, 3); }
          if (c.look <= 0 && this.singing <= 0 && !lookAt) { this.facing = -this.facing; this.hopT = 0.2; c.look = B.rnd(2.5, 7); }
          if (c.sing <= 0 && this.singing <= 0 && !this.muted && B.can(this, 'sing')) { this.singing = 2.6; this.noteIn = 0.15; this.play(B.chance(0.5) ? 'bird.song' : 'bird.song2', 0.35); c.sing = B.rnd(7, 15); }
          if (c.perch <= 0 && this.singing <= 0 && this.petT <= 0) {
            if (this.onNest && (B.chance(0.5) || !B.can(this, 'fly')) && B.can(this, 'sleep')) { this.mode = 'sleeping'; c.sleep = B.rnd(25, 70); }
            else if (!B.can(this, 'fly')) c.perch = B.rnd(10, 20);
            else { this.mode = 'flying'; this.onNest = false; this.hops = B.irnd(1, 2); this.target = this.skyPoint(); this.vel = { x: this.facing * 60, y: -150 }; this.play('bird.flap', 0.3); }
          }
          break;
        }
        case 'sleeping': {
          const c = this.clock;
          if (this.inNest) this.pos = this.perch();
          c.sleep -= dt; c.z -= dt;
          if (c.z <= 0) { c.z = 1.2; this.fl.add({ text: 'z', x: this.pos.x - this.facing * 6, y: this.pos.y - 14, vx: -this.facing * 10, vy: -18, size: B.rnd(9, 13), color: '#8a9099', life: 2.2, sway: 10 }); }
          if (c.sleep <= 0) { this.mode = 'perched'; this.clock.perch = B.rnd(20, 50); this.clock.sing = 1; }
          break;
        }
        default: this.stepFlight(dt);
      }
      this.flick = Math.max(0, this.flick - dt * 3.5); this.tailKick = Math.max(0, this.tailKick - dt * 4); this.hopT = Math.max(0, this.hopT - dt);
      if (this.singing > 0) {
        this.singing -= dt; this.noteIn -= dt;
        if (this.noteIn <= 0) {
          this.noteIn = 0.3;
          const bill = this.billTip();
          this.fl.add({ kind: 'note', glyph: B.irnd(0, 2), x: bill.x + this.facing * 4, y: bill.y - 4, vx: this.facing * 22, vy: -30, sway: 26, vr: this.facing * 0.4, size: B.rnd(11, 15), color: B.pick([C.crimson, '#2b2b2f', C.greyD]), life: 2.3 });
        }
      }
      this.stepEggs(dt);
      this.fl.step(dt);
    }

    stepFlight(dt) {
      const fleeing = this.mode === 'fleeing';
      if (this.landingNest) this.target = this.perch();
      const d = B.sub(this.target, this.pos), dist = B.len(d);
      const speed = Math.min(fleeing ? 700 : 240, dist * 2.5 + 40);
      const want = dist > 0.1 ? B.mul(d, speed / dist) : { x: 0, y: 0 };
      const k = 1 - Math.exp(-dt * (fleeing ? 6 : 3));
      this.vel.x += (want.x - this.vel.x) * k; this.vel.y += (want.y - this.vel.y) * k;
      this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
      // flap and glide like a butterfly: a few beats, a short glide with the wings spread
      const before = this.flap;
      if (fleeing) { this.flap += dt * 32; this.glide = 0; }
      else if (this.landing && dist < 40) this.glide = 0.05;
      else if (this.glide > 0) this.glide -= dt;
      else { this.flap += dt * 16; if (this.flap >= this.nextGlide) { this.glide = B.rnd(0.25, 0.45); this.nextGlide = this.flap + TAU * B.irnd(2, 4); } }
      if (Math.floor(before / TAU) !== Math.floor(this.flap / TAU) && B.chance(0.5)) this.play('bird.flap', fleeing ? 0.3 : 0.12, B.rnd(0.9, 1.2));
      if (Math.abs(this.vel.x) > 8) this.facing = this.vel.x > 0 ? 1 : -1;
      if (dist < 4) this.arrive();
    }
    arrive() {
      if (this.mode === 'fleeing') { this.mode = 'flying'; this.hops = B.irnd(1, 2); this.target = this.skyPoint(); return; }
      if (this.landing) {
        this.landing = false; this.mode = 'perched'; this.pos = { ...this.target }; this.vel = { x: 0, y: 0 };
        this.onNest = this.landingNest; this.landingNest = false;
        this.clock.perch = this.onNest ? B.rnd(30, 90) : B.rnd(5, 12); this.clock.sing = B.rnd(1, 4); this.hopT = 0.2; return;
      }
      if (--this.hops > 0) { this.target = this.skyPoint(); return; }
      this.landing = true; this.landingNest = B.chance(0.85);
      const h = this.host;
      this.target = this.landingNest ? this.perch() : { x: h.dock ? B.rnd(h.dock.x0 + 30, h.dock.x1 - 30) : B.rnd(h.w * 0.25, h.w * 0.75), y: h.floor - 13 * this.S };
    }
    scare(m) {
      if (this.scareCool > 0) return;
      this.scareCool = 1.2; this.singing = 0; this.play('bird.alarm', 0.45);
      if (B.can(this, 'egg')) this.eggs.push({ x: this.pos.x, y: this.pos.y + 6, vx: this.vel.x * 0.3, vy: 0, rot: 0, floor: this.floorAt(this.pos.x) });
      const h = this.host, away = B.sub(this.pos, m), n = Math.max(B.len(away), 1);
      const t = { x: B.clamp(this.pos.x + away.x * 320 / n, 80, h.w - 80), y: B.clamp(this.pos.y + away.y * 320 / n + 180, h.top + 40, h.floor - 120) };
      this.mode = 'fleeing'; this.landing = false; this.landingNest = false; this.onNest = false; this.target = t;
      this.vel = { x: this.vel.x + away.x * 250 / n, y: this.vel.y - 200 };
      this.play('bird.flap', 0.35);
    }

    // ---------------- eggs ----------------
    stepEggs(dt) {
      for (const e of this.eggs) { e.vy += 1400 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 3; }
      for (const e of this.eggs.filter((e) => e.y + 4 >= e.floor)) this.crack(e.x, e.floor);
      this.eggs = this.eggs.filter((e) => e.y + 4 < e.floor);
      for (const s of this.shells) {
        s.age += s.fast ? dt * 10 : dt;
        if (s.rest) continue;
        s.vy += 1400 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        if (s.y >= s.floor - 2) { s.y = s.floor - 2; if (s.vy > 150) { s.vy = -s.vy * 0.3; s.vx *= 0.5; s.vr *= 0.5; } else s.rest = true; }
      }
      for (const s of this.splats) {
        s.age += s.fast ? dt * 10 : dt;
        B.spring(s.wob, 1, 260, 7, dt);
        for (const d of s.drips) { if (d.len < d.max) d.len += dt * d.v; }
      }
      const LIFE = 25;
      this.shells = this.shells.filter((s) => s.age < LIFE); this.splats = this.splats.filter((s) => s.age < LIFE);
      for (const d of this.drips) { d.age += dt; d.vy += 1400 * 0.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      this.drips = this.drips.filter((d) => d.age < 0.8 && d.y < d.floor);
    }
    crack(x, floor) {
      this.play('bird.crack', 0.5); setTimeout(() => this.play('bird.splat', 0.35), 40);
      const base = { x, y: floor === this.host.floor ? floor + 3 : floor - 4 };
      const r = B.seeded((Math.random() * 1e9) | 0);
      this.splats.push({ x: base.x, y: base.y, age: 0, fast: false, wob: { x: 0.2, v: 9 },
        blobs: [{ x: 0, y: 0, r: 20 }, ...Array.from({ length: 10 }, () => { const a = r.r(0, TAU), d = r.r(10, 27); return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: r.r(5, 11) }; })],
        drips: floor === this.host.floor ? Array.from({ length: B.irnd(1, 3) }, () => ({ x: r.r(-18, 18), len: 0, max: r.r(5, 14), v: r.r(6, 14) })) : [] });
      for (const s of [-1, 1]) this.shells.push({ x: base.x, y: base.y - 6, vx: s * B.rnd(50, 130), vy: -B.rnd(160, 260), rot: 0, vr: B.rnd(-10, 10), top: s > 0, floor: base.y + (floor === this.host.floor ? -3 : 4), age: 0, rest: false, fast: false });
      for (let i = 0; i < 12; i++) this.drips.push({ x: base.x, y: base.y - 4, vx: B.rnd(-220, 220), vy: -B.rnd(80, 300), r: B.rnd(0.9, 1.8), yolk: B.chance(0.35), floor: base.y + 2, age: 0 });
    }

    // ---------------- input ----------------
    down(p, e, count) {
      if (B.inRect(p, this.birdRect()) && !(this.inNest && p.y > this.nest.y)) { this.scare(p); return; }
      if (B.inRect(p, this.nestRect())) {
        if (count >= 2) {
          this.muted = !this.muted; if (this.muted) this.singing = 0;
          this.fl.add({ text: this.muted ? 'shh' : '♪', x: this.nest.x, y: this.nest.y - 30, color: '#555', size: 13 });
        } else this.drag = { dx: this.nest.x - p.x, dy: this.nest.y - p.y };
        return;
      }
      const s = this.splats.find((s) => B.inRect(p, this.splatRect(s)));
      if (s) {
        this.play('bird.wipe', 0.4);
        for (const o of this.splats) if (B.dist(o, s) < 60) { o.age = Math.max(o.age, 21); o.fast = true; }
        for (const o of this.shells) if (B.dist(o, s) < 70) { o.age = Math.max(o.age, 21); o.fast = true; }
      }
    }
    move(p) {
      if (!this.drag) return;
      const h = this.host;
      this.nest = { x: B.clamp(p.x + this.drag.dx, 30, h.w - 30), y: B.clamp(p.y + this.drag.dy, 14, h.floor - 10) };
      if (this.inNest) this.pos = this.perch();
    }
    up() { if (this.drag) { this.drag = null; this.saveNest(); } }
    rightClick(p) { if (B.inRect(p, this.birdRect())) this.host.quit && this.host.quit(); }
    billTip() { return this.toWorld({ x: 37, y: -2.6 }, true); }
    toWorld(q, isHead) {
      let p = q;
      if (isHead) { p = B.rot({ x: q.x - 10, y: q.y - 5 }, this.head.tilt); p = { x: p.x + 10, y: p.y + 5 }; }
      return { x: this.pos.x + this.facing * p.x * this.S, y: this.pos.y - p.y * this.S };
    }

    // ---------------- drawing ----------------
    draw(ctx) {
      for (const s of this.splats) this.drawSplat(ctx, s);
      for (const s of this.shells) this.drawShell(ctx, s);
      for (const d of this.drips) { ctx.fillStyle = d.yolk ? C.yolk : 'rgba(255,255,248,0.95)'; B.ellipse(ctx, d.x, d.y, d.r, d.r * 0.85); ctx.fill(); }
      const a = this.art, nx = this.nest.x - a.ox, ny = this.nest.y - a.oy;
      ctx.drawImage(a.back.c, nx, ny, a.w, a.h);
      if (!this.inNest) ctx.drawImage(a.front.c, nx, ny, a.w, a.h);
      this.drawBird(ctx);
      if (this.inNest) ctx.drawImage(a.front.c, nx, ny, a.w, a.h);
      for (const e of this.eggs) this.drawEgg(ctx, e.x, e.y, e.rot);
      this.fl.draw(ctx);
    }

    drawBird(ctx) {
      const S = this.S, fl = this.flying, asleep = this.mode === 'sleeping';
      const hop = this.hopT > 0 ? Math.sin(Math.PI * (1 - this.hopT / 0.2)) * 3 : 0;
      const bob = fl ? Math.sin(this.flap) * 2.2 : hop - (asleep ? 1.5 : 0);
      const breath = 1 + (asleep ? 0.045 * Math.sin(this.t * 1.8) : 0.022 * Math.sin(this.t * 3.6));
      const puff = 1 + this.fluff * 0.08;
      if (!fl && !this.inNest) B.contactShadow(ctx, this.pos.x, this.pos.y + 13 * S, 14 * S, 2.5 * S, 0.25);
      ctx.save();
      ctx.translate(this.pos.x, this.pos.y - bob);
      ctx.scale(this.facing * S * puff, -S * breath * puff);
      if (fl) ctx.rotate(B.clamp(Math.atan2(-this.vel.y, Math.abs(this.vel.x) + 1) * 0.5, -0.5, 0.5) + (this.landing && B.dist(this.target, this.pos) < 40 ? 0.3 : 0));
      // wing pose: in flight it beats (and folds a little on the way up); perched, it flicks
      let wing = null, fold = 0;
      if (fl) { wing = this.glide > 0 ? 0.6 : Math.sin(this.flap); fold = this.glide > 0 ? 0 : Math.max(0, Math.cos(this.flap)) * 0.35 * (Math.sin(this.flap) > 0 ? 1 : 0); }
      else if (this.flick > 0.02) wing = 0.7 * Math.sin(this.flick * Math.PI);
      if (wing !== null) { ctx.save(); ctx.translate(-2.5, 1.8); ctx.globalAlpha = 0.85; this.openWing(ctx, wing * 0.92, fold, true); ctx.restore(); }
      if (!fl) this.legs(ctx);
      this.tail(ctx, fl ? -0.05 : 0.02 - 0.4 * Math.sin(this.tailKick * Math.PI), fl ? 1 + 0.3 * (this.landing ? 1 : 0) : 0.4 + this.tailKick * 0.3);
      // body
      ctx.save(); ctx.clip(BODY);
      ctx.fillStyle = B.lin(ctx, 0, 10, 0, -9, [[0, C.greyL], [0.5, C.grey], [1, C.greyD]]); ctx.fillRect(-17, -10, 34, 22);
      B.fillEllipse(ctx, -3, 6.5, 13, 4.5, 'rgba(95,100,108,0.5)');
      B.fillEllipse(ctx, 9, -3, 7.5, 6.5, C.black);   // black breast
      ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 0.5;
      for (let k = 0; k < 4; k++) { const y = 6 - k * 3; ctx.beginPath(); ctx.moveTo(-10, y); ctx.quadraticCurveTo(-4, y + 2, 2, y + 1); ctx.stroke(); }
      if (this.fluff > 0.05) {   // fluffed feathers on the edge
        ctx.strokeStyle = `rgba(210,214,220,${0.6 * this.fluff})`; ctx.lineWidth = 0.7;
        for (let i = 0; i < 10; i++) { const x = -13 + i * 2.6; ctx.beginPath(); ctx.moveTo(x, -7.5 + Math.abs(x) * 0.05); ctx.lineTo(x + 0.8, -9.2); ctx.stroke(); }
      }
      ctx.restore();
      ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(40,42,46,0.45)'; ctx.stroke(BODY);
      this.drawHead(ctx, asleep);
      if (wing !== null) this.openWing(ctx, wing, fold, false); else this.foldedWing(ctx);
      ctx.restore();
    }

    drawHead(ctx, asleep) {
      ctx.save();
      ctx.translate(10, 5); ctx.rotate(asleep ? -0.5 : this.head.tilt); ctx.translate(-10, -5);
      if (asleep) ctx.translate(-5, -2.5);
      ctx.save(); ctx.clip(HEAD);
      ctx.fillStyle = B.lin(ctx, 0, 11.5, 0, -2.6, [[0, C.greyL], [1, C.grey]]); ctx.fillRect(2, -4, 21, 17);
      B.fillEllipse(ctx, 15, -1.8, 8, 4.6, C.black);    // black throat
      ctx.restore();
      ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(40,42,46,0.4)'; ctx.stroke(HEAD);
      if (asleep) {
        ctx.strokeStyle = C.black; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(14.6, 7.4); ctx.quadraticCurveTo(16.5, 6, 18.4, 7.4); ctx.stroke();
      } else {
        const gap = this.singing > 0 ? (Math.sin(this.t * 22) + 1) * 0.09 : 0;
        ctx.fillStyle = C.black;
        ctx.save(); ctx.translate(20.8, 4.8); ctx.rotate(-gap);   // lower mandible
        ctx.beginPath(); ctx.moveTo(-0.5, 0.4); ctx.quadraticCurveTo(7.5, -0.6, 14.4, -7.4); ctx.quadraticCurveTo(7, -2.4, -0.5, -1); ctx.fill();
        ctx.restore();
        ctx.beginPath(); ctx.moveTo(20.4, 7.8); ctx.quadraticCurveTo(30, 7.4, 37, -2.6); ctx.quadraticCurveTo(29, 4.3, 20.4, 4.7); ctx.fill();   // upper, long and curved
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(22, 7.2); ctx.quadraticCurveTo(29, 6.6, 33, 1.5); ctx.lineTo(32.6, 1.3); ctx.quadraticCurveTo(28.5, 6, 22, 6.6); ctx.fill();
        // eye
        B.fillCircle(ctx, 16.4, 7.2, 1.55, C.black);
        if (this.blink > 0.3 || this.fluff > 0.6) { ctx.strokeStyle = C.greyD; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(14.8, 7.3); ctx.quadraticCurveTo(16.4, this.fluff > 0.6 ? 6.2 : 7, 18, 7.3); ctx.stroke(); B.fillCircle(ctx, 16.4, 7.2, 1.55, C.grey); ctx.beginPath(); ctx.moveTo(14.8, 7.2); ctx.quadraticCurveTo(16.4, 6, 18, 7.2); ctx.stroke(); }
        else B.fillCircle(ctx, 16.9, 7.8, 0.5, 'rgba(255,255,255,0.95)');
      }
      ctx.restore();
    }

    legs(ctx) {
      ctx.strokeStyle = C.black; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const x of [-1.5, 3]) {
        ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x - 0.8, -12.5); ctx.lineTo(x + 3.4, -13.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 0.8, -12.5); ctx.lineTo(x - 3.2, -13.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 0.8, -12.5); ctx.lineTo(x + 1.5, -13.8); ctx.stroke();
      }
    }

    tail(ctx, ang, spread) {
      ctx.save(); ctx.translate(-13, 1); ctx.rotate(ang);
      for (const a of [0.12, 0.04, -0.04, -0.12]) {
        ctx.save(); ctx.rotate(a * (0.6 + spread)); ctx.scale(-1, 1);
        ctx.save(); ctx.clip(TAILF);
        ctx.fillStyle = B.lin(ctx, 0, 0, 22, 0, [[0, '#2a2a2e'], [1, C.black]]); ctx.fillRect(-1, -4, 24, 8);
        ctx.fillStyle = '#f4f4f4'; ctx.fillRect(15.5, -4, 6, 8);
        ctx.restore();
        ctx.lineWidth = 0.3; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke(TAILF);
        ctx.restore();
      }
      ctx.restore();
    }

    // open wing: 11 flight feathers fanned out, crimson bases, black ends, two rows of white spots
    openWing(ctx, f0, fold, far) {
      const f = f0 < 0 ? Math.min(f0, -0.14) : Math.max(f0, 0.14);
      ctx.save(); ctx.translate(4, 5); ctx.scale(0.8 + 0.2 * Math.abs(f), f);
      const spread = 8.5 * (1 - fold);
      for (let i = 10; i >= 0; i--) {
        const { L, path } = FEATHERS[i];
        ctx.save(); ctx.rotate((72 + i * spread) * Math.PI / 180);
        ctx.save(); ctx.clip(path);
        ctx.fillStyle = far ? '#0d0d0f' : C.black; ctx.fillRect(-1, -4, L + 3, 8);
        ctx.fillStyle = B.lin(ctx, 0, 0, L * 0.56, 0, [[0, far ? '#6d0716' : C.crimsonD], [1, far ? '#a8142a' : C.crimson]]); ctx.fillRect(-1, -4, L * 0.56 + 1, 8);
        ctx.fillStyle = '#fafafa';
        if (i < 5) B.fillCircle(ctx, L * 0.8, 0, 1.9, '#fafafa');
        if (i >= 2 && i < 9) B.fillCircle(ctx, L * 0.63, 0, 1.3, '#fafafa');
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L - 3, 0); ctx.stroke();
        ctx.restore();
        ctx.lineWidth = 0.35; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke(path);
        ctx.restore();
      }
      ctx.save(); B.ellipse(ctx, 1, 5, 9, 8); ctx.clip();
      ctx.fillStyle = B.lin(ctx, 0, 13, 0, -3, [[0, far ? '#b01830' : C.crimsonL], [1, C.crimsonD]]); ctx.fillRect(-9, -4, 20, 18); ctx.restore();
      B.fillEllipse(ctx, 0.5, -1, 5.5, 3, C.greyD);
      ctx.restore();
    }
    foldedWing(ctx) {
      ctx.save(); ctx.clip(FOLDED);
      ctx.fillStyle = C.black; ctx.fillRect(-26, -8, 40, 20);
      ctx.save(); B.ellipse(ctx, 2, 2.5, 9.5, 4.8); ctx.clip();
      ctx.fillStyle = B.lin(ctx, 0, 7.5, 0, -2, [[0, C.crimsonL], [1, C.crimsonD]]); ctx.fillRect(-8, -3, 21, 11); ctx.restore();
      B.fillEllipse(ctx, 8.5, 4.3, 4, 2.5, C.greyD);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.4;
      for (let k = 0; k < 3; k++) { const y = 2.4 - k * 1.3; ctx.beginPath(); ctx.moveTo(-7, y + 1); ctx.lineTo(-23, y - 0.6); ctx.stroke(); }
      for (const [x, y, r] of [[-16.5, 0.4, 1.4], [-13, 1.3, 1.4], [-9.6, 2.1, 1.3], [-11.5, -0.6, 0.9], [-8, 0.1, 0.9]]) B.fillCircle(ctx, x, y, r, '#fafafa');
      ctx.restore();
      ctx.lineWidth = 0.4; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke(FOLDED);
    }

    drawEgg(ctx, x, y, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(0.75, 0.75);
      ctx.fillStyle = B.lin(ctx, -3, -5, 3, 7, [[0, '#ffffff'], [1, '#ddd8cc']]); B.ellipse(ctx, 0, 0, 5.5, 7); ctx.fill();
      for (const [qx, qy] of [[1, -3], [-2, 1], [2, 3], [-1, -4.5]]) B.fillCircle(ctx, qx, qy, 0.8, '#8c4d33');
      ctx.restore();
    }
    drawShell(ctx, s) {
      const a = s.age > 21 ? Math.max(0, (25 - s.age) / 4) : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(0.75, s.top ? 0.75 : -0.75);
      ctx.beginPath(); ctx.moveTo(-5.5, 0);
      for (const [qx, qy] of [[-3.5, -2], [-1.5, 1], [0.5, -2], [2.5, 1], [4.5, -1.5], [5.5, 0]]) ctx.lineTo(qx, qy);
      ctx.quadraticCurveTo(5.5, 7, 0, 7); ctx.quadraticCurveTo(-5.5, 7, -5.5, 0); ctx.closePath();
      ctx.fillStyle = C.cream; ctx.fill(); ctx.strokeStyle = '#b3ada3'; ctx.lineWidth = 0.5; ctx.stroke();
      ctx.restore();
    }
    drawSplat(ctx, s) {
      const a = s.age > 21 ? Math.max(0, (25 - s.age) / 4) : 1, g = Math.min(1, s.age / 0.1) * (s.fast ? a : 1), w = s.wob.x;
      ctx.save(); ctx.translate(s.x, s.y); ctx.globalAlpha = a; ctx.scale(0.72, 0.72);
      ctx.save(); ctx.scale(g * w, 0.42 * g * (2 - w));
      ctx.beginPath(); for (const b of s.blobs) { ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, TAU); }
      ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      ctx.fillStyle = 'rgba(255,255,248,0.94)'; ctx.fill();
      ctx.restore();
      for (const d of s.drips) {   // egg white running down the front of the Dock
        ctx.fillStyle = 'rgba(255,255,248,0.9)'; ctx.fillRect(d.x - 1.6, 2, 3.2, d.len); B.fillCircle(ctx, d.x, 2 + d.len, 2.2, 'rgba(255,255,248,0.92)');
      }
      ctx.scale(g, g);
      ctx.fillStyle = B.rad(ctx, -2, -3, 0.5, 9, [[0, C.yolkL], [0.5, C.yolk], [1, '#e08a00']]); B.ellipse(ctx, 0, -1.5, 8.5 * (2 - w), 5.2 * w); ctx.fill();
      B.fillEllipse(ctx, -2.5, -3.6, 2.6, 1.2, 'rgba(255,255,255,0.75)');
      ctx.restore();
    }
  }
  B.Bird = Bird;
})();
