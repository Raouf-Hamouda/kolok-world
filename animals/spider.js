// L'ARAIGNEE: the red spider, seen from above, living on the top edge of the screen.
// The behaviour is the one of the Windows spider (SPIDER_WINDOWS/spider.ps1), ported line by line: it walks,
// jumps (now and then deep into the screen), naps in a bed it makes with a pillow and a blanket (zZz), hunts
// a fly, weaves webs in the top corners, and lets itself down on a red thread when it is bored.
// Click it: it leaps away (on its thread: it rushes back up). Alt + click (or middle click): you give it a fly.
// Click its thread: the thread breaks and it falls; it shoots two strands that open into a net, lands in it,
// gets thrown back up, scrambles up. One time in two it is too slow and really hits the floor.
// Click a web: it tears where you click, peels off the walls, hangs, drifts down.
// Hold the mouse still on it: you pet it. Right click (apps): it leaves.
(function () {
  'use strict';
  const B = window.B, TAU = B.TAU, A = B.audio, PI = Math.PI;

  A.def('spider.tick', 0.03, (t, st) => B.snd.noise(st, 0.8) * (1 - t / 0.03) * 0.5);
  A.def('spider.boing', 0.35, (t) => Math.sin(TAU * (180 * t + 400 * t * t)) * Math.exp(-t * 9) * 0.6);
  A.def('spider.thud', 0.25, (t, st) => (B.snd.noise(st, 0.05) * 2 + Math.sin(TAU * 70 * t)) * Math.exp(-t * 16) * 0.6);
  A.def('spider.snap', 0.08, (t, st) => B.snd.noise(st, 0.9) * Math.exp(-t * 60));
  A.def('spider.nom', 0.4, (t, st) => (Math.sin(TAU * 8 * t) > 0 ? 1 : 0) * B.snd.noise(st, 0.3) * 0.4 * Math.sin(PI * t / 0.4));
  A.def('spider.purr', 0.6, (t) => Math.sin(TAU * 150 * t) * (0.5 + 0.5 * Math.sin(TAU * 22 * t)) * Math.sin(PI * t / 0.6) * 0.25);
  A.def('spider.buzz', 0.4, (t) => (Math.sin(TAU * 230 * t + 2 * Math.sin(TAU * 29 * t)) > 0 ? 1 : -1) * Math.sin(PI * t / 0.4) * 0.1);
  A.def('spider.zip', 0.25, (t) => Math.sin(TAU * (900 * t - 1400 * t * t)) * Math.sin(PI * t / 0.25) * 0.2);

  // the knobs, as in spider.ps1
  const K = {
    WALK: 80, RUN: 330, CLIMB: 130, FALL: 340,
    CHANCE_JUMP: 0.18, CHANCE_SLEEP: 0.1, CHANCE_HUNT: 0.12, CHANCE_BORED: 0.08, CHANCE_WEAVE: 0.14,   // the rest (38%): walks and runs
    JUMP_AGAIN: 0.3, JUMP_MIN: 90, JUMP_MAX: 280, JUMP_H: 46, JUMP_DEEP: 0.15,
    REST_MIN: 0.6, REST_MAX: 3, SLEEP_MIN: 20, SLEEP_MAX: 60, HANG_MIN: 6, HANG_MAX: 14,
    BED_TURN: 1.5, BED_LIE: 0.4, BED_COVER: 0.5,
    NW: 92, RIM: 96, SAG: [8, 17, 26, 35],
  };
  K.BED_SECS = K.BED_TURN + K.BED_LIE + K.BED_COVER;
  const LEG = [0.65, 1.2, 1.85, 2.5];
  // Prestige: the golden spider (set when it starts)
  let RED = '#ff1a1a', REDD = '#b30000', REDL = '#ff6b5e', MARK = '#8c0000';
  const SILK = 'rgba(150,150,150,0.9)';
  const back = (k) => 1 + 1.9 * Math.pow(k - 1, 3) + 0.9 * Math.pow(k - 1, 2);   // arrives a little too far, then comes back

  class Spider {
    static title = 'Araignée';
    static skills = [
      { id: 'jump', name: 'Sauter', level: 1 }, { id: 'sleep', name: 'Faire son lit et dormir', level: 1 },
      { id: 'hunt', name: 'Chasser la mouche', level: 1 }, { id: 'thread', name: 'Descendre sur son fil', level: 2 },
      { id: 'web', name: 'Tisser ses toiles', level: 2 }, { id: 'come', name: 'Venir au triple clic', level: 3 },
    ];
    constructor(host) {
      this.host = host;
      [RED, REDD, REDL, MARK] = B.prestige(host) ? ['#f2b21c', '#9c6a05', '#ffe08a', '#7a5200'] : ['#ff1a1a', '#b30000', '#ff6b5e', '#8c0000'];
      this.SIZE = host.web ? 32 : 30;
      this.WEB_R = host.web ? 96 : 110;
      this.fl = new B.Floaters();
      this.mw = new B.MouseWatch();
      this.muted = false;
      const SZ = this.SIZE, H = SZ / 2;
      this.H = H;
      this.s = {
        state: 'idle', tLeft: 1.5, since: 0, clock: 0,
        x: 80, face: 0, heading: 0, gait: 0, targetX: 80, speed: K.WALK, onArrive: 'idle',
        th: 0, om: 0, pump: 2, pumping: 0, mlx: 0, mly: 0,   // the swing on the thread: angle, speed, when it next pumps
        depth: 0, targetDepth: 0, sway: 0, moveLeft: 0, jx0: 0, jt: 0, jdur: 1, hop: 0, jh: K.JUMP_H,
        prey: false, flyX: 0, cx: 95, cy: 16, weaveSide: null, weaveFrom: 0, fallV: 0, slipAt: -1,
        fxOn: false, fresh: false, again: false, noNet: false, netX: 0, air: 1, ft: 0, age: 9,
        barX: 0, cutX: 0, cutY: 0, lower: 0, vx: 0, spin: 0, r: 0, n: 0, nv: 0, contact: false, landed: -1, calm: 0,
        h1: false, h2: false, h3: false, bedFlip: false, bedStage: 0, bedOut: false, bedOpacity: 0, bedScale: 0.5, blanket: 0, blX: 0, blY: 1,
        pulse: 0, blinkIn: 3, blinkLeft: 0, curiousAt: 0, goal: null, goalDepth: 0, bubble: '', bubbleLeft: 0, moving: false,
        pet: 0, petCool: 0, chew: 0,
      };
      this.webs = { L: this.makeWeb('L'), R: this.makeWeb('R') };
      this.webKey = 'kolok.webs.' + (host.web ? 'web' : 'app');
      try { const w = JSON.parse(localStorage.getItem(this.webKey) || '{}'); for (const k of ['L', 'R']) if (w[k] > 0) this.webs[k].stage = Math.min(5, w[k] | 0); } catch (_) {}
      this.weaveSoon = this.webs.L.stage < 5 && this.webs.R.stage < 5;   // a new home: its first job is a web
      this.tears = [];
      this.fx = { lines: [] };
      this.s.x = B.clamp(host.w * 0.3, this.minX, this.maxX);
      this.enter('idle');
    }
    get minX() { return 4; }
    get maxX() { return this.host.w - this.SIZE - 4; }
    get TOP() { return this.host.top + 1; }
    get GROUND() { return this.host.floor - 1; }
    get FLOORD() { return this.GROUND - K.RIM + K.SAG[0] - 0.25 * this.SIZE - (this.TOP + this.H); }
    play(n, v, r) { if (!this.muted) A.play(n, v, r, (this.s.cx / this.host.w) * 2 - 1); }
    say(text, secs) { this.s.bubble = text; this.s.bubbleLeft = secs; }

    // ---------- the webs: 5 spokes, then 4 rings, one more at each step of the weaving ----------
    makeWeb(side) {
      const mirror = side === 'R', R = this.WEB_R, rnd = B.seeded(side === 'L' ? 11 : 23);
      const wp = (r, a) => ({ x: mirror ? -r * Math.cos(a) : r * Math.cos(a), y: r * Math.sin(a) });   // relative to the corner
      const sp = [], mid = [], strands = [];
      for (let i = 0; i <= 4; i++) { const len = i % 2 === 0 ? 1 : 0.93; strands.push([wp(0, 0), wp(R * len, (i * PI) / 8)]); sp.push([wp(0, 0)]); }
      for (const f of [0.28, 0.5, 0.72, 0.92]) {
        const pts = [], mids = [];
        for (let i = 0; i <= 4; i++) {
          const len = i % 2 === 0 ? 1 : 0.93, pt = wp(R * f * len * rnd.r(0.95, 1.04), (i * PI) / 8);
          pts.push(pt); sp[i].push(pt);
          if (i < 4) { const m = wp(R * f * 0.86, ((i + 0.5) * PI) / 8); pts.push(m); mids.push(m); }
        }
        mid.push(mids); strands.push(pts);
      }
      for (let i = 0; i <= 4; i++) { const len = i % 2 === 0 ? 1 : 0.93; sp[i].push(wp(R * len, (i * PI) / 8)); }
      const dew = Array.from({ length: 7 }, () => ({ s: 5 + Math.floor(rnd() * 4), k: rnd(), ph: rnd() * 6 }));
      return { side, mirror, strands, model: { sp, mid }, stage: 0, dew, x: mirror ? this.maxX : this.minX };
    }
    corner(side) { return { x: side === 'R' ? this.host.w : 0, y: this.TOP }; }
    setWeb(side, n) {   // the webs are remembered from one launch to the next
      this.webs[side].stage = n;
      try { localStorage.setItem(this.webKey, JSON.stringify({ L: this.webs.L.stage, R: this.webs.R.stage })); } catch (_) {}
    }

    // ---------- moves ----------
    leaveBed() { if (this.s.bedOut) this.s.bedOut = false; }
    walkTo(tx, v, next) { this.leaveBed(); const s = this.s; s.state = 'walk'; s.since = 0; s.targetX = tx; s.speed = v; s.onArrive = next; }
    jump(dir) {
      const s = this.s; this.leaveBed();
      if (!dir) dir = B.chance(0.5) ? -1 : 1;
      if ((dir > 0 && s.x > this.maxX - K.JUMP_MAX) || (dir < 0 && s.x < this.minX + K.JUMP_MAX)) dir = -dir;
      s.jx0 = s.x;
      s.targetX = B.clamp(s.x + dir * B.rnd(K.JUMP_MIN, K.JUMP_MAX), this.minX, this.maxX);
      s.jh = B.chance(K.JUMP_DEEP) ? B.rnd(120, Math.min(260, (this.host.floor - this.TOP) * 0.5)) : K.JUMP_H;
      s.jdur = 0.3 + Math.abs(s.targetX - s.x) / 700 + s.jh / 500;
      s.jt = 0; s.since = 0; s.state = 'jump';
      s.face = dir > 0 ? 0 : PI;
      this.play('spider.zip', 0.25, 1.2);
    }
    enter(name) {
      const s = this.s, h = this.host;
      s.state = name; s.since = 0;
      this.say('', 0);
      if (name !== 'sleep') this.leaveBed();
      switch (name) {
        case 'idle':
          s.tLeft = B.rnd(K.REST_MIN, K.REST_MAX); s.depth = 0; s.hop = 0; s.slipAt = -1;
          if (s.fxOn) s.fxOn = false;
          if (s.goal) { const g = s.goal; s.goal = null; s.goalDepth = g.d; s.prey = false; this.walkTo(g.x, K.RUN * 1.6, 'arrive'); }
          break;
        case 'arrive':
          if (s.goalDepth < 30) { this.enter('idle'); return; }
          this.enter('drop'); s.targetDepth = s.goalDepth; break;
        case 'sleep':
          s.tLeft = K.BED_SECS + B.rnd(K.SLEEP_MIN, K.SLEEP_MAX);
          s.bedFlip = s.face !== 0; s.bedStage = 0; s.bedScale = 0.5; s.bedOpacity = 0; s.blanket = 0; s.bedOut = true; break;
        case 'hunt':
          do { s.flyX = B.rnd(this.minX, this.maxX); } while (Math.abs(s.flyX - s.x) < 120 && this.maxX - this.minX > 300);
          s.prey = true; s.tLeft = 0.5; this.say('!', 0.5); this.play('spider.buzz', 0.2); break;
        case 'eat': s.tLeft = 2.2; this.say('nom', 2.2); this.play('spider.nom', 0.4); break;
        case 'bored': s.tLeft = 1.2; this.say('...', 1.2); break;
        case 'weave': {
          s.weaveSide = null;
          const order = s.x < (this.minX + this.maxX) / 2 ? ['L', 'R'] : ['R', 'L'];
          for (const sd of order) if (!s.weaveSide && this.webs[sd].stage < 5) s.weaveSide = sd;
          if (!s.weaveSide) { this.enter('idle'); return; }
          const wx = this.webs[s.weaveSide].x = s.weaveSide === 'R' ? this.maxX : this.minX;
          if (Math.abs(s.x - wx) > 1) { this.walkTo(wx, K.WALK, 'weave'); return; }
          s.weaveFrom = this.webs[s.weaveSide].stage; break;
        }
        case 'drop': if (!(s.depth > 0)) s.om = (B.chance(0.5) ? 1 : -1) * B.rnd(0.5, 1.1); s.targetDepth = B.rnd(0.2, 0.55) * (h.floor - this.TOP); this.play('spider.zip', 0.2, 0.8); break;
        case 'dangle': s.tLeft = B.rnd(K.HANG_MIN, K.HANG_MAX); s.moveLeft = B.rnd(1.5, 3); break;
        case 'climb': s.targetDepth = 0; s.speed = K.CLIMB; break;
        case 'fall':
          if (!s.fxOn) { this.enter('idle'); return; }
          s.fallV = 0; this.say('!', 0.6);
          if (s.fresh) s.fresh = false;
          else { s.again = true; s.ft = 0; s.landed = -1; s.calm = 0; s.contact = false; s.vx = B.rnd(-30, 30); s.spin = B.rnd(4.5, 7.5) * (B.chance(0.5) ? -1 : 1); }
          break;
        case 'stunned': if (s.noNet) { s.tLeft = 2; this.say('* *', 2); } else { s.tLeft = 1; this.say('ouf', 1); } break;
      }
    }
    pick() {
      const r = Math.random(), s = this.s;
      if (this.weaveSoon) { this.weaveSoon = false; if (B.can(this, 'web')) { this.enter('weave'); return; } }
      const a = K.CHANCE_JUMP, b = a + K.CHANCE_SLEEP, c = b + K.CHANCE_HUNT, d = c + K.CHANCE_BORED, e = d + K.CHANCE_WEAVE;
      if (r < a && B.can(this, 'jump')) this.jump(0);
      else if (r >= a && r < b && B.can(this, 'sleep')) this.enter('sleep');
      else if (r >= b && r < c && B.can(this, 'hunt')) this.enter('hunt');
      else if (r >= c && r < d && B.can(this, 'thread')) this.enter('bored');
      else if (r >= d && r < e && B.can(this, 'web')) this.enter('weave');
      else {
        let tx, tries = 0;
        do { const side = B.chance(0.5) ? -1 : 1; tx = B.clamp(s.x + side * B.rnd(120, 450), this.minX, this.maxX); } while (Math.abs(tx - s.x) <= 60 && ++tries < 20);
        this.walkTo(tx, B.chance(0.3) ? K.RUN * B.rnd(0.55, 0.8) : K.WALK * B.rnd(1, 2), 'idle');   // a stroll, often a quick scuttle
      }
    }
    poke(fromLeft, feed) {
      const s = this.s;
      if (feed && s.depth === 0 && s.state !== 'jump') { this.enter('hunt'); return; }
      s.prey = false; s.pulse = -0.2;
      if (s.depth > 0) { this.enter('climb'); s.speed = K.RUN; }
      else if (B.chance(0.5)) this.jump(fromLeft ? 1 : -1);   // one time in two it leaps away
      else {   // the other time it runs off, away from the click
        const dir = fromLeft ? 1 : -1, tx = B.clamp(s.x + dir * B.rnd(160, 380), this.minX, this.maxX);
        this.walkTo(Math.abs(tx - s.x) > 60 ? tx : B.clamp(s.x - dir * B.rnd(160, 380), this.minX, this.maxX), K.RUN, 'idle');
      }
      this.say('!', 0.6);
    }

    // ---------- the fall and the net (spider.ps1: Cut, PenNow, FxStep) ----------
    penNow() {
      const s = this.s, u = B.clamp((s.x + this.H - s.netX) / (2 * K.NW) + 0.5, 0.2, 0.8);
      return [this.TOP + this.H + s.depth + 0.25 * this.SIZE - (this.GROUND - K.RIM + K.SAG[0] * 4 * u * (1 - u)), u];
    }
    cut(atY) {
      const s = this.s;
      if (!(s.depth > 0 && (s.state === 'drop' || s.state === 'dangle' || s.state === 'climb'))) return;
      const ax = s.x + this.H, cxNow = s.cx, cyNow = s.cy;   // where the swing has carried it
      if (atY < 0) atY = cyNow * 0.55;
      const f = B.clamp((atY - this.TOP) / (cyNow - this.TOP), 0.15, 0.9);
      s.barX = ax; s.cutX = ax + (cxNow - ax) * f; s.cutY = this.TOP + (cyNow - this.TOP) * f;
      s.lower = Math.min(90, (cyNow - this.TOP) * (1 - f));
      s.vx = Math.cos(s.th) * (s.depth + this.H) * s.om + B.rnd(-35, 35);   // it leaves with the speed of the swing
      s.x = cxNow - this.H; s.depth = Math.max(1, cyNow - this.TOP - this.H);
      s.spin = B.rnd(4.5, 7.5) * (B.chance(0.5) ? -1 : 1);
      s.netX = B.clamp(cxNow + s.vx * 0.35, K.NW + 30, this.host.w - K.NW - 30);
      s.air = Math.sqrt((2 * Math.max(60, this.GROUND - K.RIM + K.SAG[0] - 0.25 * this.SIZE - cyNow)) / 1800);
      s.ft = 0; s.age = 0; s.again = false; s.r = 0; s.n = 0; s.nv = 0; s.contact = false; s.landed = -1; s.calm = 0;
      s.h1 = s.h2 = s.h3 = false;
      s.x = B.clamp(cxNow - this.H, this.minX, this.maxX);
      s.fxOn = true; s.fresh = true;
      s.noNet = B.chance(0.5);
      this.play('spider.snap', 0.5);
      this.enter('fall');
      s.slipAt = B.chance(0.6) ? this.FLOORD * 0.5 : -1;
    }
    fxStep(dt) {   // everything drawn around the fall: the two ends of the cut thread, the two strands, the net
      const s = this.s, H = this.H, SZ = this.SIZE;
      s.age += dt;
      const age = s.age, air = s.air, HANG = 0.14;
      const hx = s.x + H, hy = this.TOP + H + s.depth;
      const s0 = HANG + 0.1 * air, s1 = HANG + 0.4 * air, o1 = HANG + 0.85 * air;
      const L = (this.fx.lines = []);
      if (!s.again) {
        const e = age / 0.22;
        if (e < 1) {   // the upper end of the cut thread whips back up
          const px = s.cutX + (s.barX - s.cutX) * e * e, py = this.TOP + (s.cutY - this.TOP) * (1 - e * e);
          L.push({ c: 'red', a: 0.75, pts: [[s.barX, this.TOP], [(s.barX + px) / 2 + 12 * Math.sin(e * PI), (this.TOP + py) / 2], [px, py]] });
        }
        const fadeT = Math.min(0.9, HANG + air);
        if (age < fadeT) {   // the lower end goes down with it, flapping, and fades
          const pts = []; for (let k = 0; k <= 5; k++) pts.push([hx + 6 * Math.sin(s.clock * 16 + k * 1.2) * k / 5, hy - H * 0.4 - (k * s.lower) / 5]);
          L.push({ c: 'red', a: 0.75 * (1 - age / fadeT), pts });
        }
        if (!s.noNet) {   // two strands shot at the ground; where they hit, the net springs open
          s.r = age < s1 ? 0 : back(Math.min(1, (age - s1) / (o1 - s1)));
          if (age >= s0 && age < o1 + 0.25) {
            const p = Math.min(1, (age - s0) / (s1 - s0)), op = age > o1 ? 0.9 * (1 - (age - o1) / 0.25) : 0.9;
            for (const side of [-1, 1]) {
              const fx0 = hx + side * 0.15 * SZ, fy0 = hy + 0.2 * SZ, tx = s.netX + side * K.NW * s.r, ty = this.GROUND - K.RIM * s.r;
              L.push({ c: 'silk', a: op, pts: [[fx0, fy0], [fx0 + (tx - fx0) * p, fy0 + (ty - fy0) * p]] });
            }
          }
        }
      }
      // the net follows it while it sits in it, and trembles on its own once it has left
      let [pen, u] = this.penNow();
      if (s.state !== 'fall') {
        if (pen > 0) { s.n = pen; s.nv = 0; }
        else for (let q = 0; q < 4; q++) { s.nv += ((-900 * s.n - 13 * s.nv) * dt) / 4; s.n += (s.nv * dt) / 4; }
      }
      if (Math.abs(s.n) < 1) u = s.lastU || 0.5;
      s.lastU = u;
      if (s.r > 0.002) {
        const r = s.r, n = s.n, rows = [];
        for (let i = 0; i < 4; i++) {
          const pts = [];
          for (let j = 0; j <= 12; j++) {
            const t = j / 12, tent = t < u ? t / u : (1 - t) / (1 - u);
            let y = this.GROUND - (K.RIM - K.SAG[i] * 4 * t * (1 - t) - n * tent) * r;
            if (y > this.GROUND - 1) y = this.GROUND - 1;
            pts.push([s.netX + (2 * t - 1) * K.NW * r, y]);
          }
          rows.push(pts); L.push({ c: 'silk', a: 0.95, pts });
        }
        for (const side of [-1, 1]) L.push({ c: 'silk', a: 0.95, pts: [[s.netX + side * (K.NW + 26) * r, this.GROUND], [s.netX + side * K.NW * r, this.GROUND - K.RIM * r], [s.netX + side * (K.NW - 20) * r, this.GROUND]] });
        const m1 = [], m2 = [];
        for (let j = 0; j <= 12; j++) { const a = j % 2 === 0 ? rows[0] : rows[3], b = j % 2 === 0 ? rows[3] : rows[0]; m1.push(a[j]); m2.push(b[j]); }
        L.push({ c: 'silk', a: 0.8, pts: m1 }, { c: 'silk', a: 0.8, pts: m2 });
      }
    }

    // ---------- a torn web: a cloth of knots and links, falling ----------
    tear(side, px, py) {
      const w = this.webs[side]; if (w.stage < 1) return;
      const c = this.corner(side), m = w.model, R = this.WEB_R;
      if (px < 0) { px = c.x + (w.mirror ? -R * 0.4 : R * 0.4); py = this.TOP + R * 0.4; }
      const nodes = [], mk = (pt, pin) => { nodes.push({ x: c.x + pt.x, y: c.y + pt.y, vx: 0, vy: 0, pin, rel: 0, ox: 0, oy: 0 }); return nodes.length - 1; };
      const hub = mk(m.sp[0][0], true), seqs = [], ids = {};
      for (let i = 0; i <= 4; i++) { const seq = [hub]; for (let k = 1; k <= 5; k++) seq.push(mk(m.sp[i][k], i === 0 || i === 4)); ids[i] = seq; seqs.push(seq); }
      for (let ring = 1; ring <= w.stage - 1; ring++) { const seq = []; for (let i = 0; i <= 4; i++) { seq.push(ids[i][ring]); if (i < 4) seq.push(mk(m.mid[ring - 1][i], false)); } seqs.push(seq); }
      const links = [], pieces = [];
      for (const seq of seqs) {
        let piece = [seq[0]];
        for (let j = 0; j < seq.length - 1; j++) {
          const na = nodes[seq[j]], nb = nodes[seq[j + 1]];
          const dx = (na.x + nb.x) / 2 - px, dy = (na.y + nb.y) / 2 - py;
          if (dx * dx + dy * dy < 484) { if (piece.length > 1) pieces.push(piece); piece = [seq[j + 1]]; }
          else { links.push([na, nb, Math.hypot(na.x - nb.x, na.y - nb.y)]); piece.push(seq[j + 1]); }
        }
        if (piece.length > 1) pieces.push(piece);
      }
      let last = null, lastD = -1;
      for (const nd of nodes) {
        const dx = nd.x - px, dy = nd.y - py, d = Math.hypot(dx, dy);
        if (nd.pin) { nd.rel = 0.05 + d / 260; if (d > lastD) { last = nd; lastD = d; } }
        else if (d < 60) { const k = (60 - d) / 60; nd.vx += (dx / (d + 1)) * 160 * k; nd.vy += (dy / (d + 1)) * 160 * k + 90 * k; }
      }
      last.rel += 0.55;
      this.tears.push({ nodes, links, pieces, age: 0, gone: last.rel, wall: c.x, side: w.mirror ? -1 : 1 });
      this.play('spider.snap', 0.35, 1.3);
    }
    tearStep(tr, dt) {
      tr.age += dt;
      const now = tr.age, nodes = tr.nodes;
      for (let q = 0; q < 2; q++) {
        const hs = dt / 2, drag = 1 - Math.min(1, 2.2 * hs), out = now > tr.gone ? 150 * tr.side : 0;
        for (const nd of nodes) {
          if (nd.pin && now >= nd.rel) nd.pin = false;
          if (!nd.pin) {
            nd.vx = (nd.vx + (out + 45 * Math.sin(now * 6 + nd.y * 0.06)) * hs) * drag;
            nd.vy = (nd.vy + 700 * hs) * drag;
            nd.ox = nd.x; nd.oy = nd.y; nd.x += nd.vx * hs; nd.y += nd.vy * hs;
          }
        }
        for (let it = 0; it < 4; it++) for (const [na, nb, L0] of tr.links) {
          const dx = nb.x - na.x, dy = nb.y - na.y, d = Math.hypot(dx, dy);
          if (d > L0) { const wa = na.pin ? 0 : 1, wb = nb.pin ? 0 : 1; if (wa + wb > 0) { const k = (d - L0) / d / (wa + wb); na.x += dx * k * wa; na.y += dy * k * wa; nb.x -= dx * k * wb; nb.y -= dy * k * wb; } }
        }
        for (const nd of nodes) if (!nd.pin) { if ((nd.x - tr.wall) * tr.side < 0) nd.x = tr.wall; nd.vx = (nd.x - nd.ox) / hs; nd.vy = (nd.y - nd.oy) / hs; }
      }
      tr.alpha = Math.max(0, 1 - Math.max(0, (now - tr.gone - 0.25) / 0.8));
      return tr.alpha > 0;
    }
    clean(side, px, py) {
      const s = this.s;
      this.tear(side, px, py); this.setWeb(side, 0);
      if (s.state === 'weave' && s.weaveSide === side) { this.enter('climb'); s.speed = K.RUN; this.say('!', 0.8); }
      else if (s.state === 'idle' || s.state === 'walk') { this.walkTo(this.webs[side].x, K.RUN, 'idle'); s.pulse = -0.2; this.say('grr', 1.5); }
      else if (s.state !== 'sleep') this.say('!', 0.8);
    }
    comeTo(px, py) {
      const s = this.s;
      s.goal = { x: B.clamp(px - this.H, this.minX, this.maxX), d: B.clamp(py - this.TOP - this.H, 0, (this.host.floor - this.TOP) * 0.72) };
      if (s.depth > 0) { this.enter('climb'); s.speed = K.RUN * 1.6; } else this.enter('idle');
      s.pulse = -0.2; this.say('!', 0.6);
    }

    // ---------- input ----------
    onMe(p) { const s = this.s; return Math.abs(p.x - s.cx) < this.H + 4 && Math.abs(p.y - s.cy) < this.H + 4; }
    threadHit(p) {
      const s = this.s;
      if (!(s.depth > 0 && !s.fxOn && (s.state === 'drop' || s.state === 'dangle' || s.state === 'climb') && p.y < s.cy - this.H)) return false;
      const ax = s.x + this.H, vx = s.cx - ax, vy = s.cy - this.TOP;
      const t = B.clamp(((p.x - ax) * vx + (p.y - this.TOP) * vy) / (vx * vx + vy * vy + 0.001), 0, 1);
      const dx = p.x - (ax + t * vx), dy = p.y - (this.TOP + t * vy);
      return dx * dx + dy * dy < 144;
    }
    webHit(p) {
      for (const side of ['L', 'R']) { const w = this.webs[side], c = this.corner(side), dx = p.x - c.x, dy = p.y - c.y; if (w.stage > 0 && dx * dx + dy * dy < this.WEB_R * this.WEB_R && dy > 0) return side; }
      return null;
    }
    down(p, e) { if (this.onMe(p)) this.poke(p.x < this.s.cx, e.altKey || e.button === 1 || e.ctrlKey); }
    // a left click anywhere on the screen (not on the spider): it still does its normal job underneath
    globalClick(p, count) {
      if (this.onMe(p)) return;
      if (count >= 3) { if (B.can(this, 'come')) this.comeTo(p.x, p.y); return; }
      if (this.threadHit(p)) { this.cut(p.y); return; }
      const side = this.webHit(p); if (side) this.clean(side, p.x, p.y);
    }
    rightClick(p) { if (this.onMe(p)) this.host.quit && this.host.quit(); }
    hits() {
      const s = this.s, H = this.H;
      return [{ x: s.cx - H - 4, y: s.cy - H - 4, w: 2 * H + 8, h: 2 * H + 8 }];   // only the spider takes clicks
    }

    // ---------- one frame ----------
    step(dt) {
      const s = this.s, h = this.host, H = this.H;
      s.clock += dt; s.since += dt; s.tLeft -= dt; s.bubbleLeft -= dt; s.petCool -= dt;
      if (s.bubbleLeft <= 0) s.bubble = '';
      this.mw.step(h.mouse, dt);
      let moving = false, direct = false;
      this.tears = this.tears.filter((tr) => this.tearStep(tr, dt));
      // petting
      const m = h.mouse;
      if (m.inside && this.onMe(m) && this.mw.speed < 45 && (s.state === 'idle' || s.state === 'dangle' || s.state === 'walk')) {
        s.pet += dt;
        if (s.pet > 0.5 && s.petCool <= 0) { s.petCool = 1.8; s.pulse = 0.12; this.play('spider.purr', 0.4); this.fl.add({ kind: 'heart', x: s.cx + 10, y: s.cy - 14, vy: -26, sway: 12, size: 10, color: RED }); if (s.state === 'idle') s.tLeft = Math.max(s.tLeft, 1.5); }
      } else s.pet = Math.max(0, s.pet - dt * 2);

      switch (s.state) {
        case 'idle': if (s.tLeft <= 0 && s.pet <= 0) this.pick(); break;
        case 'walk': {
          const d = s.targetX - s.x, ease = Math.min(1, Math.min(0.25 + s.since * 3, 0.25 + Math.abs(d) / 40)), step = s.speed * dt * ease;
          s.face = d > 0 ? 0 : PI; moving = true;
          if (Math.abs(d) <= step) { s.x = s.targetX; this.enter(s.onArrive); }
          else { s.x += d > 0 ? step : -step; s.gait += step * 0.22; }
          break;
        }
        case 'jump':
          s.jt += dt / s.jdur; moving = true;
          if (s.jt >= 1) { s.x = s.targetX; s.hop = 0; s.pulse = -0.25; this.play('spider.tick', 0.4); if (B.chance(K.JUMP_AGAIN)) this.jump(0); else this.enter('idle'); }
          else { s.x = s.jx0 + (s.targetX - s.jx0) * s.jt; s.hop = Math.sin(PI * s.jt); }
          break;
        case 'sleep': {
          if (s.since < K.BED_TURN) {   // turns round on the spot, like a dog, while the bed grows under it
            const k = s.since / K.BED_TURN;
            moving = true; s.gait += dt * 9;
            s.heading = s.face + 2 * PI * (1 - Math.pow(1 - k, 3)); direct = true;
            s.bedOpacity = Math.min(1, k * 2); s.bedScale = 0.5 + 0.5 * back(k);
          } else if (s.since < K.BED_SECS) {
            if (s.bedStage < 1) { s.bedStage = 1; s.bedOpacity = 1; s.bedScale = 1; s.heading = s.face; }
            const k = (s.since - K.BED_TURN - K.BED_LIE) / K.BED_COVER;
            if (k > 0) { s.blanket = Math.min(1, k * 2.5); s.blX = -Math.pow(1 - k, 3) * 0.8 * this.SIZE; }
          } else {
            if (s.bedStage < 2) { s.bedStage = 2; s.blanket = 1; s.blX = 0; }
            s.blY = 1 + 0.045 * Math.sin(s.clock * 2.2);   // it breathes
            this.say(['z', 'zZ', 'zZz'][Math.floor(s.clock * 1.2) % 3], 1);
          }
          if (s.tLeft <= 0) this.enter('idle');
          break;
        }
        case 'weave': {
          moving = true; s.gait += dt * 9;
          const n = Math.floor(Math.min(5, s.weaveFrom + Math.floor((s.since + 1) / 2)));
          if (n !== this.webs[s.weaveSide].stage) { this.setWeb(s.weaveSide, n); this.play('spider.zip', 0.12, 1.5); }
          s.depth = this.WEB_R * 0.8 * Math.abs(Math.sin((PI * s.since) / 2));
          if (s.since >= 2 * (5 - s.weaveFrom)) this.enter('idle');
          break;
        }
        case 'hunt':
          if (s.tLeft <= 0) { const dir = s.flyX > s.x ? 1 : -1; this.walkTo(B.clamp(s.flyX + 8 - H - dir * this.SIZE * 0.3, this.minX, this.maxX), K.RUN, 'eat'); }
          break;
        case 'eat':
          s.chew = Math.floor(s.clock * 8) % 2 ? 0.03 : -0.02;
          if (s.tLeft < 1.8 && s.prey) s.prey = false;
          if (s.tLeft < 0.8 && s.bubble !== '♥') this.say('♥', 1);
          if (s.tLeft <= 0) { s.chew = 0; if (B.chance(0.4)) this.enter('sleep'); else this.enter('idle'); }
          break;
        case 'bored': if (s.tLeft <= 0) this.enter('drop'); break;
        case 'fall': {
          s.ft += dt; moving = true;
          const g = !s.again && s.ft < 0.14 ? 250 : 1800;
          let pen = 0;
          const floorD = this.GROUND - 0.3 * this.SIZE - (this.TOP + H);
          for (let q = 0; q < 4; q++) {
            const hs = dt / 4;
            pen = this.penNow()[0];
            if (pen > 0 && s.r >= 0.99) {   // in the net: it gives, pushes back, soaks up some of the fall
              if (!s.contact) { s.contact = true; if (s.landed < 0) s.landed = s.ft; s.pulse = -0.22; this.play('spider.boing', 0.35, B.rnd(0.9, 1.1)); }
              s.fallV += (g - 420 * pen - 10 * s.fallV) * hs;
            } else {
              s.contact = false;
              s.fallV = Math.min(1350, s.fallV + g * hs);
              s.nv += (-900 * s.n - 13 * s.nv) * hs; s.n += s.nv * hs;
            }
            s.depth += s.fallV * hs;
            if (s.contact) { pen = this.penNow()[0]; if (pen > 60) { s.depth -= pen - 60; s.fallV = -Math.abs(s.fallV) * 0.3; pen = 60; } s.n = pen; s.nv = s.fallV; }
            if (s.depth >= floorD) {   // no net: the floor. A hard hit, one small bounce, it stays down
              s.depth = floorD;
              if (s.fallV > 220) { s.fallV = -s.fallV * 0.28; s.pulse = -0.4; s.spin *= 0.35; this.play('spider.thud', 0.5); }
              else { s.fallV = 0; s.vx = 0; this.enter('stunned'); break; }
            }
          }
          if (s.state !== 'fall') break;
          if (s.contact) {
            s.vx = (s.vx + (s.netX - H - s.x) * 30 * dt) * (1 - Math.min(1, 6 * dt));
            s.spin *= 1 - Math.min(1, 5 * dt);
            s.heading += B.wrapAngle(-PI / 2 - s.heading) * Math.min(1, 3 * dt);
          } else s.vx *= 1 - Math.min(1, 1.5 * dt);
          s.x = B.clamp(s.x + s.vx * dt, this.minX, this.maxX);
          s.heading += s.spin * dt; direct = true;
          if (s.contact && Math.abs(s.fallV) < 30 && Math.abs(pen - 1800 / 420) < 4) s.calm += dt; else s.calm = 0;
          if (s.calm > 0.25 || (s.landed >= 0 && s.ft - s.landed > 3)) this.enter('stunned');
          break;
        }
        case 'stunned': if (s.tLeft <= 0) { s.sway = 0; this.enter('climb'); s.speed = K.RUN * 1.6; } break;
        default: {   // drop, dangle, climb: on the thread
          let v = s.state === 'drop' ? K.FALL : s.state === 'climb' ? s.speed : 80;
          if (s.state === 'climb' && s.fxOn) v = s.speed * (0.55 + 0.75 * Math.abs(Math.sin(s.since * 9)));   // no thread: it scrambles up in bursts
          const d = s.targetDepth - s.depth, step = v * dt;
          if (Math.abs(d) <= step) { s.depth = s.targetDepth; if (s.state === 'drop') this.enter('dangle'); else if (s.state === 'climb') this.enter('idle'); }
          else {
            s.depth += d > 0 ? step : -step; s.gait += step * 0.2; moving = true;
            if (s.state === 'climb' && s.slipAt > 0 && s.depth <= s.slipAt) { s.slipAt = -1; this.enter('fall'); }
          }
          if (s.state === 'dangle') {
            s.moveLeft -= dt;
            if (s.moveLeft <= 0) { s.moveLeft = B.rnd(1.5, 3); s.targetDepth = B.clamp(s.depth + B.rnd(-110, 110), 60, (h.floor - this.TOP) * 0.7); }
            if (s.tLeft <= 0 && s.pet <= 0) this.enter('climb');
          }
        }
      }

      // where its centre is, and which way it looks
      let cx = s.x + H, cy = this.TOP + H + s.depth + s.hop * s.jh, want = s.face;
      s.threadTo = null;
      if (s.state === 'weave') want = Math.sin(PI * s.since) < 0 ? -PI / 2 : PI / 2;
      else if (s.state === 'fall') want = s.heading;
      else if (s.state === 'stunned') want = s.noNet && s.tLeft > 0.5 ? s.heading : -PI / 2;
      else if (s.depth > 0) {
        // a real pendulum on its thread: it travels on an arc, slower the longer the thread. While it dangles it
        // pumps the swing with its body for a few seconds, then lets it die down; a fast mouse close by pushes it.
        s.sway += dt;
        const ax = cx, L = s.depth + H;
        if (s.state === 'dangle') { s.pump -= dt; if (s.pump <= 0) { s.pump = B.rnd(6, 12); s.pumping = B.rnd(1.8, 3.2); } }
        if (s.pumping > 0) { s.pumping -= dt; s.om += (s.om >= 0 ? 1 : -1) * 1.7 * dt; }
        const mv = Math.hypot(m.x - s.mlx, m.y - s.mly) / Math.max(dt, 0.001);
        if (m.inside && mv > 700 && Math.hypot(m.x - s.cx, m.y - s.cy) < 90) s.om += Math.sign(m.x - s.mlx || 1) * 2.4 * dt * 8;
        s.om += (-(900 / L) * Math.sin(s.th) - 0.32 * s.om) * dt;
        s.th += s.om * dt;
        if (Math.abs(s.th) > 1.15) { s.th = 1.15 * Math.sign(s.th); s.om *= -0.4; }
        cx = ax + Math.sin(s.th) * L; cy = this.TOP + Math.cos(s.th) * L + s.hop * s.jh;
        if (cx < H || cx > h.w - H) { cx = B.clamp(cx, H, h.w - H); s.om *= -0.5; }
        const along = Math.atan2(cy - this.TOP, cx - ax);
        want = s.state === 'climb' ? along + PI : along;
        if (!s.fxOn) s.threadTo = { ax, x: cx, y: cy };
      } else if (s.state === 'idle') {   // watches the pointer when it comes near
        if (m.inside) {
          const dx = m.x - cx, dy = m.y - cy, far = Math.hypot(dx, dy);
          if (far > H && far < 280) want = Math.atan2(dy, dx);
          if (far < 70 && s.clock > s.curiousAt && s.pet <= 0) { s.curiousAt = s.clock + 8; s.pulse = -0.15; this.say('?', 0.9); }
        }
      }
      if (!(s.depth > 0)) { s.th = 0; s.om = 0; }
      s.mlx = m.x; s.mly = m.y;
      s.cx = cx; s.cy = cy; s.moving = moving;
      if (!direct) s.heading = B.angleApproach(s.heading, want, 12, dt);
      if (s.fxOn) this.fxStep(dt); else this.fx.lines = [];
      // blinking and fidgeting
      if (!moving && Math.random() < dt * 3.75) s.gait += 0.8 * dt * 6;
      s.blinkIn -= dt; if (s.blinkIn <= 0) { s.blinkIn = B.rnd(2.5, 6); s.blinkLeft = 0.13; }
      s.blinkLeft -= dt;
      if (s.pulse !== 0) { s.pulse *= 1 - Math.min(1, 9 * dt); if (Math.abs(s.pulse) < 0.01) s.pulse = 0; }
      this.fl.step(dt);
    }

    // ---------- drawing ----------
    draw(ctx) {
      const s = this.s, H = this.H, SZ = this.SIZE;
      // webs
      for (const side of ['L', 'R']) this.drawWeb(ctx, side);
      for (const tr of this.tears) {
        ctx.save(); ctx.globalAlpha = tr.alpha; ctx.strokeStyle = SILK; ctx.lineWidth = 1;
        for (const pc of tr.pieces) { ctx.beginPath(); pc.forEach((id, i) => { const n = tr.nodes[id]; i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y); }); ctx.stroke(); }
        ctx.restore();
      }
      // the fall: cut thread ends, strands, net
      for (const l of this.fx.lines) {
        ctx.save(); ctx.globalAlpha = l.a; ctx.strokeStyle = l.c === 'red' ? RED : SILK; ctx.lineWidth = 1; ctx.lineJoin = 'round';
        ctx.beginPath(); l.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
      }
      // its thread, red, with a little shine
      if (s.threadTo) {
        const t = s.threadTo;
        ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = RED; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(t.ax, this.TOP); ctx.lineTo(t.x, t.y); ctx.stroke();
        const g = (s.clock * 0.6) % 1, gx = t.ax + (t.x - t.ax) * g, gy = this.TOP + (t.y - this.TOP) * g;
        ctx.globalAlpha = 0.6; B.fillCircle(ctx, gx, gy, 1.1, '#fff');
        ctx.restore();
      }
      // the fly it hunts, buzzing on the spot
      if (s.prey) this.drawFly(ctx, s.flyX + 8 + B.rnd(-1.5, 1.5), this.TOP + H - 8 + 8 + B.rnd(-1.5, 1.5));
      // bed under it
      if (s.bedOut) this.drawBed(ctx, false);
      this.drawSpider(ctx);
      if (s.bedOut && s.blanket > 0) this.drawBed(ctx, true);
      // its word
      if (s.bubble) {
        let bx = s.cx + SZ * 0.5 + 4 + 14 > this.host.w - 10 ? s.cx - SZ * 0.5 - 18 : s.cx + SZ * 0.5 + 14;
        if (s.state === 'sleep') bx = s.bedFlip ? s.cx - SZ * 0.75 - 14 : s.cx + SZ * 0.75 + 14;
        ctx.save(); ctx.font = `700 13px ${B.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineJoin = 'round';
        const y = s.cy - H + 2;
        ctx.strokeText(s.bubble, bx, y); ctx.fillStyle = RED; ctx.fillText(s.bubble, bx, y); ctx.restore();
      }
      this.fl.draw(ctx);
    }

    drawWeb(ctx, side) {
      const w = this.webs[side]; if (w.stage < 1) return;
      const c = this.corner(side);
      ctx.save(); ctx.translate(c.x, c.y); ctx.strokeStyle = SILK; ctx.lineWidth = 1; ctx.lineJoin = 'round';
      w.strands.forEach((pts, i) => {
        if (!(i < 5 || w.stage >= i - 3)) return;
        ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
      });
      // dew drops on the rings that are there, catching the light
      for (const d of w.dew) {
        if (d.s - 3 > w.stage || d.s >= w.strands.length) continue;
        const pts = w.strands[d.s], i = Math.floor(d.k * (pts.length - 1)), a = pts[i], b = pts[i + 1], p = B.vlerp(a, b, 0.5);
        const glint = 0.5 + 0.5 * Math.sin(this.s.clock * 2 + d.ph);
        B.fillCircle(ctx, p.x, p.y + 0.8, 1.4, 'rgba(200,225,240,0.8)');
        B.fillCircle(ctx, p.x - 0.4, p.y + 0.4, 0.55, `rgba(255,255,255,${0.5 + 0.5 * glint})`);
      }
      ctx.restore();
    }

    drawFly(ctx, x, y) {
      const flap = Math.sin(this.s.clock * 90);
      ctx.fillStyle = `rgba(220,220,225,${0.7 + 0.2 * flap})`;
      B.fillCircle(ctx, x - 2.5, y - 2, 2.2, ctx.fillStyle); B.fillCircle(ctx, x + 2.5, y - 2, 2.2, ctx.fillStyle);
      B.fillCircle(ctx, x, y + 0.5, 2.5, 'rgba(0,0,0,0.9)');
      B.fillCircle(ctx, x + 1.2, y - 0.4, 0.7, '#7a1a14');
    }

    drawBed(ctx, top) {   // seen from above like the spider, head of the bed where its head is
      const s = this.s, SZ = this.SIZE, f = s.bedFlip ? -1 : 1;
      ctx.save(); ctx.translate(s.cx, s.cy);
      if (!top) {
        ctx.globalAlpha = s.bedOpacity; ctx.scale(f * s.bedScale, s.bedScale);
        const rr = (x0, y0, x1, y1, r, fill, stroke) => {
          ctx.beginPath(); ctx.roundRect(x0 * SZ, y0 * SZ, (x1 - x0) * SZ, (y1 - y0) * SZ, r * SZ);
          if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
        };
        ctx.strokeStyle = SILK; ctx.lineWidth = 1;
        for (const t of [[-0.9, -0.3, -1.22, -0.48], [-0.9, 0.3, -1.22, 0.48], [0.58, -0.3, 0.9, -0.48], [0.58, 0.3, 0.9, 0.48], [0.38, -0.2, 0.38, 0.2]]) { ctx.beginPath(); ctx.moveTo(t[0] * SZ, t[1] * SZ); ctx.lineTo(t[2] * SZ, t[3] * SZ); ctx.stroke(); }
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.15)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
        rr(-1, -0.43, 0.68, 0.43, 0.3, '#f7f7f7', '#808080'); ctx.restore();
        rr(-0.86, -0.31, 0.54, 0.31, 0.22, null, '#cccccc');
        rr(-0.72, -0.19, 0.4, 0.19, 0.14, null, '#dbdbdb');
        rr(-0.1, -0.31, 0.5, 0.31, 0.15, B.lin(ctx, 0, -0.31 * SZ, 0, 0.31 * SZ, [[0, '#ffffff'], [1, '#ececec']]), '#808080');
      } else {
        ctx.globalAlpha = s.blanket; ctx.scale(f, s.blY); ctx.translate(s.blX * f, 0);
        ctx.beginPath(); ctx.roundRect(-0.96 * SZ, -0.39 * SZ, 0.91 * SZ, 0.78 * SZ, 0.16 * SZ);
        ctx.fillStyle = B.lin(ctx, -0.96 * SZ, 0, 0, 0, [[0, '#fff2e6'], [1, '#fff8f0']]); ctx.fill(); ctx.strokeStyle = '#808080'; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = RED; ctx.lineWidth = 1.5;
        for (const sx of [-0.66, -0.78]) { ctx.beginPath(); ctx.moveTo(sx * SZ, -0.38 * SZ); ctx.lineTo(sx * SZ, 0.38 * SZ); ctx.stroke(); }
        ctx.strokeStyle = '#cccccc'; ctx.lineWidth = 1; B.ellipse(ctx, -0.21 * SZ, 0, 0.21 * SZ, 0.2 * SZ); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(-0.18 * SZ, -0.39 * SZ, 0.13 * SZ, 0.78 * SZ, 0.06 * SZ); ctx.fillStyle = '#e0e0e0'; ctx.fill(); ctx.strokeStyle = '#808080'; ctx.stroke();
      }
      ctx.restore();
    }

    // the spider, seen from above, nose along +x; its legs step in turn (neighbours and opposites alternate)
    drawSpider(ctx) {
      const s = this.s, SZ = this.SIZE, u = SZ / 22;
      const sleeping = s.state === 'sleep' && s.since >= K.BED_TURN, k0 = sleeping ? Math.min(2, Math.floor((s.since - K.BED_TURN) / (K.BED_LIE / 3))) : -1;
      const fallen = s.state === 'fall', stunned = s.state === 'stunned';
      let tuck = 0, eyes = true, wild = null;
      if (sleeping) { tuck = [0.35, 0.7, 1][k0]; eyes = k0 < 2; }
      else if (fallen) { if (s.contact && s.n > 22) tuck = 0.35; else wild = s.clock * 14 / 6 * TAU / 6 * 6; }
      else if (stunned) { if (s.noNet && s.tLeft > 0.5) { tuck = Math.floor(s.clock * 6) % 5 === 0 ? 0.35 : 0.7; } else eyes = Math.floor(s.clock * 5) % 3 !== 0; }
      if (s.blinkLeft > 0 && !sleeping) eyes = false;
      if (s.pet > 0.4) eyes = false;
      const scale = (1 + (0.35 * s.hop * K.JUMP_H) / s.jh) * (1 + s.pulse);
      const P = (px, py) => ({ x: px * SZ, y: py * SZ });
      // shadow: it stays on the screen while the spider comes closer in a jump
      B.contactShadow(ctx, s.cx + 2 + s.hop * 6, s.cy + 3 + s.hop * 10, SZ * 0.42 * (1 - 0.3 * s.hop), SZ * 0.3 * (1 - 0.3 * s.hop), 0.18 * (1 - 0.5 * s.hop));
      ctx.save(); ctx.translate(s.cx, s.cy); ctx.rotate(s.heading); ctx.scale(scale, scale);
      const reach = 0.47 * (1 - 0.5 * tuck), chew = s.chew;
      // legs: thick thigh, thin shin, darker joints and tips
      for (const side of [1, -1]) {
        for (let i = 1; i <= 4; i++) {
          const b = LEG[i - 1];
          let foot = side * b + 0.22 * Math.sin(s.gait + i * PI) * (1 - tuck), knee = side * (b - 0.2);
          if (wild !== null) { foot = side * (b + 0.38 * Math.sin(s.clock * 14 + i * 1.9 + side * 0.7)); knee = side * (b - 0.2 + 0.3 * Math.sin(s.clock * 14 + i * 1.3 + side)); }
          const hip = P(0.04, side * 0.05), kp = P(reach * 0.62 * Math.cos(knee), reach * 0.62 * Math.sin(knee)), fp = P(reach * Math.cos(foot), reach * Math.sin(foot));
          // lift the knee a little: a hint of the joint seen from above
          B.taper(ctx, [hip, B.vlerp(hip, kp, 0.5), kp], 2.3 * u, 1.7 * u, REDD);
          B.taper(ctx, [hip, B.vlerp(hip, kp, 0.5), kp], 1.9 * u, 1.35 * u, RED);
          B.taper(ctx, [kp, B.vlerp(kp, fp, 0.5), fp], 1.45 * u, 0.7 * u, REDD);
          B.taper(ctx, [kp, B.vlerp(kp, fp, 0.5), fp], 1.15 * u, 0.55 * u, RED);
          B.fillCircle(ctx, kp.x, kp.y, 0.9 * u, MARK);
          B.fillCircle(ctx, fp.x, fp.y, 0.55 * u, '#6e0000');
        }
        // the two feelers by the mouth
        const a = P(0.16 + chew, side * 0.05), bb = P(0.26 + chew, side * 0.03);
        B.taper(ctx, [a, bb], 1.4 * u, 1.1 * u, RED);
        B.fillCircle(ctx, bb.x, bb.y, 0.75 * u, MARK);
      }
      // abdomen: glossy red, a white rim, two marks, a glint
      const ab = P(-0.19, 0);
      ctx.save(); ctx.shadowColor = 'rgba(80,0,0,0.25)'; ctx.shadowBlur = 2 * u; ctx.shadowOffsetY = 0.6 * u;
      B.ellipse(ctx, ab.x, ab.y, SZ * 0.21, SZ * 0.18); ctx.fillStyle = B.rad(ctx, ab.x - SZ * 0.06, ab.y - SZ * 0.06, SZ * 0.02, SZ * 0.24, [[0, REDL], [0.45, RED], [1, '#c40000']]); ctx.fill();
      ctx.restore();
      ctx.lineWidth = 1.2 * u; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; B.ellipse(ctx, ab.x, ab.y, SZ * 0.21, SZ * 0.18); ctx.stroke();
      B.fillCircle(ctx, ...Object.values(P(-0.25, 0)), SZ * 0.05, MARK);
      B.fillCircle(ctx, ...Object.values(P(-0.13, 0)), SZ * 0.035, MARK);
      B.fillEllipse(ctx, P(-0.25, -0.085).x, P(-0.25, -0.085).y, SZ * 0.045, SZ * 0.028, 'rgba(255,255,255,0.55)', 0.4);
      // head
      const hd = P(0.1 + chew, 0);
      B.circle(ctx, hd.x, hd.y, SZ * 0.115); ctx.fillStyle = B.rad(ctx, hd.x - SZ * 0.03, hd.y - SZ * 0.04, SZ * 0.01, SZ * 0.14, [[0, REDL], [0.5, RED], [1, '#c80000']]); ctx.fill();
      // eyes: white, pupils looking where it goes (or at the mouse when it watches it)
      for (const side of [1, -1]) {
        const e = P(0.17 + chew, side * 0.055);
        if (eyes) {
          const er = (wild !== null ? 0.06 : 0.045) * SZ;
          B.fillCircle(ctx, e.x, e.y, er, 'rgba(255,255,255,0.95)');
          B.fillCircle(ctx, e.x + 0.015 * SZ, e.y, 0.02 * SZ, '#000');
          B.fillCircle(ctx, e.x + 0.005 * SZ, e.y - 0.012 * SZ, 0.008 * SZ, 'rgba(255,255,255,0.9)');
        } else {
          ctx.strokeStyle = '#8c0000'; ctx.lineWidth = u; ctx.lineCap = 'round';
          const a = P(0.17 + chew, side * 0.03), b = P(0.17 + chew, side * 0.08);
          ctx.beginPath(); ctx.moveTo(a.x, a.y);
          if (s.pet > 0.4) ctx.quadraticCurveTo(a.x + 0.04 * SZ, (a.y + b.y) / 2, b.x, b.y); else ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  B.Spider = Spider;
})();
