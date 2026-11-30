// LA GRENOUILLE: a fat red-eyed tree frog.
// It lives on the open windows only: it sits on their top edges, rides them when they move, hops along them
// and from window to window, and swings on its tongue hooked under the top of the screen. With no window open
// it waits on the floor (the Dock, the taskbar). Every take-off and landing opens a little lake with a splash;
// the water hangs under the edge of the window, then runs down the glass in drops that stick, let go, drink
// the beads in their way and leave a wet trail. It breathes, blinks, follows the mouse with its eyes, croaks,
// catches flies, and now and then throws up a traffic cone.
// Pet it (hold the mouse still on it): it closes its eyes and purrs. Click: it croaks. Rush at it: it jumps
// away. Click a cone: it goes. Double click: quiet / sound again. Right click (apps): it leaves.
(function () {
  'use strict';
  const B = window.B, TAU = B.TAU, A = B.audio, S = B.snd;

  // ---------- sounds ----------
  // A frog call is a train of short clicks from the larynx, coloured by the mouth and the vocal sac:
  // each click rings at a few resonances (formants) and dies fast. That is what makes it sound wooden and alive.
  const pulses = (t, start, dur, rate, formants, decay, glide = 0) => {
    const u = t - start; if (u < 0 || u > dur) return 0;
    const env = Math.pow(Math.max(0, Math.sin(Math.PI * u / dur)), 0.6);
    const r = rate * (1 - glide * u / dur), k = Math.floor(u * r), tp = u - k / r;
    let v = 0; for (const [f, a] of formants) v += a * Math.sin(TAU * f * tp);
    return v * Math.exp(-tp * decay) * env;
  };
  const bubble = (t, start, f0, f1, d) => {   // a bubble closing: a quick upward whistle
    const u = t - start; if (u < 0 || u > d * 4) return 0;
    const f = f0 + (f1 - f0) * Math.min(1, u / d);
    return Math.sin(TAU * f * u) * Math.exp(-u / d * 1.6) * Math.min(1, u * 800);
  };
  const hp = (st, x, k = 0.97) => { const y = k * ((st.y || 0) + x - (st.x || 0)); st.x = x; st.y = y; return y; };
  A.def('frog.croak', 0.5, (t) =>   // "rib-bit": a short syllable, then a longer one that drops a little
    pulses(t, 0, 0.11, 72, [[430, 1], [1050, 0.55], [2100, 0.18]], 70) * 0.55 +
    pulses(t, 0.17, 0.2, 64, [[400, 1], [980, 0.6], [1900, 0.15]], 60, 0.18) * 0.6);
  A.def('frog.croak2', 0.36, (t) => pulses(t, 0, 0.09, 80, [[470, 1], [1150, 0.5]], 80) * 0.5 + pulses(t, 0.14, 0.11, 76, [[450, 1], [1100, 0.5]], 80) * 0.45);
  A.def('frog.purr', 0.9, (t) => pulses(t, 0, 0.9, 34, [[260, 1], [620, 0.35]], 45) * 0.38);
  A.def('frog.plop', 0.45, (t, st) => {   // into the water: a bubble or two and a soft splash
    const splash = hp(st, B.snd.noise(st, 0.35)) * Math.exp(-t * 14) * 0.5;
    return bubble(t, 0.004, 380, 1300, 0.018) * 0.75 + bubble(t, 0.05, 620, 1700, 0.012) * 0.35 + splash;
  });
  A.def('frog.drip', 0.1, (t) => bubble(t, 0, 900, 2600, 0.008) * 0.5);
  A.def('frog.thwip', 0.1, (t) => Math.sin(TAU * (1500 * t - 5500 * t * t)) * Math.sin(Math.PI * t / 0.1) * 0.35);
  A.def('frog.gulp', 0.2, (t) => pulses(t, 0, 0.12, 30, [[180, 1], [420, 0.3]], 30) * 0.7 + bubble(t, 0.1, 160, 420, 0.03) * 0.4);
  A.def('frog.bleh', 0.75, (t) => {   // retching, then the cone pops out
    const heave = pulses(t, 0, 0.5, 38, [[300, 1], [720, 0.6], [1500, 0.25]], 35, -0.2) * (0.6 + 0.4 * Math.sin(TAU * 7 * t)) * 0.6;
    return heave + bubble(t, 0.52, 260, 900, 0.03) * 0.8;
  });
  A.def('frog.clonk', 0.25, (t) => (Math.sin(TAU * 520 * t) * 0.6 + Math.sin(TAU * 1340 * t) * 0.3) * Math.exp(-t * 26) * 0.7);
  A.def('frog.buzz', 0.5, (t) => {   // a fly going by: a soft hum that wavers
    const f = 205 + 12 * Math.sin(TAU * 6 * t), w = TAU * f * t;
    return (Math.sin(w) + 0.4 * Math.sin(2 * w) + 0.2 * Math.sin(3 * w)) * Math.sin(Math.PI * t / 0.5) * 0.07;
  });

  // ---------- colours: leaf green, cream, blue flanks with pale bars, orange feet, red eyes ----------
  const C = {
    green: '#55c43a', greenL: '#8be05c', greenD: '#2e8a22', greenDD: '#1d5c16', back: '#47b331',
    belly: '#f5f1dc', bellyD: '#ddd5b0', blue: '#3a63d8', blueL: '#6f93f2', bar: '#f4e48a',
    orange: '#ff8a1c', orangeL: '#ffb45a', orangeD: '#d9600a',
    red: '#e2231a', redL: '#ff6a3d', redD: '#a3110c', pupil: '#120a08',
    water: '#2d7fa6', waterD: '#123f5c', waterL: '#8fd3ee', foam: '#e9f8ff',
    tongue: '#f0708a', tongueD: '#b8405a',
  };

  const dark = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map((sh) => Math.round(((n >> sh) & 255) * k).toString(16).padStart(2, '0')).join(''); };
  // Prestige edition: the blue poison dart frog, cobalt with a pale belly, gold eyes
  const BASE = Object.assign({}, C);
  const PRESTIGE = { green: '#2a78ea', greenL: '#7cc0ff', greenD: '#1648b0', greenDD: '#0b2a6c', back: '#2468d6',
    belly: '#dfeeff', bellyD: '#a9c6ee', blue: '#0e1c4a', blueL: '#1e3a8a', bar: '#8fe0ff',
    orange: '#1d4fc0', orangeL: '#69a8ff', orangeD: '#0f2f80', red: '#f0b21c', redL: '#ffe07a', redD: '#a86a05' };
  const CC = C;
  const CF = {};   // the far side, in shade
  const palette = (prestige) => { Object.assign(C, BASE, prestige ? PRESTIGE : {}); for (const k in C) CF[k] = dark(C[k], 0.74); };
  palette(false);

  // ---------- a drop of water on glass ----------
  // Clear water shows by what it does to light: dark under its top edge, bright at the bottom where the light
  // gathers, one sharp glint, and a small shadow on the glass. That reads on a white window and on a dark one.
  const dropPath = (r, L) => {   // origin = centre of the round bottom, y down; L = the tail it drags above
    const p = new Path2D();
    if (L < 0.3) { p.arc(0, 0, r, 0, TAU); return p; }
    p.moveTo(0, -r - L); p.bezierCurveTo(r * 0.25, -r - L * 0.45, r, -r * 0.9, r, 0); p.arc(0, 0, r, 0, Math.PI);
    p.bezierCurveTo(-r, -r * 0.9, -r * 0.25, -r - L * 0.45, 0, -r - L); p.closePath();
    return p;
  };
  const paintDrop = (ctx, r, L) => {
    const p = dropPath(r, L), top = -r - L;
    ctx.save(); ctx.translate(r * 0.22, r * 0.45); ctx.fillStyle = 'rgba(0,10,20,0.24)'; ctx.fill(p); ctx.restore();
    ctx.fillStyle = 'rgba(190,225,245,0.2)'; ctx.fill(p);
    ctx.save(); ctx.clip(p);
    ctx.fillStyle = B.lin(ctx, 0, top, 0, r, [[0, 'rgba(8,36,58,0.45)'], [0.45, 'rgba(8,36,58,0.08)'], [0.72, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0.66)']]);
    ctx.fillRect(-r - 1, top - 1, 2 * r + 2, r - top + 2);
    ctx.restore();
    ctx.lineWidth = Math.max(0.3, r * 0.13); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke(p);
    B.fillEllipse(ctx, -r * 0.36, -r * 0.38, r * 0.3, r * 0.2, 'rgba(255,255,255,0.95)', -0.6);
  };
  const BEADS = {};   // still beads are drawn once per size and stamped
  const beadSprite = (r) => {
    const k = Math.max(2, Math.round(r * 4));
    return BEADS[k] || (BEADS[k] = (() => { const q = k / 4, n = Math.ceil(q * 2 + 6); return B.sprite(n, n, (x) => { x.translate(n / 2, n / 2); paintDrop(x, q, 0); }); })());
  };
  const dropR = (m) => 1.15 * Math.cbrt(Math.max(0.01, m));

  // ---------- the frog's shapes (frog space: x forward, y UP, origin on the ground between its feet) ----------
  const bodyPath = (() => {
    const p = new Path2D();
    p.moveTo(-14, 4.2);
    p.bezierCurveTo(-16.8, 12.5, -9.5, 16.6, -2, 16.4);        // round fat back
    p.bezierCurveTo(3.4, 16.3, 5.6, 17.6, 9.8, 17.5);          // over the eye bump
    p.bezierCurveTo(15.2, 17.3, 18.8, 13.8, 18.6, 9.6);        // head to snout
    p.bezierCurveTo(18.4, 6.2, 15.6, 3.6, 11.4, 3.2);          // under the chin
    p.bezierCurveTo(4.5, 1.1, -9.2, 0.4, -14, 4.2);            // belly
    p.closePath();
    return p;
  })();
  const SPECK = (() => { const r = B.seeded(77); return Array.from({ length: 22 }, () => ({ x: r.r(-11, 14), y: r.r(9, 16.5), r: r.r(0.25, 0.6) })); })();

  class Frog {
    // what it can do, and from which level (1 base, 2 advanced, 3 prestige)
    static title = 'Grenouille';
    static skills = [
      { id: 'croak', name: 'Coasser', level: 1 }, { id: 'pond', name: 'Lac et éclaboussures', level: 1 },
      { id: 'pet', name: 'Caresses', level: 1 }, { id: 'fly', name: 'Attraper les mouches', level: 1 },
      { id: 'glass', name: 'Eau sur la vitre', level: 2 }, { id: 'swing', name: 'Se balancer sur sa langue', level: 2 },
      { id: 'cone', name: 'Cracher un cône', level: 2 }, { id: 'mirror', name: 'Reflet dans l\u2019eau', level: 3 },
    ];
    constructor(host) {
      this.host = host;
      palette(B.prestige(host));
      this.F = host.web ? 1.55 : 1.45;
      this.muted = false;
      this.fl = new B.Floaters();
      this.mw = new B.MouseWatch();
      this.t = 0;
      this.surfs = B.surfaces(host);
      // it drops in from the top of the screen onto a window (or onto the floor when none is open)
      this.pos = { x: host.w * 0.62, y: 26 * this.F + 4 };
      const first = this.windowSpot(null) || { p: { x: this.pos.x }, s: this.surf('floor') };
      this.pos.x = first.p.x;
      this.vel = { x: 0, y: 0 };
      this.facing = -1;
      this.mode = 'air';                 // sit, crouch, air, swing
      this.on = { id: 'floor', off: 0 };   // the surface it sits on, and where along it
      this.target = first.s;
      this.idle = 2.5;
      // pose, all smoothed
      this.sq = { x: 1, v: 0 };          // squash / stretch spring
      this.crouch = 0; this.ext = 0; this.reach = 0; this.pitch = 0; this.lean = 0;
      this.blink = 0; this.blinkIn = 2; this.happy = 0; this.look = { x: 0, y: 0 };
      this.throat = 0; this.croakT = 0; this.gulpT = 0; this.gagT = 0; this.purrT = 0; this.landT = 0;
      this.crouchT = 0; this.pendingVel = null;
      // tongue
      this.tg = { state: 0, t: 0, goal: { x: 0, y: 0 }, from: { x: 0, y: 0 }, swing: false };
      this.sw = null;                    // the pendulum while swinging
      // the world around it
      this.fly = null; this.flyIn = B.rnd(10, 22);
      this.ponds = []; this.drops = []; this.cones = [];
      this.lips = []; this.heads = []; this.beads = []; this.film = []; this.falls = [];   // the water on the glass
      this.petT = 0; this.petCool = 0;
      // home and commands (the same for every animal)
      this.inHouse = false; this.calm = !!host.calm; this.asleep = false; this.menu = null; this.press = null; this.hop = null; this.recent = [];
      this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic sur moi : je coasse', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !', 'Double-clic ailleurs : une mouche !']; this.tipT = -1.5; this.bubble = null;
    }

    play(n, v, r, p) { if (!this.muted && !this.inHouse) A.play(n, v, r, p === undefined ? (this.pos.x / this.host.w) * 2 - 1 : p); }
    surf(id) { return this.surfs.find((s) => s.id === id) || null; }
    rect() { const F = this.F; return { x: this.pos.x - 22 * F, y: this.pos.y - 24 * F, w: 44 * F, h: 26 * F }; }
    coneRect(k) { return { x: k.x - 13, y: k.y - 28, w: 26, h: 32 }; }
    hits() { if (this.inHouse) return this.menu ? [this.menuRect()] : []; const r = [B.grow(this.rect(), 4)]; if (this.menu) r.push(this.menuRect()); for (const k of this.cones) r.push(this.coneRect(k)); return r; }

    // frog space -> screen
    xf(p) {
      const F = this.F, s = this.sq.x, sx = Math.sqrt(1 / Math.max(0.5, s));
      // body pitch around the hips
      const piv = { x: -6, y: 7 };
      let q = { x: p.x - piv.x, y: p.y - piv.y };
      q = B.rot(q, this.pitch);
      q = { x: q.x + piv.x, y: q.y + piv.y };
      return { x: this.pos.x + this.facing * q.x * F * sx, y: this.pos.y - q.y * F * s };
    }
    get mouth() { return this.xf({ x: 18, y: 8.6 }); }
    get eye() { return this.xf({ x: 10.2, y: 16.8 }); }

    // ---------------- behaviour ----------------
    step(dt) {
      const h = this.host;
      dt = Math.min(dt, 1 / 30);
      this.t += dt;
      this.surfs = B.surfaces(h);
      if (this.menu) { this.menu.t += dt; if (this.menu.t > 7) this.menu = null; }
      if (this.inHouse) { this.fl.step(dt); return; }   // in its house: still and silent
      if (this.tips.length) { this.tipT += dt; if (this.tipT > 0 && (!this.bubble || this.bubble.t > 3.6)) this.bubble = { text: this.tips.shift(), t: 0 }; }
      if (this.bubble) { this.bubble.t += dt; if (this.bubble.t > 3.8 && !this.tips.length) this.bubble = null; }
      this.mw.step(h.mouse, dt);
      const m = h.mouse, near = m.inside ? B.dist(m, this.pos) : 1e9;

      // petting: the mouse rests on it
      const onMe = m.inside && B.inRect(m, B.grow(this.rect(), 6));
      this.petCool -= dt;
      if (onMe && this.mw.speed < 45 && (this.mode === 'sit') && this.gagT <= 0 && B.can(this, 'pet')) {
        this.petT += dt;
        if (this.petT > 0.55 && this.petCool <= 0) { this.petCool = 1.6; this.purrT = 1.2; this.play('frog.purr', 0.55); this.fl.add({ kind: 'heart', x: this.eye.x + this.facing * 4, y: this.eye.y - 10, vy: -22, sway: 14, size: 11, life: 1.6 }); }
      } else this.petT = Math.max(0, this.petT - dt * 2);
      this.happy = B.approach(this.happy, this.petT > 0.4 ? 1 : 0, 8, dt);

      // the eye follows the mouse (or the fly)
      const lookAt = this.fly && !this.fly.caught ? this.fly : m.inside && near < 420 ? m : null;
      const e = this.eye;
      const lx = lookAt ? B.clamp((lookAt.x - e.x) * this.facing / 120, -1, 1) : 0, ly = lookAt ? B.clamp((lookAt.y - e.y) / 120, -1, 1) : 0;
      this.look.x = B.approach(this.look.x, lx, 10, dt); this.look.y = B.approach(this.look.y, ly, 10, dt);

      this.blinkIn -= dt;
      if (this.blinkIn <= 0) { this.blink = 1; this.blinkIn = B.rnd(2, 6); }
      this.blink = Math.max(0, this.blink - dt * 5); this.dozeT = Math.max(0, (this.dozeT || 0) - dt);
      for (const k of ['croakT', 'gulpT', 'purrT', 'landT']) this[k] = Math.max(0, this[k] - dt);
      if (this.gagT > 0) { const b = this.gagT; this.gagT -= dt; if (b > 0.18 && this.gagT <= 0.18) this.throwCone(); }

      switch (this.mode) {
        case 'sit': this.stepSit(dt, m, near); break;
        case 'crouch': this.crouchT -= dt; if (this.crouchT <= 0) this.takeOff(); break;
        case 'air': this.stepAir(dt); break;
        case 'swing': this.stepSwing(dt); break;
        case 'hop': this.stepHop(dt); break;
        case 'held': { const p0 = { ...this.pos }; this.pos = { x: B.approach(this.pos.x, m.x, 30, dt), y: B.approach(this.pos.y, m.y + 18 * this.F, 30, dt) }; this.vel = { x: (this.pos.x - p0.x) / dt, y: 120 }; this.facing = this.vel.x > 20 ? 1 : this.vel.x < -20 ? -1 : this.facing; break; }
      }
      this.stepPose(dt);
      this.stepTongue(dt);
      this.stepFly(dt);
      this.stepWater(dt);
      this.stepCones(dt);
      this.fl.step(dt);
    }

    stepSit(dt, m, near) {
      const s = this.surf(this.on.id);
      if (!s) { this.mode = 'air'; this.vel = { x: 0, y: 0 }; this.target = null; return; }   // its window closed
      if (s.win) { this.pos.x = B.clamp(s.win.x + this.on.off, s.x0, s.x1); this.pos.y = s.y; }
      else { this.pos.y = s.y; this.pos.x = B.clamp(this.pos.x, s.x0, s.x1); }
      if (this.gagT > 0 || this.tg.state || this.asleep) return;
      if (s.win && this.hidden(s, this.pos.x)) this.idle = Math.min(this.idle, 0.4);   // another window came in front of it
      if (near < 90 && this.mw.speed > 900 && !this.calm) { this.leap(); return; }
      const f = this.fly;
      if (f && !f.caught && B.dist(f, this.mouth) < 230 && B.can(this, 'fly')) { this.facing = f.x > this.pos.x ? 1 : -1; this.shoot(f, false); return; }
      if (this.petT > 0.3) return;   // being petted: it stays
      this.idle -= dt;
      if (this.idle <= 0) this.act();
    }

    stepAir(dt) {
      const prev = { x: this.pos.x, y: this.pos.y };
      this.vel.y += 1100 * dt;
      this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
      const h = this.host, topLimit = 26 * this.F + 2;
      if (this.pos.x < 16 || this.pos.x > h.w - 16) { this.pos.x = B.clamp(this.pos.x, 16, h.w - 16); this.vel.x *= -0.4; }
      if (this.pos.y < topLimit) { this.pos.y = topLimit; this.vel.y = Math.max(this.vel.y, 0); }
      if (this.target) this.target = this.surf(this.target.id);
      const cands = this.target ? [this.target] : this.surfs.filter((s) => s.id !== 'top');
      if (this.vel.y > 0) {
        for (const s of cands) {
          if (prev.y <= s.y && this.pos.y >= s.y && this.pos.x >= s.x0 - 8 && this.pos.x <= s.x1 + 8 && !(s.win && s !== this.target && this.hidden(s, this.pos.x))) { this.land(s); return; }
        }
      }
      if (this.target && this.pos.y > this.target.y + 60) this.target = null;   // missed (the window moved)
      if (this.pos.y > h.h + 40) { const fl = this.surf('floor'); this.pos = { x: B.clamp(this.pos.x, fl.x0, fl.x1), y: fl.y - 80 }; this.vel = { x: 0, y: 0 }; }
    }

    stepSwing(dt) {
      const w = this.sw;
      w.om += -(1100 / w.L) * Math.sin(w.th) * dt;
      w.om *= 1 - 0.05 * dt;
      w.th += w.om * dt;
      this.pos = { x: w.a.x + w.L * Math.sin(w.th), y: w.a.y + w.L * Math.cos(w.th) };
      this.facing = w.om > 0 ? 1 : -1;
      if (w.th * w.th0 < 0 && Math.abs(w.th) >= Math.abs(w.th0) * 0.72) {   // high on the far side: let go
        this.vel = { x: Math.cos(w.th) * w.L * w.om, y: -Math.sin(w.th) * w.L * w.om - 160 };
        this.mode = 'air'; this.target = null; this.sw = null;
        this.tg.state = 3; this.tg.t = 1; this.tg.from = { x: w.a.x, y: w.a.y };
        this.play('frog.thwip', 0.4);
      }
    }

    stepPose(dt) {
      // what the body wants to look like
      // ext: back legs 0 folded under it .. 1 stretched out behind. reach: front arms -1 tucked back along the belly,
      // 0 hands on the ground, 1 reaching forward. Both are springs: they snap out, overshoot a little, settle.
      let crouch = 0, ext = 0, reach = 0, pitch = 0, sq = 1, kE = 260, dE = 20, kR = 200, dR = 18;
      if (this.mode === 'crouch') { const k = 1 - this.crouchT / this.crouchDur; crouch = B.easeOut(k * 1.4); pitch = 0.08 * crouch; reach = 0.05; ext = -0.12 * crouch; }
      else if (this.mode === 'air' || this.mode === 'hop') {
        const rising = this.vel.y < -120;
        if (rising) { ext = 1; reach = -0.85; kE = 1100; dE = 34; kR = 500; dR = 30; }   // the push: legs snap straight, arms swept back
        else { ext = 0.3; reach = 1; kE = 120; dE = 13; kR = 160; dR = 14; }            // the fall: legs fold up, arms reach forward to catch the landing
        pitch = B.clamp(Math.atan2(-this.vel.y, Math.abs(this.vel.x) + 1) * 0.5, -0.6, 0.65);
        sq = rising ? 1.1 : 1.02;
      } else if (this.mode === 'held') { ext = 0.55 + 0.4 * Math.sin(this.t * 9); reach = 0.6 + 0.4 * Math.sin(this.t * 9 + 1.6); pitch = 0.25 + 0.1 * Math.sin(this.t * 7); sq = 1.06; kE = 500; dE = 20; }   // it kicks and paddles in the hand
      else if (this.mode === 'swing') { ext = 0.6 + 0.25 * Math.sin(this.t * 5); reach = 1; pitch = this.sw ? -this.sw.th * this.facing * 0.6 : 0; }
      else {   // sitting: lands hands first (arms brace), legs fold back with a little bounce; it raises its head to look up
        if (this.landT > 0) { reach = 0.35; }
        pitch = B.clamp(-this.look.y * 0.07, -0.05, 0.09) + Math.sin(this.t * 1.3) * 0.012;
        if (this.petT > 0.3) pitch = 0.06;
      }
      this.crouch = B.approach(this.crouch, crouch, 22, dt);
      this.extS = this.extS || { x: 0, v: 0 }; this.reachS = this.reachS || { x: 0, v: 0 };
      this.extS.x += (this.extS.v += ((ext - this.extS.x) * kE - this.extS.v * dE) * dt) * dt; this.ext = this.extS.x;
      this.reachS.x += (this.reachS.v += ((reach - this.reachS.x) * kR - this.reachS.v * dR) * dt) * dt; this.reach = this.reachS.x;
      this.tapT = (this.tapT || 0) - dt; if (this.mode === 'sit' && this.tapT < -B.rnd(3, 9)) this.tapT = 0.5;   // now and then the toes of a front foot tap
      this.pitch = B.approach(this.pitch, pitch, 9, dt);
      if (this.mode === 'crouch') this.sq.x = B.approach(this.sq.x, 1 - 0.22 * crouch, 25, dt), (this.sq.v = 0);
      else B.spring(this.sq, sq, 420, 13, dt);
      // the throat: breathing, croaking, swallowing, retching, purring
      let th = 0.12 * Math.sin(this.t * 7.5);
      if (this.croakT > 0) th += 1.5 * Math.abs(Math.sin(TAU * (1 - this.croakT / 0.55)));
      if (this.gulpT > 0) th += 0.7 * Math.sin(Math.PI * this.gulpT / 0.4);
      if (this.gagT > 0.18) th += 0.9 + 0.5 * Math.sin(this.t * 28);
      if (this.purrT > 0) th += 0.35 + 0.15 * Math.sin(this.t * 40);
      this.throat = th;
    }

    hidden(s, x) { const h = this.host; return [-18, 0, 18].some((d) => B.hiddenAt(h, s.id, { x: x + d, y: s.y - 3 })); }
    act() {
      const id = this.on.id, s = this.surf(id), onWin = !!(s && s.win);
      const toWin = (avoid) => { const w = this.windowSpot(avoid); if (w) { this.jump(w.p, w.s); return true; } return false; };
      if (onWin && this.hidden(s, this.pos.x)) { if (this.calm || !toWin(null)) this.shuffle(); return; }
      if (this.calm) { if (B.chance(0.3)) this.croak(); else if (B.chance(0.3)) this.facing *= -1; this.idle = B.rnd(3, 7); return; }
      const acts = [
        ['croak', 1.2, () => { this.croak(); this.idle = B.rnd(3, 7); }],
        ['hop', 2.2, () => this.shuffle()],
        ['window', onWin ? 1.6 : 6, () => { if (!toWin(onWin ? id : null)) this.shuffle(); }],
        ['turn', 1, () => { this.facing *= -1; this.idle = B.rnd(2, 4); }],
        ['still', 1.2, () => { this.idle = B.rnd(3, 7); }],
        ['doze', 0.5, () => { this.dozeT = B.rnd(4, 9); this.idle = this.dozeT + 0.5; }],
        ['swing', onWin && B.can(this, 'swing') ? 0.8 : 0, () => this.trySwing()],
        ['cone', this.cones.length < 5 && B.can(this, 'cone') ? 0.4 : 0, () => { this.gagT = 1.25; this.play('frog.bleh', 0.6); this.idle = B.rnd(3, 6); }],
        ['fly', !this.fly && B.can(this, 'fly') ? 0.6 : 0, () => { this.flyIn = 0; this.idle = B.rnd(2, 4); }],
        ['floor', onWin ? 0.5 : 0, () => { const f = this.surf('floor'); this.jump({ x: B.clamp(this.pos.x + B.rnd(-200, 200), f.x0 + 20, f.x1 - 20), y: f.y }, f); }],
      ];
      const wt = acts.map(([n, w]) => w * (this.recent[0] === n ? 0.08 : this.recent.includes(n) ? 0.35 : 1));
      let t = Math.random() * wt.reduce((u, v) => u + v, 0), i = 0; while (i < acts.length - 1 && (t -= wt[i]) > 0) i++;
      this.recent.unshift(acts[i][0]); this.recent.length = Math.min(this.recent.length, 4);
      acts[i][2]();
    }
    croak() { if (!B.can(this, 'croak')) return; this.croakT = 0.55; this.play(B.chance(0.7) ? 'frog.croak' : 'frog.croak2', 0.8, B.rnd(0.94, 1.04)); }
    shuffle() {   // a small hop along the edge it is on
      const s = this.surf(this.on.id); if (!s) return;
      for (let i = 0; i < 8; i++) {
        const x = B.clamp(this.pos.x + (B.chance(0.5) ? 1 : -1) * B.rnd(50, 170), s.x0 + 10, s.x1 - 10);
        if (Math.abs(x - this.pos.x) > 30 && !(s.win && this.hidden(s, x))) { this.jump({ x, y: s.y }, s); return; }
      }
      this.idle = B.rnd(2, 4);
    }
    leap() { const w = this.windowSpot(this.on.id); if (w && B.chance(0.6)) this.jump(w.p, w.s); else this.shuffle(); }
    windowSpot(avoid) {   // a free spot on the top edge of an open window, not hidden by another window
      const wins = this.surfs.filter((s) => s.win && s.id !== avoid && s.x1 - s.x0 > 50 && s.y > this.host.top + 50);
      for (let i = 0; i < 16 && wins.length; i++) {
        const s = B.pick(wins), p = { x: B.clamp(this.pos.x + B.rnd(-520, 520), s.x0 + 10, s.x1 - 10), y: s.y };
        if (!this.hidden(s, p.x)) return { p, s };
      }
      return null;
    }

    // a jump that lands on p, the arc kept under the top of the screen
    jump(p, s) {
      const d = { x: p.x - this.pos.x, y: p.y - this.pos.y };
      const maxH = this.pos.y - (26 * this.F + 4);
      const need = Math.max(0, this.pos.y - p.y) + 10;
      const hgt = B.clamp(Math.max(need, 34 + Math.abs(d.x) * 0.28), 5, Math.max(5, maxH));
      const g = 1100, vy = -Math.sqrt(2 * g * hgt);
      const t = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * d.y))) / g;
      this.pendingVel = { x: d.x / Math.max(t, 0.08), y: vy };
      this.target = s; this.facing = d.x >= 0 ? 1 : -1;
      this.mode = 'crouch'; this.crouchDur = this.crouchT = B.rnd(0.26, 0.36);
    }
    takeOff() {
      this.splash(this.pos, 0.7, this.on.id);
      this.vel = this.pendingVel; this.mode = 'air'; this.pos.y -= 1;
      this.sq.x = 1.16; this.sq.v = 2;
    }
    land(s) {
      this.pos.x = B.clamp(this.pos.x, s.x0, s.x1); this.pos.y = s.y; this.mode = 'sit'; this.target = null;
      this.on = { id: s.id, off: s.win ? this.pos.x - s.win.x : 0 };
      const impact = B.clamp(this.vel.y / 900, 0.3, 1.2);
      this.vel = { x: 0, y: 0 };
      this.sq.x = 1 - 0.28 * impact; this.sq.v = -1.5;
      this.landT = 0.25;
      this.splash(this.pos, 1, s.id);
      this.idle = s.win ? B.rnd(6, 14) : B.rnd(0.7, 1.5);   // on the floor it does not stay: off to a window as soon as one is open
    }

    // ---------------- tongue ----------------
    shoot(goal, swing) { this.tg = { state: 1, t: 0, goal: { x: goal.x, y: goal.y }, from: { x: 0, y: 0 }, swing }; this.play('frog.thwip', 0.45); }
    trySwing() {
      const h = this.host, ax = B.clamp(this.pos.x + B.rnd(100, 220) * (B.chance(0.5) ? 1 : -1), 40, h.w - 40);
      const a = { x: ax, y: h.top + 1 }, len = B.dist(a, this.mouth);
      if (len < 80 || len > 460 || a.y + len > h.floor - 40) { this.shuffle(); return; }
      this.facing = ax > this.pos.x ? 1 : -1;
      this.shoot(a, true);
    }
    stepTongue(dt) {
      const tg = this.tg;
      if (tg.state === 1) {
        if (!tg.swing && this.fly && !this.fly.caught) tg.goal = { x: this.fly.x, y: this.fly.y };
        tg.t += dt / 0.13;
        if (tg.t >= 1) {
          tg.t = 1;
          if (tg.swing) {   // hooked: now it swings
            tg.state = 2;
            const a = tg.goal, rel = B.sub(this.pos, a);
            this.sw = { a, L: B.len(rel), th: Math.atan2(rel.x, rel.y), om: 0 };
            this.sw.th0 = this.sw.th; this.mode = 'swing';
          } else { tg.state = 3; tg.from = { x: tg.goal.x, y: tg.goal.y }; if (this.fly && B.dist(this.fly, tg.goal) < 14) this.fly.caught = true; }
        }
      } else if (tg.state === 3) {
        tg.t -= dt / 0.17;
        if (this.fly && this.fly.caught) { const p = B.vlerp(this.mouth, tg.from, Math.max(0, tg.t)); this.fly.x = p.x; this.fly.y = p.y; }
        if (tg.t <= 0) {
          tg.state = 0; tg.t = 0;
          if (this.fly && this.fly.caught) { this.fly = null; this.gulpT = 0.4; this.play('frog.gulp', 0.55); this.idle = Math.max(this.idle, 2); }
        }
      }
    }
    tongueTip() {
      const tg = this.tg;
      if (tg.state === 2 && this.sw) return this.sw.a;
      if (tg.state === 1) return B.vlerp(this.mouth, tg.goal, B.easeOut(tg.t));
      if (tg.state === 3) return B.vlerp(this.mouth, tg.from, tg.t);
      return null;
    }

    // ---------------- fly ----------------
    stepFly(dt) {
      this.flyIn -= dt;
      const h = this.host;
      if (!this.fly && this.flyIn <= 0) {
        this.flyIn = B.rnd(16, 38);
        const side = B.chance(0.5) ? -1 : 1;
        this.fly = { x: B.clamp(this.pos.x + side * B.rnd(250, 450), 20, h.w - 20), y: B.clamp(this.pos.y + B.rnd(-60, 160), h.top + 10, h.h - 20), vx: -side * 40, vy: 0, age: 0, caught: false, buzz: 0 };
      }
      const f = this.fly;
      if (!f || f.caught) return;
      f.age += dt; f.buzz -= dt;
      if (f.buzz <= 0) { f.buzz = B.rnd(1.5, 3); this.play('frog.buzz', 0.12, B.rnd(0.9, 1.1), (f.x / h.w) * 2 - 1); }
      const home = { x: this.mouth.x + this.facing * 60, y: this.mouth.y - 30 };
      f.vx += (B.rnd(-600, 600) + (home.x - f.x) * 0.6) * dt; f.vy += (B.rnd(-600, 600) + (home.y - f.y) * 0.6) * dt;
      const sp = Math.hypot(f.vx, f.vy); if (sp > 150) { f.vx *= 150 / sp; f.vy *= 150 / sp; }
      f.x += f.vx * dt; f.y = B.clamp(f.y + f.vy * dt, h.top + 6, h.h - 10);
      if (f.age > 28) this.fly = null;
    }

    // ---------------- water ----------------
    splash(p, k, id) {
      if (!B.can(this, 'pond')) { this.play('frog.clonk', 0.12, 0.6); return; }
      this.play('frog.plop', 0.55 * k + 0.15, B.rnd(0.9, 1.1));
      const s = this.surf(id), w = B.rnd(50, 62) * k * this.F * 0.95;
      const pond = { id, off: s && s.win ? p.x - s.win.x : p.x, y: p.y, w, age: 0, life: k >= 1 ? 3.6 : 2.4, seed: Math.random() * 10, pad: B.rnd(-1, 1), rings: [{ t: 0 }], drops: 0 };
      this.ponds.push(pond);
      // the crown: droplets thrown up in a ring, and a jet in the middle that breaks into drops
      const n = Math.round(22 * k);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + B.rnd(-0.15, 0.15), sp = B.rnd(70, 170) * k;
        this.drops.push({ id, x: p.x, z: 0, h: 1, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vh: B.rnd(170, 330) * k, r: B.rnd(1.1, 2.3), age: 0, base: p.y });
      }
      pond.jet = { h: 0, v: 260 * k, broke: false };
      if (s && s.win) this.spill(s, p.x, w);
      if (B.prestige(this.host)) for (let i = 0; i < 5; i++) this.fl.add({ text: '\u2726', x: p.x + B.rnd(-w, w) * 0.5, y: p.y - B.rnd(4, 26), vy: -B.rnd(14, 34), color: '#ffd85a', size: B.rnd(8, 13), life: B.rnd(0.7, 1.2), sway: 10 });
    }
    pondPos(p) {
      if (p.id === 'top' || p.id === 'floor') return { x: p.off, y: this.surf(p.id) ? this.surf(p.id).y : p.y };
      const s = this.surf(p.id); return s && s.win ? { x: s.win.x + p.off, y: s.y } : null;
    }
    stepWater(dt) {
      for (const p of this.ponds) {
        p.age += dt;
        for (const r of p.rings) r.t += dt;
        if (p.rings.length < 4 && p.age > p.rings.length * 0.32 && p.age < 1.4) p.rings.push({ t: 0 });
        if (p.jet) {
          p.jet.v -= 1100 * dt; p.jet.h += p.jet.v * dt;
          if (!p.jet.broke && p.jet.v < 40) {   // the jet breaks into two or three drops
            p.jet.broke = true; const pp = this.pondPos(p);
            if (pp) for (let i = 0; i < 3; i++) this.drops.push({ id: p.id, x: pp.x + B.rnd(-1.5, 1.5), z: 0, h: p.jet.h + i * 4, vx: B.rnd(-12, 12), vz: 0, vh: p.jet.v + i * 30, r: 2.4 - i * 0.4, age: 0, base: pp.y });
          }
          if (p.jet.h < 0 && p.jet.broke) p.jet = null;
        }
      }
      this.ponds = this.ponds.filter((p) => p.age < p.life && this.pondPos(p));
      for (const d of this.drops) {
        d.age += dt; d.vh -= 1100 * dt;
        d.x += d.vx * dt; d.z += d.vz * dt; d.h += d.vh * dt;
      }
      this.drops = this.drops.filter((d) => d.h > -2 && d.age < 2);
      this.stepGlass(dt);
    }

    // ---------------- water on the glass ----------------
    // The lake overflows: water hangs under the edge of the window, swells in two to four places, and each
    // swelling lets go as a drop. A drop has a mass. Heavy, it runs; light, it stops and stays as a bead. The
    // glass grips more in some places than in others, so it stops and goes. It thins as it wets the glass, leaves
    // small beads behind, and gets heavier and faster when it drinks one. At the bottom of the window it falls.
    spill(s, x, w) {
      if (!B.can(this, 'glass')) return;
      const n = B.irnd(2, 4), lobes = [];
      for (let i = 0; i < n; i++) lobes.push({ x: x - s.win.x + B.rnd(-0.42, 0.42) * w, m: B.rnd(9, 30), at: B.rnd(0.3, 1.4), done: false });
      this.lips.push({ id: s.id, x: x - s.win.x, w: w * 0.92, age: 0, life: 2.4, lobes, seed: Math.random() * 99 });
    }
    stepGlass(dt) {
      for (const l of this.lips) {
        l.age += dt;
        for (const b of l.lobes) if (!b.done && l.age >= b.at) { b.done = true; this.heads.push({ id: l.id, x: b.x, y: 2, m: b.m, v: 0, s1: Math.random() * 99, s2: Math.random() * 99, bead: B.rnd(5, 12), acc: 0, age: 0 }); }
      }
      this.lips = this.lips.filter((l) => l.age < l.life && this.surf(l.id));
      for (const d of this.heads) {
        const s = this.surf(d.id); if (!s) { d.m = 0; continue; }
        d.age += dt;
        const r = dropR(d.m);
        const grip = B.smooth(B.unlerp(-0.3, 0.3, B.noise(d.y * 0.035 + d.s1 + this.t * 0.25)));
        const want = d.m > 5 ? B.clamp(13 * (d.m - 3.5), 18, 300) * grip : 0;
        d.v = B.approach(d.v, want, want > d.v ? 3.2 : 9, dt);
        const dy = d.v * dt;
        if (dy > 0.001) {
          const x0 = d.x, y0 = d.y;
          d.y += dy; d.x += B.noise(d.y * 0.05 + d.s2) * 0.55 * dy;
          d.m -= dy * 0.022 * r;
          d.acc += dy;
          if (d.acc > 3) { d.acc = 0; this.film.push({ id: d.id, x: d.x, y: d.y - r, px: d.fx === undefined ? x0 : d.fx, py: d.fy === undefined ? y0 : d.fy, t: this.t }); d.fx = d.x; d.fy = d.y - r; }
          d.bead -= dy;
          if (d.bead <= 0) { d.bead = B.rnd(5, 15); const br = B.rnd(0.5, 1.25); this.beads.push({ id: d.id, x: d.x + B.rnd(-0.6, 0.6), y: d.y - r * 1.3, r: br, age: 0, life: B.rnd(3.5, 6.5) }); d.m -= br * br * br * 0.5; }
        }
        for (const b of this.beads) {   // it drinks the beads in its way
          if (b.id === d.id && b.r > 0 && b.y > d.y && b.y - d.y < r + b.r + 1 && Math.abs(b.x - d.x) < r + b.r) { d.m += b.r * b.r * b.r * 0.8; d.v += 14; b.r = 0; }
        }
        if (d.y > s.win.h - 3) { this.falls.push({ x: s.win.x + d.x, y: s.win.y + s.win.h, vy: 30, r }); this.play('frog.drip', 0.12, B.rnd(0.9, 1.2)); d.m = 0; }
        else if ((d.m <= 5 && d.v < 4) || d.age > 14) { this.beads.push({ id: d.id, x: d.x, y: d.y, r: Math.max(1, r), age: 0, life: B.rnd(4, 7) }); d.m = 0; }
      }
      const H = this.heads;
      for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) {   // two drops that touch become one
        const a = H[i], b = H[j];
        if (a.m > 0 && b.m > 0 && a.id === b.id && Math.hypot(a.x - b.x, a.y - b.y) < dropR(a.m) + dropR(b.m)) { const lo = a.y > b.y ? a : b, hi = lo === a ? b : a; lo.m += hi.m; lo.v = Math.max(lo.v, hi.v) + 20; hi.m = 0; }
      }
      this.heads = H.filter((d) => d.m > 0);
      for (const b of this.beads) b.age += dt;
      this.beads = this.beads.filter((b) => b.r > 0 && b.age < b.life && this.surf(b.id));
      if (this.beads.length > 260) this.beads.splice(0, this.beads.length - 260);
      this.film = this.film.filter((f) => this.t - f.t < 1.5);
      for (const f of this.falls) { f.vy += 1100 * dt; f.y += f.vy * dt; }
      this.falls = this.falls.filter((f) => f.y < this.host.h + 10);
    }

    // ---------------- cones ----------------
    throwCone() {
      const m = this.mouth;
      this.cones.push({ x: m.x, y: m.y, vx: this.facing * B.rnd(130, 240), vy: -B.rnd(260, 380), rot: 0, vr: this.facing * B.rnd(7, 12), age: 0, rest: false, id: null, off: 0, gone: 0, life: 50, s: 0 });
    }
    stepCones(dt) {
      for (const k of this.cones) {
        k.age += dt; k.s = Math.min(1, k.s + dt * 6);
        if (k.gone > 0) k.gone += dt;
        if (k.rest) {
          const s = this.surf(k.id);
          if (!s) { k.rest = false; k.vx = 0; k.vy = 0; continue; }
          if (s.win) k.x = s.win.x + k.off; k.y = s.y;
          k.rot = B.approach(k.rot, 0, 9, dt);
          continue;
        }
        const py = k.y;
        k.vy += 1100 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.vr * dt;
        if (k.vy > 0) {
          for (const s of this.surfs) {
            if (py <= s.y && k.y >= s.y && k.x >= s.x0 - 10 && k.x <= s.x1 + 10) {
              k.y = s.y;
              if (k.vy > 260) { k.vy = -k.vy * 0.35; k.vx *= 0.5; k.vr *= -0.5; this.play('frog.clonk', 0.4, B.rnd(0.9, 1.15)); }
              else { k.rest = true; k.id = s.id; k.off = s.win ? k.x - s.win.x : 0; this.play('frog.clonk', 0.25, 0.8); }
              break;
            }
          }
        }
        if (k.y > this.host.h + 60) k.age = k.life;
      }
      this.cones = this.cones.filter((k) => k.age < k.life && k.gone < 0.35);
    }

    // ---------------- input ----------------
    // ---------------- its house: an icon in the menu bar with its face ----------------
    houseX() { return this.host.house > 0 ? this.host.house : this.host.w - 420; }
    hopTo(to, T, then) { this.hop = { from: { ...this.pos }, to, T, t: 0, then, H: Math.max(60, Math.abs(to.x - this.pos.x) * 0.25) }; this.mode = 'hop'; this.tg.state = 0; this.sw = null; this.play('frog.thwip', 0.3); }
    stepHop(dt) {   // a long leap along an arc (into the house, out of it)
      const hp = this.hop; hp.t += dt; const u = Math.min(1, hp.t / hp.T), p0 = { ...this.pos };
      this.pos = { x: B.lerp(hp.from.x, hp.to.x, u), y: B.lerp(hp.from.y, hp.to.y, u) - Math.sin(Math.PI * u) * hp.H };
      this.vel = { x: (this.pos.x - p0.x) / dt, y: (this.pos.y - p0.y) / dt }; if (Math.abs(this.vel.x) > 5) this.facing = this.vel.x > 0 ? 1 : -1;
      if (hp.then === 'house') this.shrink = B.clamp((u - 0.7) / 0.3, 0, 1);
      if (u >= 1) { this.hop = null; this.shrink = 0;
        if (hp.then === 'house') { this.inHouse = true; this.mode = 'sit'; this.menu = null; this.tg.state = 0; this.fly = null; this.sendIcon(); }
        else { this.mode = 'air'; this.target = null; this.vel = { x: 0, y: 60 }; } }
    }
    goIn() { if (this.inHouse) return; this.asleep = false; this.hopTo({ x: this.houseX(), y: this.host.top * 0.5 + 8 }, 0.75, 'house'); }
    comeOut() { if (!this.inHouse) return; this.inHouse = false; this.pos = { x: this.houseX(), y: this.host.top * 0.5 + 8 }; this.mode = 'air'; this.target = null; this.vel = { x: -this.facing * 60, y: -120 }; this.sendIcon(); }
    command(c) {
      if (c === 'house') this.inHouse ? this.comeOut() : this.goIn();
      else if (c === 'quiet') { this.muted = !this.muted; this.sendIcon(); }
      else if (c === 'calm') this.calm = !this.calm;
      else if (c === 'sleep') { if (this.inHouse) this.comeOut(); this.asleep = !this.asleep; this.sendIcon(); }
      else if (c === 'help') { this.tips = ['Attrape-moi et pose-moi où tu veux !', 'Clic sur moi : je coasse', 'Clic droit sur moi : mon menu', 'Triple-clic ailleurs : j\'arrive !', 'Double-clic ailleurs : une mouche !']; this.tipT = 0; this.bubble = null; }
      else if (c === 'come') this.comeTo(this.host.mouse);
      else if (c === 'leave') this.host.quit && this.host.quit();
      return { muted: this.muted, calm: this.calm, asleep: this.asleep };
    }
    comeTo(p) {   // one leap to the edge under that point (a window top, or the floor)
      if (this.inHouse) { this.comeOut(); return; }
      if (this.calm || this.mode !== 'sit') return;
      this.asleep = false;
      let best = null; for (const q of this.surfs) if (q.id !== 'top' && p.x >= q.x0 && p.x <= q.x1 && q.y >= p.y - 40 && !(q.win && this.hidden(q, p.x)) && (!best || q.y < best.y)) best = q;
      best = best || this.surf('floor'); this.jump({ x: B.clamp(p.x, best.x0 + 10, best.x1 - 10), y: best.y }, best);
    }
    down(p, e, count) {
      if (this.menu) { const it = this.menuItemAt(p); this.menu = null; if (it) { this.command(it.c); return; } }
      const k = this.cones.find((c) => B.inRect(p, this.coneRect(c)));
      if (k && !B.inRect(p, this.rect())) { k.gone = 0.001; this.play('frog.clonk', 0.3, 1.3); return; }
      if (B.inRect(p, B.grow(this.rect(), 4))) this.press = { p: { ...p }, moved: false };
    }
    move(p) { const pr = this.press; if (!pr) return; if (!pr.moved && B.dist(p, pr.p) > 6) { pr.moved = true; this.mode = 'held'; this.tg.state = 0; this.sw = null; this.asleep = false; this.croak(); } }
    up(p) {
      const pr = this.press; this.press = null; if (!pr) return;
      if (pr.moved && this.mode === 'held') { this.mode = 'air'; this.target = null; const v = this.mw.speed > 300 ? { x: B.clamp(this.vel.x, -500, 500), y: -150 } : { x: 0, y: 0 }; this.vel = v; return; }
      if (this.asleep) { this.asleep = false; this.sendIcon(); }
      if (this.mode === 'sit' && this.gagT <= 0) { this.croak(); this.happy = 1; this.fl.add({ kind: 'heart', x: this.eye.x + this.facing * 4, y: this.eye.y - 10, vy: -22, sway: 14, size: 11, life: 1.6 }); }
    }
    rightClick() { this.menu = this.menu ? null : { c: { x: B.clamp(this.pos.x, 150, this.host.w - 150), y: B.clamp(this.pos.y - 60 * this.F, 120, this.host.h - 140) }, t: 0 }; }
    globalClick(p, n) {
      if (n === 3) { this.comeTo(p); return; }
      if (n === 2 && !this.inHouse && !this.fly && B.can(this, 'fly') && !B.inRect(p, this.rect())) { this.flyIn = 1e9; this.fly = { x: p.x, y: p.y, vx: B.rnd(-40, 40), vy: -30, age: 0, caught: false, buzz: 0 }; this.flyIn = B.rnd(16, 38); }
    }
    // its menu: an arc of round pictures in its own style
    menuItems() { return [{ p: 'house', l: 'Maison', c: 'house' }, { p: 'sleep', l: this.asleep ? 'Réveil' : 'Dodo', c: 'sleep', on: this.asleep }, { p: 'quiet', l: 'Chut', c: 'quiet', on: this.muted }, { p: 'calm', l: 'Tranquille', c: 'calm', on: this.calm }, { p: 'help', l: 'Aide', c: 'help' }, { p: 'leave', l: 'Partir', c: 'leave' }]; }
    menuPos(i, n) { const m = this.menu, a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.74, R = 88; return { x: m.c.x + Math.cos(a) * R, y: m.c.y + Math.sin(a) * R + 30 }; }
    menuRect() { const m = this.menu; return { x: m.c.x - 150, y: m.c.y - 80, w: 300, h: 130 }; }
    menuItemAt(p) { if (!this.menu) return null; const its = this.menuItems(); for (let i = 0; i < its.length; i++) if (B.dist(p, this.menuPos(i, its.length)) < 22) return its[i]; return null; }
    drawMenu(ctx) {
      const m = this.menu; if (!m) return;
      const its = this.menuItems(), k = B.back(Math.min(1, m.t / 0.25)), hov = this.menuItemAt(this.host.mouse);
      ctx.save(); ctx.globalAlpha = Math.min(1, m.t / 0.12);
      its.forEach((it, i) => {
        const q = this.menuPos(i, its.length), c = { x: B.lerp(m.c.x, q.x, k), y: B.lerp(m.c.y, q.y, k) }, r = (hov === it ? 21 : 19) * Math.min(1, 0.4 + k * 0.6);
        ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; B.fillCircle(ctx, c.x, c.y, r + 2, it.on ? C.orange : C.greenD); ctx.shadowColor = 'transparent';
        B.fillCircle(ctx, c.x, c.y, r, it.on ? '#fff1c4' : '#eef6e4'); ctx.save(); B.circle(ctx, c.x, c.y, r - 1); ctx.clip(); this.drawPict(ctx, it.p, c.x, c.y, r); ctx.restore(); it._c = c; it._r = r;
      });
      for (const it of its) { const c = it._c, r = it._r; ctx.font = `${hov === it ? 700 : 600} 11px ${B.FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(it.l, c.x, c.y + r + 11); ctx.fillStyle = '#fff'; ctx.fillText(it.l, c.x, c.y + r + 11); }
      ctx.restore();
    }
    // its face, seen from the front: the two big red eyes on top, the wide smile; shut eyes; its two hands over its mouth = quiet
    headIcon(ctx, cx, cy, px, o = {}) {
      ctx.save(); ctx.translate(cx, cy); const k = px / 30; ctx.scale(k, k);
      const g = B.lin(ctx, 0, -6, 0, 12, [[0, C.greenL], [0.5, C.green], [1, C.greenD]]);
      ctx.lineWidth = 1.6; ctx.strokeStyle = C.greenDD;
      const face = () => { ctx.beginPath(); ctx.ellipse(0, 4, 13.5, 9, 0, 0, TAU); ctx.moveTo(-3.2, -4); ctx.arc(-7.6, -4, 5.6, 0, TAU); ctx.moveTo(13.2, -4); ctx.arc(7.6, -4, 5.6, 0, TAU); };
      face(); ctx.stroke(); ctx.fillStyle = g; face(); ctx.fill('nonzero');
      B.fillEllipse(ctx, 0, 9.5, 9.5, 3.4, C.belly);   // the pale chin
      B.fillEllipse(ctx, -4, 0.6, 5, 1.4, 'rgba(255,255,255,0.3)', -0.15);
      for (const sx of [-1, 1]) {
        const ex = sx * 7.6, ey = -4.4;
        ctx.save(); B.ellipse(ctx, ex, ey, 4.4, 4.3); ctx.clip();
        ctx.fillStyle = B.rad(ctx, ex + 0.6, ey + 0.4, 0.3, 4.8, [[0, C.redL], [0.55, C.red], [1, C.redD]]); ctx.fillRect(ex - 5, ey - 5, 10, 10);
        if (o.shut) { ctx.fillStyle = B.lin(ctx, 0, ey - 5, 0, ey + 5, [[0, '#d9be78'], [1, '#f0dc9c']]); ctx.fillRect(ex - 5, ey - 5, 10, 10); ctx.strokeStyle = C.greenDD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(ex - 3.4, ey + 0.4); ctx.quadraticCurveTo(ex, ey + 2.2, ex + 3.4, ey + 0.4); ctx.stroke(); }
        else { B.fillEllipse(ctx, ex, ey, 1.1, 3.1, C.pupil); B.fillEllipse(ctx, ex + 1.4, ey - 1.5, 1, 0.85, 'rgba(255,255,255,0.95)'); }
        ctx.restore(); ctx.strokeStyle = C.greenDD; ctx.lineWidth = 0.6; B.ellipse(ctx, ex, ey, 4.4, 4.3); ctx.stroke();
      }
      B.fillCircle(ctx, -2, 2.4, 0.55, C.greenDD); B.fillCircle(ctx, 2, 2.4, 0.55, C.greenDD);   // nostrils
      ctx.strokeStyle = C.greenDD; ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-9.5, 5.4); ctx.quadraticCurveTo(0, 10.4, 9.5, 5.4); ctx.stroke();   // the wide smile
      if (o.hands) for (const sx of [-1, 1]) {   // the two hands over the mouth, orange sticky toe pads spread
        ctx.save(); ctx.translate(sx * 3.4, 8.2); ctx.rotate(sx * 0.35);
        B.taper(ctx, [{ x: sx * 7, y: 6 }, { x: 0, y: 1.2 }], 3.6, 3, C.greenDD); B.taper(ctx, [{ x: sx * 7, y: 6 }, { x: 0, y: 1.2 }], 2.8, 2.3, C.green);
        for (const a of [-0.9, -0.3, 0.3, 0.9]) { const tip = { x: Math.sin(a) * 4.4, y: -Math.cos(a) * 4.4 }; B.taper(ctx, [{ x: 0, y: 0.6 }, tip], 1.3, 1, C.orange); ctx.fillStyle = B.rad(ctx, tip.x - 0.3, tip.y - 0.3, 0.1, 1.4, [[0, C.orangeL], [1, C.orange]]); B.circle(ctx, tip.x, tip.y, 1.35); ctx.fill(); }
        ctx.restore();
      }
      ctx.restore();
    }
    drawPict(ctx, kind, cx, cy, r) {
      ctx.save();
      if (kind === 'house') {   // its lily pad with a pink flower
        ctx.fillStyle = B.lin(ctx, cx, cy - r * 0.3, cx, cy + r * 0.5, [[0, '#6fbf45'], [1, '#3d8a2a']]); ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.12); ctx.ellipse(cx, cy + r * 0.12, r * 0.72, r * 0.38, 0, 0.25, TAU - 0.25); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(cx + r * 0.05, cy - r * 0.12); ctx.rotate((i / 6) * TAU); B.fillEllipse(ctx, 0, -r * 0.2, r * 0.11, r * 0.22, i % 2 ? '#f6a7c3' : '#fbd0de'); ctx.restore(); }
        B.fillCircle(ctx, cx + r * 0.05, cy - r * 0.12, r * 0.09, '#f3c84a');
      } else if (kind === 'sleep') { this.headIcon(ctx, cx, cy + r * 0.1, r * 1.5, { shut: true }); ctx.fillStyle = '#f3c84a'; ctx.beginPath(); ctx.arc(cx + r * 0.55, cy - r * 0.55, r * 0.26, 0, TAU); ctx.arc(cx + r * 0.66, cy - r * 0.64, r * 0.22, 0, TAU, true); ctx.fill('evenodd'); }
      else if (kind === 'quiet') this.headIcon(ctx, cx, cy + r * 0.1, r * 1.5, { hands: true });
      else if (kind === 'calm') this.headIcon(ctx, cx, cy + r * 0.1, r * 1.5, { shut: true });
      else if (kind === 'help') { this.headIcon(ctx, cx - r * 0.12, cy + r * 0.1, r * 1.4); ctx.font = `800 ${Math.round(r * 0.8)}px ${B.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = r * 0.12; ctx.strokeStyle = '#eef6e4'; ctx.strokeText('?', cx + r * 0.58, cy - r * 0.45); ctx.fillStyle = C.greenDD; ctx.fillText('?', cx + r * 0.58, cy - r * 0.45); }
      else if (kind === 'leave') { ctx.strokeStyle = '#5aa0c8'; ctx.lineWidth = r * 0.08; for (let i = 0; i < 3; i++) { B.ellipse(ctx, cx, cy + r * 0.25, r * (0.2 + i * 0.2), r * (0.08 + i * 0.08)); ctx.globalAlpha = 1 - i * 0.3; ctx.stroke(); } ctx.globalAlpha = 1; B.fillEllipse(ctx, cx, cy - r * 0.15, r * 0.16, r * 0.22, '#7cc4ea'); }
      ctx.restore();
    }
    iconPNG(px = 44) { const c = document.createElement('canvas'); c.width = c.height = px * 3; this.headIcon(c.getContext('2d'), px * 1.5, px * 1.5, px * 2.2, { hands: this.muted, shut: this.asleep }); return B.fitIcon(c, px); }
    sendIcon() { if (this.host.setIcon) try { this.host.setIcon(this.iconPNG()); } catch (e) {} }
    drawBubble(ctx) {
      const b = this.bubble; if (!b) return; const a = Math.min(1, b.t / 0.2, (3.8 - b.t) / 0.3); if (a <= 0) return;
      const x = this.pos.x + this.facing * 16 * this.F, y = this.pos.y - 26 * this.F, right = x < this.host.w - 280;
      ctx.save(); ctx.globalAlpha = a; ctx.font = `600 13px ${B.FONT}`; const w = ctx.measureText(b.text).width + 24, bx = right ? x : x - w, by = Math.max(this.host.top + 4, y - 28);
      ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, 28, 14) : ctx.rect(bx, by, w, 28); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#1f2a20'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, bx + 12, by + 14.5); ctx.restore();
    }

    // ---------------- drawing ----------------
    draw(ctx) {
      const h = this.host;
      if (this.inHouse) { this.fl.draw(ctx); this.drawMenu(ctx); return; }
      // group what belongs to each window, so the windows in front hide it
      const ids = new Set(['top', 'floor']);
      for (const p of this.ponds) ids.add(p.id);
      for (const l of [this.lips, this.heads, this.beads, this.film]) for (const r of l) ids.add(r.id);
      for (const k of this.cones) if (k.rest) ids.add(k.id);
      const frogOn = this.mode === 'sit' || this.mode === 'crouch' ? this.on.id : null;
      if (frogOn) ids.add(frogOn);
      const order = ['floor', ...[...(h.windows || [])].reverse().map((w) => w.id), 'top'];
      for (const id of order) {
        if (!ids.has(id)) continue;
        B.behind(ctx, h, id, () => {
          this.drawGlass(ctx, id);
          for (const p of this.ponds) if (p.id === id) this.drawPond(ctx, p);
          for (const k of this.cones) if (k.rest && k.id === id) this.drawCone(ctx, k);
          if (frogOn === id) {   // sitting in its little lake: reflected in it, feet in the water, ripples around it
            const pd = this.pondUnder();
            if (pd && B.can(this, 'mirror')) this.drawReflection(ctx, pd);
            this.drawFrog(ctx);
            if (pd) this.drawPondFront(ctx, pd);
          }
          for (const d of this.drops) if (d.id === id && d.h < 3) this.drawDrop(ctx, d);
        });
      }
      const tip = this.tongueTip();
      if (tip) this.drawTongue(ctx, tip);
      if (!frogOn) this.drawFrog(ctx);
      for (const k of this.cones) if (!k.rest) this.drawCone(ctx, k);
      for (const d of this.drops) if (d.h >= 3) this.drawDrop(ctx, d);
      for (const f of this.falls) { ctx.save(); ctx.translate(f.x, f.y); paintDrop(ctx, f.r, Math.min(9, f.vy / 55)); ctx.restore(); }
      if (this.fly) this.drawFly(ctx, this.fly);
      this.fl.draw(ctx); this.drawBubble(ctx); this.drawMenu(ctx);
    }

    drawFrog(ctx) {
      const F = this.F;
      // contact shadow on whatever is under it
      if (this.mode !== 'swing' && this.mode !== 'hop' && !this.reflecting) {
        const ground = this.mode === 'air' ? this.groundBelow() : this.pos.y;
        if (ground !== null) {
          const hgt = Math.max(0, ground - this.pos.y), k = B.clamp(1 - hgt / 260, 0.15, 1);
          B.contactShadow(ctx, this.pos.x, ground + 1, 19 * F * (0.6 + 0.4 * k), 3.2 * F, 0.32 * k);
        }
      }
      ctx.save();
      ctx.translate(this.pos.x, this.pos.y);
      const shr = 1 - 0.75 * (this.shrink || 0); ctx.scale(this.facing * F * shr * Math.sqrt(1 / Math.max(0.5, this.sq.x)), -F * shr * this.sq.x);
      ctx.translate(-6, 7); ctx.rotate(this.pitch); ctx.translate(6, -7);
      const lift = -this.crouch * 2.6;
      // the far side: same limbs a little behind and darker, and the far eye peeking over the head
      ctx.save(); ctx.translate(1.8, 1.2); this.drawBackLeg(ctx, lift, true); this.drawArm(ctx, lift, true); ctx.restore();
      ctx.save(); ctx.translate(0, lift); this.drawEye(ctx, 1.9, 1.3, true); ctx.restore();
      this.drawBody(ctx, lift);
      this.drawBackLeg(ctx, lift, false);
      this.drawArm(ctx, lift, false);
      ctx.restore();
    }
    groundBelow() {
      let best = null;
      for (const s of this.surfs) if (s.id !== 'top' && s.y >= this.pos.y && this.pos.x >= s.x0 && this.pos.x <= s.x1 && (best === null || s.y < best)) best = s.y;
      return best;
    }

    bodyShape() {
      const e = B.clamp(this.ext, -0.2, 1.1), cr = this.crouch, rx = -14 - 2.6 * e, hump = 16.4 + 1.1 * cr - 1.4 * e, p = new Path2D();
      p.moveTo(rx, 4.2 + 0.8 * e);
      p.bezierCurveTo(rx - 2.8, 12.5 - 1.5 * e, -9.5, hump + 0.2, -2, hump);   // the round back
      p.bezierCurveTo(3.4, hump - 0.1, 5.6, 17.6, 9.8, 17.5);                 // over the eye bump
      p.bezierCurveTo(15.2, 17.3, 18.8, 13.8, 18.6, 9.6);                     // head to snout
      p.bezierCurveTo(18.4, 6.2, 15.6, 3.6, 11.4, 3.2);                       // under the chin
      p.bezierCurveTo(4.5, 1.1 + 0.6 * e, -9.2, 0.4 + 1.2 * e, rx, 4.2 + 0.8 * e);   // the belly
      p.closePath(); return p;
    }
    drawBody(ctx, lift) {
      const breath = 1 + 0.025 * Math.sin(this.t * 3.1), bodyPath = this.bodyShape();
      ctx.save();
      ctx.translate(0, lift);
      ctx.translate(-2, 8); ctx.scale(1 + (breath - 1) * 0.6, breath); ctx.translate(2, -8);
      ctx.lineWidth = 1.1; ctx.strokeStyle = C.greenDD; ctx.stroke(bodyPath);   // the edge first: the fill covers its inner half, no seam inside
      // body
      // body
      ctx.save(); ctx.clip(bodyPath);
      ctx.fillStyle = B.lin(ctx, 0, 18, 0, 1, [[0, C.greenL], [0.35, C.green], [1, C.greenD]]);
      ctx.fillRect(-20, -2, 42, 22);
      // speckles
      for (const s of SPECK) B.fillCircle(ctx, s.x, s.y, s.r, 'rgba(225,255,190,0.55)');
      // blue flank with pale bars
      ctx.save(); B.ellipse(ctx, -4, 7.8, 9.8, 3.6, -0.06); ctx.clip();
      ctx.fillStyle = B.lin(ctx, 0, 11, 0, 4, [[0, C.blueL], [1, C.blue]]); ctx.fillRect(-16, 3, 26, 10);
      ctx.fillStyle = C.bar; for (const x of [-10.5, -6.8, -3.1, 0.6]) ctx.fillRect(x, 3, 1.25, 10);
      ctx.restore();
      ctx.strokeStyle = 'rgba(250,246,210,0.85)'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.ellipse(-4, 7.8, 9.8, 3.6, -0.06, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
      // belly and throat
      ctx.fillStyle = B.lin(ctx, 0, 6, 0, 0, [[0, C.belly], [1, C.bellyD]]);
      B.ellipse(ctx, 2, 1.6, 14, 4.6, -0.04); ctx.fill();
      // underside shading, and the shine of wet skin along the back
      ctx.fillStyle = B.lin(ctx, 0, 6, 0, 0, [[0, 'rgba(20,60,10,0)'], [1, 'rgba(20,60,10,0.28)']]); ctx.fillRect(-20, -2, 42, 8);
      ctx.fillStyle = B.rad(ctx, -2, 15.6, 0, 11, [[0, 'rgba(255,255,255,0.55)'], [0.5, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]);
      B.ellipse(ctx, -2, 15.2, 11, 2.2, 0.03); ctx.fill();
      B.fillEllipse(ctx, 13.5, 15.6, 2.2, 0.8, 'rgba(255,255,255,0.45)', -0.4);
      ctx.restore();

      // the vocal sac under the chin: translucent, shiny
      const t = Math.max(0, this.throat - 0.1) * 1.15; if (t > 0.08) {   // only when it croaks, swallows, purrs   // small at rest, it swells when it croaks
      ctx.save(); ctx.translate(12.6, 4.4); ctx.scale(t, t);
      ctx.fillStyle = B.rad(ctx, -0.8, 0.8, 0.2, 4.4, [[0, '#fffdf2'], [0.7, this.gagT > 0.18 ? '#f7d9a6' : '#f1ead0'], [1, 'rgba(220,205,160,0.95)']]);
      B.ellipse(ctx, 0, 0, 4, 2.7, 0.1); ctx.fill();
      B.fillEllipse(ctx, -1.2, 1.1, 1.2, 0.5, 'rgba(255,255,255,0.8)', 0.2);
      ctx.restore();
      }

      // mouth: a little smile; open when it retches or shoots its tongue
      const open = Math.max(this.gagT > 0.1 ? 1 : 0, this.tg.state === 1 || this.tg.state === 2 || (this.tg.state === 3 && this.tg.t > 0.2) ? 0.6 : 0);
      if (open > 0) {
        ctx.fillStyle = '#7a2134'; ctx.beginPath();
        ctx.moveTo(18.4, 9.2); ctx.quadraticCurveTo(14, 8.2 - 3 * open, 9, 8.4); ctx.quadraticCurveTo(14, 8.6, 18.4, 9.2); ctx.fill();
      }
      ctx.strokeStyle = C.greenDD; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(18.3, 9.3); ctx.bezierCurveTo(15.5, 8.2, 11.5, 8, 8.4, 9.2); ctx.stroke();
      B.fillEllipse(ctx, 16.9, 12.1, 0.45, 0.35, C.greenDD);

      this.drawEye(ctx, 0, 0, false);
      ctx.restore();
    }

    drawEye(ctx, ox, oy, far) {
      const cx = 10.2 + ox, cy = 16.8 + oy;
      ctx.lineWidth = 1.1; ctx.strokeStyle = C.greenDD; ctx.beginPath(); if (far) ctx.ellipse(cx - 0.2, cy - 0.4, 5.3, 4.8, 0, 0, TAU); else ctx.ellipse(cx - 0.2, cy - 0.4, 5.3, 4.8, 0, 0.12, Math.PI - 0.12); ctx.stroke();   // the near eye: only its top edge, where it rises above the head
      // the bump that holds the eye, with the green upper lid over it
      ctx.fillStyle = B.lin(ctx, 0, cy + 5, 0, cy - 4, [[0, C.greenL], [1, C.green]]);
      B.ellipse(ctx, cx - 0.2, cy - 0.4, 5.3, 4.8, 0); ctx.fill();
      // the eyeball: red, lighter in the middle
      ctx.save(); B.ellipse(ctx, cx, cy, 4.1, 3.9, 0); ctx.clip();
      ctx.fillStyle = B.rad(ctx, cx + 0.6, cy + 0.5, 0.3, 4.6, [[0, C.redL], [0.55, C.red], [1, C.redD]]); ctx.fillRect(cx - 5, cy - 5, 10, 10);
      // fine lines in the iris
      ctx.strokeStyle = 'rgba(120,10,5,0.35)'; ctx.lineWidth = 0.18;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.6); ctx.lineTo(cx + Math.cos(a) * 3.8, cy + Math.sin(a) * 3.8); ctx.stroke(); }
      // the slit pupil, looking at what interests it
      const px = cx + this.look.x * 1.3, py = cy - this.look.y * 1.0;
      const dilate = this.happy > 0.5 ? 0.6 : 1;
      B.fillEllipse(ctx, px, py, 0.75 * dilate + 0.2, 2.9, C.pupil);
      B.fillEllipse(ctx, px + 1.4, py + 1.6, 0.85, 0.7, 'rgba(255,255,255,0.95)');
      B.fillEllipse(ctx, px - 1.2, py - 1.5, 0.35, 0.3, 'rgba(255,255,255,0.6)');
      // lids: the lower lid (a golden veined membrane) comes up for a blink; pet, it stays half shut and smiles
      const shut = Math.max(Math.sin(this.blink * Math.PI), this.happy, this.asleep || this.dozeT > 0 ? 1 : 0);
      if (shut > 0.01) {
        const top = cy - 4 + 8.2 * shut;
        ctx.fillStyle = B.lin(ctx, 0, cy - 4, 0, top, [[0, 'rgba(225,200,120,0.92)'], [1, 'rgba(240,220,150,0.88)']]);
        ctx.fillRect(cx - 5, cy - 5, 10, top - (cy - 5));
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; B.ellipse(ctx, cx - 1, cy - 2.6, 2.4, 0.6, 0); ctx.fill();
        ctx.strokeStyle = C.greenD; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(cx - 4.2, top); ctx.quadraticCurveTo(cx, top + (this.happy > 0.5 ? 1.2 : 0.3), cx + 4.2, top); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(30,90,20,0.7)'; ctx.lineWidth = 0.4; B.ellipse(ctx, cx, cy, 4.1, 3.9, 0); ctx.stroke();
      ctx.strokeStyle = C.greenD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(cx, cy, 4.4, 4.2, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();   // the lid's rim over the eye
      if (far) { ctx.fillStyle = 'rgba(10,40,10,0.32)'; B.ellipse(ctx, cx - 0.2, cy - 0.4, 5.4, 4.9, 0); ctx.fill(); }   // in shade
    }

    // back leg: hip -> knee -> ankle by IK (the knee folds forward along the body), then the long foot (tarsus) and five webbed toes.
    // Sitting, the leg is a Z folded against the flank, the foot flat forward; pushing, it all unfolds in one line behind.
    drawBackLeg(ctx, lift, far) {
      const C = far ? CF : CC, e = B.clamp(this.ext, -0.25, 1.15), eu = B.clamp(e, 0, 1);
      const hip = { x: -8.8 - 1.6 * eu, y: 7.6 + lift * 0.8 };
      const ankle = B.vlerp({ x: -10.6 + 1.2 * Math.min(0, e) * -1, y: 1.7 }, { x: -24.5, y: 4.4 }, eu);
      const k = B.ik(hip, ankle, 11, 10.6, 1), knee = k.knee, an = k.foot;
      const footDir = B.norm(B.vlerp({ x: 1, y: -0.08 }, { x: -1, y: -0.08 }, B.smooth(eu * 1.15)));   // flat forward on the ground .. trailing behind
      const heel = { x: an.x + footDir.x * 7.4, y: Math.max(an.y + footDir.y * 7.4, eu > 0.2 ? -99 : 0.6) };
      const tm = B.vlerp(hip, knee, 0.5), tn = B.norm({ x: -(knee.y - hip.y), y: knee.x - hip.x });
      const thighMid = { x: tm.x + tn.x * 1.3, y: tm.y + tn.y * 1.3 };   // the muscle bulges
      const sm = B.vlerp(knee, an, 0.5);
      const segs = [[[hip, thighMid, knee], 9.6, 5.4], [[knee, sm, an], 5.4, 3], [[an, heel], 3, 2.2]];
      for (const [pts, w0, w1] of segs) B.taper(ctx, pts, w0 + 1.1, w1 + 1.1, C.greenDD);
      B.fillCircle(ctx, knee.x, knee.y, 3.3, C.greenDD); B.fillCircle(ctx, an.x, an.y, 2.1, C.greenDD);
      this.digits(ctx, heel, footDir, 5, 6.2, 0.95, 0.8, C, true);
      B.taper(ctx, segs[2][0], 3, 2.2, B.lin(ctx, an.x, an.y, heel.x, heel.y, [[0, C.greenD], [1, C.orange]]));
      B.taper(ctx, segs[1][0], 5.4, 3, B.lin(ctx, knee.x, knee.y, an.x, an.y, [[0, C.green], [1, C.greenD]]));
      B.fillCircle(ctx, an.x, an.y, 1.55, C.greenD);
      B.taper(ctx, segs[0][0], 9.6, 5.4, B.lin(ctx, tm.x + tn.x * 4, tm.y + tn.y * 4, tm.x - tn.x * 4, tm.y - tn.y * 4, [[0, C.greenL], [0.45, C.green], [1, eu > 0.3 ? C.blue : C.greenD]]));
      B.fillCircle(ctx, knee.x, knee.y, 2.75, C.green);
      B.fillEllipse(ctx, thighMid.x + tn.x * 1.8, thighMid.y + tn.y * 1.8, B.dist(hip, knee) * 0.3, 0.85, 'rgba(255,255,255,0.3)', Math.atan2(knee.y - hip.y, knee.x - hip.x));
      B.fillEllipse(ctx, sm.x + 0.3, sm.y + 0.9, 2.2, 0.45, 'rgba(255,255,255,0.22)', Math.atan2(an.y - knee.y, an.x - knee.x));
    }
    // front arm: shoulder -> elbow -> wrist by IK (the elbow points back), four long fingers ending in round sticky pads
    drawArm(ctx, lift, far) {
      const C = far ? CF : CC, r = B.clamp(this.reach, -1.1, 1.2);
      const sh = { x: 9, y: 6.8 + lift * 0.5 };
      const hand = r < 0 ? B.vlerp({ x: 14.2, y: 0.7 }, { x: 3.5, y: 3.4 }, -r) : B.vlerp({ x: 14.2, y: 0.7 }, { x: 22.5, y: 3.6 }, r);
      const k = B.ik(sh, hand, 5.2, 5.6, r < -0.3 ? -1 : 1), el = k.knee, wr = k.foot;
      const fingerDir = r < -0.3 ? B.norm({ x: -1, y: -0.2 }) : B.norm(B.vlerp({ x: 0.85, y: -0.25 }, { x: 1, y: 0.15 }, B.clamp(r, 0, 1)));
      B.taper(ctx, [sh, el], 5, 3.8, C.greenDD); B.taper(ctx, [el, wr], 3.9, 2.9, C.greenDD); B.fillCircle(ctx, el.x, el.y, 2.2, C.greenDD);
      const tap = this.tapT > 0 && !far ? Math.abs(Math.sin(this.tapT * 25)) * 0.9 : 0;
      this.digits(ctx, { x: wr.x + fingerDir.x * 0.6, y: wr.y + fingerDir.y * 0.6 + tap }, fingerDir, 4, 4.8, 0.85, 0.62, C, false);
      B.taper(ctx, [el, wr], 2.9, 2.1, B.lin(ctx, el.x, el.y, wr.x, wr.y, [[0, C.green], [1, C.greenD]]));
      B.taper(ctx, [sh, el], 4.1, 2.9, B.lin(ctx, sh.x, sh.y + 2, el.x, el.y, [[0, C.greenL], [1, C.green]])); B.fillCircle(ctx, el.x, el.y, 1.65, C.green);
      B.fillCircle(ctx, wr.x, wr.y, 1.35, C.orangeD);
    }
    // toes / fingers: long and thin, fanned, each ending in a round sticky disc; the back toes are webbed
    digits(ctx, base, dir, n, len, pad, w, C, web) {
      const a0 = Math.atan2(dir.y, dir.x), spread = web ? 1.25 : 1.05, tips = [];
      for (let i = 0; i < n; i++) { const a = a0 + (i / (n - 1) - 0.5) * spread, L = len * (web ? [0.7, 0.9, 1.1, 1.25, 0.95][i] : [0.75, 1, 1.05, 0.85][i]); tips.push({ x: base.x + Math.cos(a) * L, y: base.y + Math.sin(a) * L }); }
      if (web) { ctx.fillStyle = B.hex ? 'rgba(255,138,28,0.55)' : C.orange; ctx.beginPath(); ctx.moveTo(base.x, base.y); for (const t of tips) { const m = B.vlerp(base, t, 0.62); ctx.lineTo(m.x, m.y); } ctx.closePath(); ctx.fill(); }
      for (const t of tips) B.taper(ctx, [base, t], w + 0.55, w * 0.8 + 0.5, C.orangeD);
      for (const t of tips) {
        B.taper(ctx, [base, t], w, w * 0.8, C.orange);
        ctx.fillStyle = C.orangeD; B.circle(ctx, t.x, t.y, pad + 0.28); ctx.fill();
        ctx.fillStyle = B.rad(ctx, t.x - 0.35, t.y + 0.35, 0.1, pad, [[0, C.orangeL], [1, C.orange]]); B.circle(ctx, t.x, t.y, pad); ctx.fill();
        B.fillCircle(ctx, t.x - pad * 0.3, t.y + pad * 0.35, pad * 0.3, 'rgba(255,255,255,0.55)');
      }
    }

    drawTongue(ctx, tip) {
      const m = this.mouth, d = B.dist(m, tip), n = B.norm(B.sub(tip, m));
      const sag = this.tg.state === 2 ? 0 : Math.min(18, d * 0.12);
      const c = { x: (m.x + tip.x) / 2 - n.y * sag * 0.2, y: (m.y + tip.y) / 2 + sag };
      const pts = B.qpts(m, c, tip, 10);
      B.taper(ctx, pts, 3.6, 2.6, C.tongueD);
      B.taper(ctx, pts, 2.8, 1.9, C.tongue);
      ctx.fillStyle = B.rad(ctx, tip.x - 1, tip.y - 1, 0.3, 4.2, [[0, '#ffb3c2'], [1, C.tongue]]);
      B.circle(ctx, tip.x, tip.y, 3.8); ctx.fill();
      B.fillCircle(ctx, tip.x - 1.2, tip.y - 1.3, 1, 'rgba(255,255,255,0.7)');
    }

    pondGeom(p) {
      const at = this.pondPos(p); if (!at) return null;
      const t = p.age, open = 1 - Math.exp(-t * 8) * Math.cos(t * 13), close = B.clamp((p.life - t) / 0.55, 0, 1);
      const k = Math.max(0, open) * B.easeOut(close), w = p.w * k, hh = w * 0.27;
      if (w < 2) return null;
      const cx = at.x, cy = at.y + 1;
      const path = new Path2D();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU, q = 1 + 0.05 * Math.sin(3 * a + this.t * 2.1 + p.seed) + 0.035 * Math.sin(5 * a - this.t * 2.9 + p.seed * 2);
        const x = cx + Math.cos(a) * w / 2 * q, y = cy + Math.sin(a) * hh / 2 * q;
        i ? path.lineTo(x, y) : path.moveTo(x, y);
      }
      path.closePath();
      return { path, cx, cy, w, hh, at };
    }
    pondUnder() {
      if (this.mode !== 'sit' && this.mode !== 'crouch') return null;
      for (const p of this.ponds) {
        if (p.id !== this.on.id) continue;
        const g = this.pondGeom(p);
        if (g && Math.abs(g.cx - this.pos.x) < g.w * 0.45 && g.w > 18) return g;
      }
      return null;
    }
    drawReflection(ctx, g) {   // the frog upside down in the water, dim and wavy
      ctx.save(); ctx.clip(g.path);
      ctx.globalAlpha = 0.28;
      ctx.translate(0, g.cy * 1.55); ctx.scale(1, -0.55);   // mirrored at the water line, a little squashed ctx.translate(Math.sin(this.t * 6) * 0.8, 0);
      this.reflecting = true; this.drawFrog(ctx); this.reflecting = false;
      ctx.restore();
    }
    drawPondFront(ctx, g) {   // the near half of the water passes over its feet
      const { path, cx, cy, w, hh } = g, F = this.F;
      ctx.save(); ctx.clip(path);
      ctx.beginPath(); ctx.rect(cx - w, cy - hh * 0.08, w * 2, hh); ctx.clip();
      ctx.fillStyle = B.lin(ctx, 0, cy - hh * 0.1, 0, cy + hh / 2, [[0, 'rgba(60,150,190,0.55)'], [1, 'rgba(20,80,120,0.85)']]);
      ctx.fillRect(cx - w, cy - hh, w * 2, hh * 2);
      // rings around the feet, coming and going
      for (let i = 0; i < 2; i++) {
        const q = (this.t * 0.7 + i * 0.5) % 1, rx = (10 + 16 * q) * F, ry = rx * 0.22;
        ctx.strokeStyle = `rgba(235,250,255,${0.7 * (1 - q)})`; ctx.lineWidth = 1;
        B.ellipse(ctx, this.pos.x, cy + 0.5, rx, ry); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.clip(path);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
      B.ellipse(ctx, this.pos.x, cy - 0.4, 13 * F, 2.2 * F); ctx.stroke();   // the waterline on its body
      ctx.restore();
    }
    drawPond(ctx, p) {
      const g = this.pondGeom(p); if (!g) return;
      const { path, cx, cy, w, hh } = g;
      ctx.save();
      ctx.shadowColor = 'rgba(0,40,70,0.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
      ctx.fillStyle = C.water; ctx.fill(path);
      ctx.restore();
      ctx.save(); ctx.clip(path);
      ctx.fillStyle = B.rad(ctx, cx, cy + hh * 0.1, 0, w * 0.55, [[0, C.waterD], [0.6, '#1f6488'], [1, '#56b0d2']]);
      ctx.fillRect(cx - w, cy - hh, w * 2, hh * 2);
      // sky reflected on the far half
      ctx.fillStyle = B.lin(ctx, 0, cy - hh / 2, 0, cy, [[0, 'rgba(220,245,255,0.38)'], [1, 'rgba(220,245,255,0)']]);
      ctx.fillRect(cx - w, cy - hh, w * 2, hh);
      // ripples: a light crest and a dark trough each
      for (const r of p.rings) {
        const q = B.clamp(r.t / 1.3, 0, 1); if (q >= 1) continue;
        const rx = w * 0.5 * B.easeOut(q), ry = hh * 0.5 * B.easeOut(q), a = (1 - q) * 0.75;
        ctx.lineWidth = 1.1; ctx.strokeStyle = `rgba(235,250,255,${a})`; B.ellipse(ctx, cx, cy, rx, ry); ctx.stroke();
        ctx.lineWidth = 0.8; ctx.strokeStyle = `rgba(5,40,60,${a * 0.6})`; B.ellipse(ctx, cx, cy + 0.8, rx * 0.94, ry * 0.9); ctx.stroke();
      }
      // glints
      for (let i = 0; i < 6; i++) {
        const gx = cx + Math.sin(i * 2.3 + p.seed) * w * 0.34, gy = cy + Math.cos(i * 1.9 + p.seed) * hh * 0.28;
        const a = 0.5 + 0.5 * Math.sin(this.t * 5 + i * 1.7);
        B.fillEllipse(ctx, gx, gy, 1.6, 0.45, `rgba(255,255,255,${0.8 * a})`);
      }
      ctx.restore();
      ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(200,240,255,0.9)'; ctx.stroke(path);
      // a lily pad with a pink flower, bobbing on the ripples
      const pc = { x: cx + p.pad * w * 0.28, y: cy - hh * 0.04 + Math.sin(this.t * 3 + p.seed) * 0.6 }, pr = w * 0.1;
      ctx.save(); ctx.translate(pc.x, pc.y); ctx.scale(1, 0.42);
      ctx.fillStyle = B.rad(ctx, -pr * 0.3, -pr * 0.3, 0, pr, [[0, '#5fb83c'], [1, '#2f7a1f']]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, pr, 0.4, TAU - 0.1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,220,120,0.6)'; ctx.lineWidth = 0.5;
      for (let i = 0; i < 6; i++) { const a = 0.6 + i * 0.95; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * pr * 0.85, Math.sin(a) * pr * 0.85); ctx.stroke(); }
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.3;
        ctx.fillStyle = i % 2 ? '#ffd0df' : '#ff9fbd';
        B.ellipse(ctx, pc.x + Math.cos(a) * pr * 0.28, pc.y - 1 + Math.sin(a) * pr * 0.12, pr * 0.22, pr * 0.12, a); ctx.fill();
      }
      B.fillCircle(ctx, pc.x, pc.y - 1, pr * 0.12, '#ffd84a');
      // the jet in the middle
      if (p.jet && p.jet.h > 0 && !p.jet.broke) {
        const jh = p.jet.h;
        ctx.fillStyle = B.lin(ctx, cx - 2, 0, cx + 2, 0, [[0, 'rgba(120,200,235,0.85)'], [0.5, 'rgba(230,250,255,0.95)'], [1, 'rgba(120,200,235,0.85)']]);
        ctx.beginPath(); ctx.moveTo(cx - 2.6, cy); ctx.quadraticCurveTo(cx - 1.2, cy - jh * 0.6, cx, cy - jh); ctx.quadraticCurveTo(cx + 1.2, cy - jh * 0.6, cx + 2.6, cy); ctx.fill();
        B.fillCircle(ctx, cx, cy - jh, 2.2, 'rgba(210,245,255,0.95)');
      }
    }

    drawDrop(ctx, d) {
      const y = d.base - d.h + d.z * 0.3, a = B.clamp(1 - d.age / 2, 0, 1);
      const vy = -d.vh, sp = Math.hypot(d.vx, vy), ang = Math.atan2(vy, d.vx), l = d.r * (1 + Math.min(1.6, sp / 220));
      ctx.save(); ctx.translate(d.x, y); ctx.rotate(ang);
      ctx.fillStyle = B.lin(ctx, 0, -d.r, 0, d.r, [[0, `rgba(215,245,255,${0.95 * a})`], [1, `rgba(60,150,200,${0.9 * a})`]]);
      B.ellipse(ctx, 0, 0, l, d.r * 0.85); ctx.fill();
      B.fillCircle(ctx, l * 0.25, -d.r * 0.3, d.r * 0.35, `rgba(255,255,255,${a})`);
      ctx.restore();
    }

    drawGlass(ctx, id) {
      const s = this.surf(id); if (!s || !s.win) return;
      const ox = s.win.x, oy = s.win.y, t = this.t;
      ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, s.win.w, s.win.h); ctx.clip();   // only on the glass
      ctx.lineCap = 'round';
      // the wet trail: a thin film that narrows and goes, in four ages
      for (let k = 0; k < 4; k++) {
        ctx.beginPath(); let any = false;
        for (const f of this.film) { if (f.id !== id) continue; const a = (t - f.t) / 1.5; if (a < k / 4 || a >= (k + 1) / 4) continue; ctx.moveTo(ox + f.px, oy + f.py); ctx.lineTo(ox + f.x, oy + f.y); any = true; }
        if (!any) continue;
        const q = 1 - k / 4;
        ctx.strokeStyle = `rgba(6,32,52,${0.2 * q})`; ctx.lineWidth = 2.6 * q + 0.5; ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.34 * q})`; ctx.lineWidth = 1.1 * q + 0.25; ctx.stroke();
      }
      // the beads it left, drying
      for (const b of this.beads) {
        if (b.id !== id) continue;
        const dry = B.clamp((b.life - b.age) / (b.life * 0.4), 0, 1), r = b.r * (0.35 + 0.65 * dry), sp = beadSprite(r);
        ctx.globalAlpha = Math.min(1, dry * 2); ctx.drawImage(sp.c, ox + b.x - sp.w / 2, oy + b.y - sp.h / 2, sp.w, sp.h);
      }
      ctx.globalAlpha = 1;
      // the water hanging under the edge
      for (const l of this.lips) {
        if (l.id !== id) continue;
        const k = B.smooth(l.age / 0.3) * B.smooth((l.life - l.age) / 1.1), N = 36, pts = [];
        let deep = 0;
        for (let i = 0; i <= N; i++) {
          const u = i / N, x = l.x + (u - 0.5) * l.w;
          let th = 1.5 + 0.45 * Math.sin(u * 11 + l.seed + t * 2.4);
          for (const b of l.lobes) { const g = b.done ? 5.5 * Math.exp(-(l.age - b.at) * 7) : 5.5 * B.easeIn(l.age / b.at); th += g * Math.exp(-Math.pow((x - b.x) / 4.2, 2)); }
          th *= k * Math.pow(Math.sin(Math.PI * u), 0.55); deep = Math.max(deep, th);
          pts.push({ x: ox + x, y: oy + th });
        }
        if (deep < 0.3) continue;
        const p = new Path2D(); p.moveTo(pts[0].x, oy); for (const q of pts) p.lineTo(q.x, q.y); p.lineTo(pts[N].x, oy); p.closePath();
        ctx.save(); ctx.translate(0.6, 1.2); ctx.fillStyle = 'rgba(0,10,20,0.2)'; ctx.fill(p); ctx.restore();
        ctx.fillStyle = 'rgba(190,225,245,0.22)'; ctx.fill(p);
        ctx.fillStyle = B.lin(ctx, 0, oy, 0, oy + deep, [[0, 'rgba(8,36,58,0.4)'], [0.5, 'rgba(8,36,58,0.06)'], [1, 'rgba(255,255,255,0.6)']]); ctx.fill(p);
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y - 0.5) : ctx.moveTo(q.x, q.y - 0.5)));
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.7; ctx.stroke();
      }
      // the running drops: the faster, the longer the tail
      for (const d of this.heads) {
        if (d.id !== id) continue;
        const r = dropR(d.m);
        ctx.save(); ctx.translate(ox + d.x, oy + d.y); paintDrop(ctx, r, Math.min(r * 2.6, d.v / 26)); ctx.restore();
      }
      ctx.restore();
    }

    drawCone(ctx, k) {   // an orange traffic cone, lit from the left
      const fade = k.age > k.life - 3 ? (k.life - k.age) / 3 : 1, pop = k.gone > 0 ? 1 + k.gone * 2 : 1;
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot); ctx.scale(k.s * pop, k.s * pop);
      ctx.globalAlpha = fade * (k.gone > 0 ? 1 - k.gone / 0.35 : 1);
      if (k.rest) B.contactShadow(ctx, 0, 0, 13, 2.4, 0.3);
      // the square base, seen a little from above
      ctx.fillStyle = B.lin(ctx, -11, 0, 11, 0, [[0, '#ff8f3a'], [1, '#c94a06']]);
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-8.6, -2.6); ctx.lineTo(8.6, -2.6); ctx.lineTo(11, 0); ctx.lineTo(11, 1.4); ctx.lineTo(-11, 1.4); ctx.closePath(); ctx.fill();
      // the cone
      const body = new Path2D();
      body.moveTo(-7.4, -2.2); body.lineTo(-1.9, -24); body.quadraticCurveTo(0, -26.2, 1.9, -24); body.lineTo(7.4, -2.2);
      body.quadraticCurveTo(0, -0.6, -7.4, -2.2); body.closePath();
      ctx.fillStyle = B.lin(ctx, -7.4, 0, 7.4, 0, [[0, '#ffb066'], [0.35, '#ff7d1f'], [1, '#d4540a']]);
      ctx.fill(body);
      ctx.save(); ctx.clip(body);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.moveTo(-4.6, -2.4); ctx.lineTo(-1.2, -23); ctx.lineTo(-0.2, -23); ctx.lineTo(-3, -2.2); ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    drawFly(ctx, f) {
      ctx.save(); ctx.translate(f.x, f.y);
      const flap = Math.sin(this.t * 95);
      ctx.fillStyle = `rgba(215,230,255,${0.45 + 0.2 * flap})`;
      B.ellipse(ctx, -2.2, -2.4 - flap, 3.4, 1.8, -0.5); ctx.fill();
      B.ellipse(ctx, 2.2, -2.4 - flap, 3.4, 1.8, 0.5); ctx.fill();
      ctx.fillStyle = B.lin(ctx, -3, 0, 3, 0, [[0, '#1a2a2a'], [0.6, '#2f6b5e'], [1, '#111']]);
      B.ellipse(ctx, 0, 0, 3.2, 2.2); ctx.fill();
      B.fillCircle(ctx, 2.6, -0.4, 1.2, '#8d1a14');
      B.fillCircle(ctx, 2.9, -0.8, 0.35, 'rgba(255,255,255,0.8)');
      ctx.restore();
    }
  }

  B.Frog = Frog;
})();
