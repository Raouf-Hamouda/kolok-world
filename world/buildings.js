// KOLOK WORLD buildings: cottage, bread oven and well, built piece by piece.
// Every tile, plank and stone is its own 3D shape with its own ink line: no stretched pictures.
// Pieces of one colour are merged into one mesh, and all ink lines into one, to stay light to draw.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function makeBuildings(kit) {
  const { toon, inkFine, inkHull } = kit;
  let seed = 41;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const pick = (l) => l[Math.floor(rnd(0, l.length))];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const STONES = [0xc9c3b2, 0xb2ac9c, 0x9d978a, 0xd8d1bd];
  const TILES = [0xd9533b, 0xc4432f, 0xe2674a, 0xb83a2b];
  const PLANK = [0xf1dfb8, 0xe6cf9f, 0xf6e8c8];
  const WOOD = [0xa8743f, 0x8f5f31, 0xb9854c];
  const DARK = 0x5a3a22, IRON = 0x3b3a3d;

  // ---------- a batch collects pieces and turns them into a few meshes ----------
  function batch() {
    const fills = new Map(), inks = { fine: [], bold: [] };
    function add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], matrix = null, ink = 'fine' } = {}) {
      const m = matrix || new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1));
      const g = (geo.index ? geo.toNonIndexed() : geo.clone());
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.clearGroups(); g.applyMatrix4(m);
      if (!fills.has(color)) fills.set(color, []);
      fills.get(color).push(g);
      if (ink) {
        let h = geo.clone(); for (const k of Object.keys(h.attributes)) if (k !== 'position') h.deleteAttribute(k);
        h = mergeVertices(h, 1e-3); h.computeVertexNormals(); h.applyMatrix4(m); inks[ink].push(h.toNonIndexed());
      }
    }
    function build() {
      const group = new THREE.Group();
      for (const [color, list] of fills) group.add(new THREE.Mesh(mergeGeometries(list), toon(color)));
      if (inks.fine.length) group.add(new THREE.Mesh(mergeGeometries(inks.fine), inkFine));
      if (inks.bold.length) group.add(new THREE.Mesh(mergeGeometries(inks.bold), inkHull));
      for (const m of group.children) m.frustumCulled = false;   // the planet's curve moves pieces after the view test
      return group;
    }
    return { add, build };
  }

  // ---------- shapes ----------
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
  // a hewn stone: a box with its corners pulled in and its faces uneven
  function stone(w, h, d, rough = 0.07) {
    const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), p = g.attributes.position, moved = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
      if (!moved.has(key)) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const edges = (Math.abs(x) > w / 2 - 1e-3) + (Math.abs(y) > h / 2 - 1e-3) + (Math.abs(z) > d / 2 - 1e-3);
        const k = edges === 3 ? 0.84 : edges === 2 ? 0.93 : 1;
        moved.set(key, [x * k * (1 + rnd(-rough, rough)), y * k * (1 + rnd(-rough, rough)), z * k * (1 + rnd(-rough, rough))]);
      }
      p.setXYZ(i, ...moved.get(key));
    }
    g.computeVertexNormals(); return g;
  }
  function extrude(draw, depth) { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g; }
  // one roof tile: square above, rounded below
  const tile = (w, h) => extrude((s) => { s.moveTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, w * 0.4); s.quadraticCurveTo(w / 2, 0, 0, 0); s.quadraticCurveTo(-w / 2, 0, -w / 2, w * 0.4); }, 0.055);

  // rows of tiles on one slope, from the eave up to the ridge; the ridge runs along z
  function slope(b, side, halfW, rise, eaveY, depth, tileW = 0.38) {
    const angle = Math.atan2(rise, halfW), len = Math.hypot(halfW, rise);
    const up = V(-side * Math.cos(angle), Math.sin(angle), 0), normal = V(side * Math.sin(angle), Math.cos(angle), 0);
    const across = new THREE.Vector3().crossVectors(up, normal);
    const basis = new THREE.Matrix4().makeBasis(across, up, normal);
    const eave = V(side * halfW, eaveY, 0);
    // the wooden deck under the tiles
    const deck = new THREE.Matrix4().copy(basis).setPosition(eave.clone().addScaledVector(up, len / 2));
    b.add(box(depth, len, 0.1), DARK, { matrix: deck, ink: 'bold' });
    const step = 0.36, rows = Math.ceil(len / step), cols = Math.round(depth / tileW), w = depth / cols;
    for (let r = 0; r < rows; r++) {
      const shift = r % 2 ? w / 2 : 0;
      for (let c = 0; c < cols + (r % 2 ? -1 : 0); c++) {
        const z = -depth / 2 + w * (c + 0.5) + shift;
        const pos = eave.clone().addScaledVector(up, r * step - 0.08 + rnd(-0.015, 0.015)).addScaledVector(normal, 0.12);
        pos.z += z;
        const m = new THREE.Matrix4().copy(basis).setPosition(pos).multiply(new THREE.Matrix4().makeRotationX(-0.1));
        b.add(tile(w * 0.97, Math.min(0.52, len - r * step + 0.1)), pick(TILES), { matrix: m });
      }
    }
    // a beam under the eave and rafter ends
    b.add(box(0.14, 0.14, depth), DARK, { at: [side * (halfW - 0.06), eaveY - 0.04, 0] });
    for (let z = -depth / 2 + 0.3; z < depth / 2; z += 0.62) b.add(box(0.3, 0.12, 0.12), WOOD[1], { at: [side * (halfW - 0.2), eaveY - 0.12, z] });
  }
  function ridge(b, y, depth) { for (let z = -depth / 2 + 0.2; z < depth / 2; z += 0.38) b.add(cyl(0.15, 0.17, 0.42, 9).rotateX(Math.PI / 2), pick(TILES), { at: [0, y, z] }); }

  function flowers(b, x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const fx = x + (i - (n - 1) / 2) * 0.16, fy = y + rnd(0.02, 0.14), col = pick([0xff7aa2, 0xffd166, 0xffffff, 0xc77dff]);
      for (let k = 0; k < 5; k++) { const a = k * 1.2566; b.add(new THREE.SphereGeometry(0.048, 7, 5).scale(1, 1, 0.6), col, { at: [fx + Math.cos(a) * 0.055, fy + Math.sin(a) * 0.055, z] }); }
      b.add(new THREE.SphereGeometry(0.04, 7, 5), 0xf2a62c, { at: [fx, fy, z + 0.035], ink: null });
      for (const d of [-1, 1]) b.add(new THREE.SphereGeometry(0.08, 7, 5).scale(1, 0.5, 0.35), 0x4a9150, { at: [fx + d * 0.07, y - 0.06, z - 0.02], rot: [0, 0, d * 0.7] });
    }
  }

  // a window on a wall facing +z: frame, glass bars, shutters, sill and flower box
  function windowUnit(b, glow, x, y, z) {
    glow.add(box(0.8, 0.8, 0.06), 0xffd98a, { at: [x, y, z], ink: null });
    for (const dy of [-0.44, 0.44]) b.add(box(1.02, 0.12, 0.16), WOOD[1], { at: [x, y + dy, z + 0.03] });
    for (const dx of [-0.45, 0.45]) b.add(box(0.12, 0.88, 0.14), WOOD[1], { at: [x + dx, y, z + 0.03] });
    b.add(box(0.06, 0.8, 0.08), DARK, { at: [x, y, z + 0.06] }); b.add(box(0.8, 0.06, 0.08), DARK, { at: [x, y, z + 0.06] });
    for (const side of [-1, 1]) {
      const sx = x + side * 0.72;
      for (let i = 0; i < 3; i++) b.add(box(0.12, 0.92, 0.08), pick([0x4f8f8a, 0x437d79, 0x5a9c96]), { at: [sx + (i - 1) * 0.125, y, z + 0.05] });
      for (const dy of [-0.28, 0.28]) b.add(box(0.4, 0.08, 0.05), 0x35635f, { at: [sx, y + dy, z + 0.11] });
      b.add(new THREE.SphereGeometry(0.025, 6, 4), IRON, { at: [sx - side * 0.15, y + 0.28, z + 0.15] });
    }
    b.add(box(1.18, 0.09, 0.3), WOOD[2], { at: [x, y - 0.53, z + 0.12] });
    b.add(box(1.04, 0.24, 0.26), WOOD[0], { at: [x, y - 0.72, z + 0.14] });
    for (const dx of [-0.4, 0.4]) b.add(box(0.07, 0.24, 0.02), IRON, { at: [x + dx, y - 0.72, z + 0.28] });
    flowers(b, x, y - 0.52, z + 0.28, 6);
  }

  function door(b, x, z) {
    // five boards with an arched head
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * 0.22, head = 1.78 + Math.cos((i - 2) / 2.6 * 1.3) * 0.28;
      b.add(box(0.215, head, 0.12), WOOD[i % 3], { at: [x + dx, 0.3 + head / 2, z] });
    }
    for (const y of [0.75, 1.75]) { b.add(box(0.82, 0.09, 0.04), IRON, { at: [x - 0.1, y, z + 0.08] }); for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(0.025, 6, 4), 0x77757a, { at: [x - 0.45 + i * 0.17, y, z + 0.11], ink: null }); }
    b.add(new THREE.TorusGeometry(0.085, 0.022, 6, 14), IRON, { at: [x + 0.34, 1.28, z + 0.09] });
    // stone arch around it
    for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; b.add(stone(0.3, 0.25, 0.26), pick(STONES), { at: [x - Math.cos(a) * 0.71, 1.82 + Math.sin(a) * 0.52, z + 0.02], rot: [0, 0, Math.PI / 2 - a] }); }
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) b.add(stone(i % 2 ? 0.26 : 0.34, 0.3, 0.26), pick(STONES), { at: [x + side * 0.72, 0.3 + i * 0.31, z + 0.02] });
    for (let i = 0; i < 4; i++) b.add(stone(0.44, 0.17, 0.62), pick(STONES), { at: [x - 0.66 + i * 0.44, 0.09, z + 0.42] });
    for (let i = 0; i < 3; i++) b.add(stone(0.46, 0.1, 0.4), pick(STONES), { at: [x - 0.46 + i * 0.46, 0.05, z + 0.92] });
  }

  function chimney(b, x, z, y0, y1) {
    const rows = Math.round((y1 - y0) / 0.22), h = (y1 - y0) / rows;
    b.add(box(0.6, y1 - y0, 0.6), 0x6f6a60, { at: [x, (y0 + y1) / 2, z], ink: null });
    for (let r = 0; r < rows; r++) {
      const y = y0 + h * (r + 0.5), odd = r % 2;
      for (let i = 0; i < 2; i++) {
        const o = -0.19 + i * 0.38 + (odd ? 0.05 : -0.05);
        for (const s of [-1, 1]) {
          b.add(stone(0.37, h * 0.95, 0.15), pick(STONES), { at: [x + o, y, z + s * 0.32] });
          b.add(stone(0.15, h * 0.95, 0.37), pick(STONES), { at: [x + s * 0.32, y, z - o] });
        }
      }
    }
    b.add(stone(0.98, 0.16, 0.98, 0.03), STONES[2], { at: [x, y1 + 0.08, z], ink: 'bold' });
    b.add(cyl(0.17, 0.22, 0.34, 12), 0xc46a3c, { at: [x, y1 + 0.33, z] });
    b.add(new THREE.TorusGeometry(0.18, 0.045, 6, 16).rotateX(Math.PI / 2), 0xa9542c, { at: [x, y1 + 0.5, z] });
  }

  // ---------- the cottage ----------
  function cottage() {
    const b = batch(), glow = batch();
    b.add(box(4.8, 3.0, 3.4), 0xcdb891, { at: [0, 1.7, 0], ink: null });
    // stone footing, two courses
    for (let r = 0; r < 2; r++) {
      for (let x = -2.3 + r * 0.2; x <= 2.35; x += 0.46) for (const s of [-1, 1]) b.add(stone(0.45, 0.24, 0.28), pick(STONES), { at: [x, 0.12 + r * 0.23, s * 1.76] });
      for (let z = -1.5 + r * 0.2; z <= 1.55; z += 0.46) for (const s of [-1, 1]) b.add(stone(0.28, 0.24, 0.45), pick(STONES), { at: [s * 2.46, 0.12 + r * 0.23, z] });
    }
    // plank walls with nail heads
    for (let i = 0; i < 9; i++) {
      const y = 0.64 + i * 0.3;
      for (const s of [-1, 1]) {
        const cut = rnd(-1.2, 1.2);
        for (const [x0, x1] of [[-2.45, cut], [cut, 2.45]]) {
          b.add(box(x1 - x0 - 0.02, 0.285, 0.1), pick(PLANK), { at: [(x0 + x1) / 2, y, s * 1.74] });
          for (const nx of [x0 + 0.1, x1 - 0.1]) b.add(box(0.045, 0.045, 0.03), DARK, { at: [nx, y, s * 1.8], ink: null });
        }
        b.add(box(0.1, 0.285, 3.4), pick(PLANK), { at: [s * 2.44, y, 0] });
      }
    }
    // timber frame
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(0.24, 2.9, 0.24), WOOD[1], { at: [sx * 2.46, 1.85, sz * 1.76], ink: 'bold' });
    for (const s of [-1, 1]) { b.add(box(5.2, 0.18, 0.16), WOOD[0], { at: [0, 3.24, s * 1.82], ink: 'bold' }); b.add(box(0.16, 0.18, 3.7), WOOD[0], { at: [s * 2.52, 3.24, 0], ink: 'bold' }); }
    // gables: upright boards, a round attic window, carved barge boards
    for (const s of [-1, 1]) {
      for (let x = -2.5; x <= 2.51; x += 0.25) { const h = Math.max(0.12, 2.0 * (1 - Math.abs(x) / 2.85)); b.add(box(0.235, h, 0.1), pick(PLANK), { at: [x, 3.32 + h / 2, s * 1.72] }); }
      glow.add(cyl(0.33, 0.33, 0.06, 20).rotateX(Math.PI / 2), 0xffd98a, { at: [0, 4.12, s * 1.79], ink: null });
      b.add(new THREE.TorusGeometry(0.37, 0.085, 8, 22), WOOD[1], { at: [0, 4.12, s * 1.82] });
      b.add(box(0.05, 0.68, 0.05), DARK, { at: [0, 4.12, s * 1.84] }); b.add(box(0.68, 0.05, 0.05), DARK, { at: [0, 4.12, s * 1.84] });
      for (const side of [-1, 1]) {
        const a = Math.atan2(2.1, 2.9);
        b.add(box(3.7, 0.2, 0.14), WOOD[0], { at: [side * 1.42, 4.3, s * 2.17], rot: [0, 0, -side * a], ink: 'bold' });
        for (let u = 0.12; u < 0.95; u += 0.14) b.add(new THREE.SphereGeometry(0.08, 8, 6), WOOD[2], { at: [side * 2.9 * (1 - u), 3.08 + 2.1 * u, s * 2.17] });
      }
      b.add(box(0.12, 0.6, 0.12), WOOD[1], { at: [0, 5.52, s * 2.17] }); b.add(new THREE.SphereGeometry(0.12, 10, 8), 0xf2c94c, { at: [0, 5.86, s * 2.17] });
    }
    for (const side of [-1, 1]) slope(b, side, 2.92, 2.12, 3.22, 4.3);
    ridge(b, 5.44, 4.3);
    chimney(b, 1.4, -0.7, 3.8, 5.5);
    door(b, 0, 1.84);
    for (const x of [-1.62, 1.62]) windowUnit(b, glow, x, 2.05, 1.8);
    // a lantern by the door and ivy climbing one corner
    b.add(box(0.28, 0.04, 0.04), IRON, { at: [0.99, 2.55, 1.95] }); b.add(box(0.16, 0.2, 0.16), 0xffd36b, { at: [0.99, 2.38, 2.02] }); b.add(cyl(0.02, 0.15, 0.1, 4), IRON, { at: [0.99, 2.52, 2.02] });
    for (let i = 0; i < 90; i++) {
      const u = i / 90, x = -2.46 + Math.sin(u * 17) * 0.22 + rnd(-0.1, 0.18) * (1 - u), y = 0.4 + u * 2.7;
      b.add(new THREE.SphereGeometry(rnd(0.07, 0.12), 7, 5).scale(1, 0.75, 0.35), pick([0x4a9150, 0x2f6b45, 0x73b957]), { at: [x, y, 1.9 + rnd(0, 0.06)], rot: [0, 0, rnd(-1, 1)] });
    }
    const g = b.build(); g.add(glow.build()); return g;
  }

  // ---------- the bread oven ----------
  function oven() {
    const b = batch(), fire = batch();
    // round plinth in two courses and a slab on top
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const a = (i + r * 0.5) / 16 * 6.283; b.add(stone(0.42, 0.25, 0.32), pick(STONES), { at: [Math.sin(a) * 1.04, 0.13 + r * 0.25, Math.cos(a) * 1.04], rot: [0, a, 0] }); }
    b.add(cyl(1.0, 1.0, 0.5, 20), 0x6f6a60, { at: [0, 0.25, 0], ink: null });
    b.add(cyl(1.22, 1.18, 0.14, 22), STONES[3], { at: [0, 0.57, 0], ink: 'bold' });
    // dome of fitted stones, leaving the mouth open at the front
    const R = 0.96, base = 0.64;
    b.add(new THREE.SphereGeometry(R - 0.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x7a746a, { at: [0, base, 0], ink: null });
    for (let r = 0; r < 5; r++) {
      const lat = (r + 0.5) / 5 * 1.38, ringR = Math.cos(lat) * R, y = base + Math.sin(lat) * R, n = Math.max(5, Math.round(ringR * 6.283 / 0.36));
      for (let i = 0; i < n; i++) {
        const a = (i + (r % 2) * 0.5) / n * 6.283;
        if (r < 3 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.56) continue;
        const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, y, ringR)).multiply(new THREE.Matrix4().makeRotationX(-lat));
        b.add(stone(ringR * 6.283 / n * 0.95, 0.28, 0.2), pick(STONES), { matrix: m });
      }
    }
    b.add(stone(0.5, 0.2, 0.5), STONES[2], { at: [0, base + R + 0.02, 0] });
    // the mouth: dark hollow, brick arch, sill
    b.add(extrude((s) => { s.moveTo(-0.42, 0); s.lineTo(0.42, 0); s.lineTo(0.42, 0.28); s.absarc(0, 0.28, 0.42, 0, Math.PI, false); }, 0.1), 0x1d120c, { at: [0, base, 0.86] });
    for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; b.add(stone(0.2, 0.23, 0.26), pick([0xc46a3c, 0xb25a30, 0xd27a48]), { at: [-Math.cos(a) * 0.52, base + 0.28 + Math.sin(a) * 0.52, 0.93], rot: [0, 0, Math.PI / 2 - a] }); }
    for (const s of [-1, 1]) b.add(stone(0.23, 0.28, 0.26), 0xb25a30, { at: [s * 0.52, base + 0.14, 0.93] });
    b.add(stone(1.4, 0.12, 0.4, 0.03), STONES[3], { at: [0, base - 0.01, 1.06] });
    // embers and flames
    for (let i = 0; i < 9; i++) b.add(stone(0.13, 0.09, 0.11, 0.2), pick([0xe2551f, 0xf08a24, 0x5a2a18]), { at: [rnd(-0.28, 0.28), base + 0.07, 0.94 + rnd(0, 0.06)] });
    for (const [x, h, w, col] of [[-0.14, 0.34, 0.1, 0xf08a24], [0.03, 0.46, 0.13, 0xf08a24], [0.18, 0.28, 0.09, 0xf08a24], [0.03, 0.26, 0.07, 0xffd166]]) fire.add(extrude((s) => { s.moveTo(-w, 0); s.quadraticCurveTo(-w * 1.1, h * 0.5, 0, h); s.quadraticCurveTo(w * 0.2, h * 0.5, w, h * 0.55); s.quadraticCurveTo(w * 1.2, h * 0.2, w, 0); }, 0.03), col, { at: [x, 0, col === 0xffd166 ? 0.04 : 0] });
    // flue, firewood stacked by the side, the baker's peel and loaves
    for (let r = 0; r < 4; r++) b.add(cyl(0.2, 0.22, 0.18, 8), pick(STONES), { at: [0.35, 1.58 + r * 0.18, -0.35], rot: [0, r * 0.4, 0] });
    b.add(cyl(0.27, 0.27, 0.09, 10), STONES[2], { at: [0.35, 2.3, -0.35] });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const at = [-1.56 + i * 0.27 + r * 0.135, 0.14 + r * 0.23, 0.2]; b.add(cyl(0.13, 0.13, 0.8, 10).rotateX(Math.PI / 2), 0x7a5232, { at }); b.add(cyl(0.105, 0.105, 0.82, 10).rotateX(Math.PI / 2), 0xe2c08a, { at, ink: null }); }
    b.add(cyl(0.035, 0.035, 1.6, 7), WOOD[2], { at: [1.36, 0.82, 0.42], rot: [0.12, 0, 0.2] }); b.add(box(0.36, 0.42, 0.05), WOOD[2], { at: [1.17, 1.72, 0.52], rot: [0.12, 0, 0.2] });
    for (let i = 0; i < 3; i++) { const x = -0.45 + i * 0.4; b.add(new THREE.SphereGeometry(0.16, 12, 8).scale(1.15, 0.62, 0.8), 0xd99a4e, { at: [x, base + 0.13, 1.18] }); for (let k = -1; k <= 1; k++) b.add(box(0.03, 0.03, 0.16), 0xf2d29a, { at: [x + k * 0.07, base + 0.23, 1.18], rot: [0, 0.5, 0], ink: null }); }
    const g = b.build(), flame = fire.build(); flame.position.set(0, base + 0.07, 0.95); g.add(flame); g.userData.flame = flame; return g;
  }

  // ---------- the well ----------
  function well() {
    const b = batch();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const a = (i + (r % 2) * 0.5) / 14 * 6.283; b.add(stone(0.44, 0.25, 0.26), pick(STONES), { at: [Math.sin(a) * 0.98, 0.13 + r * 0.25, Math.cos(a) * 0.98], rot: [0, a, 0] }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(stone(0.55, 0.13, 0.38, 0.03), STONES[3], { at: [Math.sin(a) * 0.99, 1.06, Math.cos(a) * 0.99], rot: [0, a, 0] }); }
    b.add(cyl(0.82, 0.82, 0.04, 24), 0x1f4f63, { at: [0, 0.82, 0], ink: null });
    for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.18 + i * 0.2, 0.012, 4, 30).rotateX(Math.PI / 2), 0x7fc0d0, { at: [0.08, 0.85, 0.05], ink: null });
    for (const s of [-1, 1]) {
      b.add(box(0.18, 2.3, 0.18), WOOD[1], { at: [s * 1.12, 1.15, 0], ink: 'bold' });
      b.add(box(0.13, 0.75, 0.13), WOOD[0], { at: [s * 0.93, 1.98, 0], rot: [0, 0, s * 0.75] });
      for (const y of [0.35, 1.9]) b.add(box(0.2, 0.07, 0.2), IRON, { at: [s * 1.12, y, 0] });
    }
    b.add(cyl(0.11, 0.11, 2.2, 10).rotateZ(Math.PI / 2), WOOD[0], { at: [0, 1.72, 0] });
    for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(0.125, 0.026, 6, 14).rotateY(Math.PI / 2), 0xd9bd7e, { at: [-0.2 + i * 0.052, 1.72, 0] });
    b.add(box(0.06, 0.34, 0.06), IRON, { at: [1.28, 1.58, 0] }); b.add(box(0.22, 0.06, 0.06), IRON, { at: [1.37, 1.43, 0] });
    for (const s of [-1, 1]) slope(b, s, 1.5, 0.92, 2.22, 1.7, 0.34);
    ridge(b, 3.24, 1.7);
    for (const s of [-1, 1]) {
      for (let x = -1.2; x <= 1.21; x += 0.24) { const h = Math.max(0.08, 0.84 * (1 - Math.abs(x) / 1.45)); b.add(box(0.22, h, 0.07), pick(WOOD), { at: [x, 2.26 + h / 2, s * 0.68] }); }
      b.add(box(2.5, 0.13, 0.13), WOOD[1], { at: [0, 2.2, s * 0.74] });
    }
    const rest = b.build();
    // the bucket on its rope swings, so it is its own group
    const k = batch();
    k.add(cyl(0.018, 0.018, 0.5, 6), 0xd9bd7e, { at: [0, -0.25, 0] });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.add(box(0.145, 0.34, 0.05), WOOD[i % 3], { at: [Math.sin(a) * 0.2, -0.78, Math.cos(a) * 0.2], rot: [0, a, 0] }); }
    for (const y of [-0.68, -0.89]) k.add(new THREE.TorusGeometry(0.235, 0.022, 6, 22).rotateX(Math.PI / 2), IRON, { at: [0, y, 0] });
    k.add(new THREE.TorusGeometry(0.21, 0.018, 6, 18, Math.PI), IRON, { at: [0, -0.61, 0] });
    const bucket = k.build(); bucket.position.set(0.05, 1.7, 0.18); rest.add(bucket); rest.userData.bucket = bucket;
    return rest;
  }

  return { cottage, oven, well, tools: { batch, stone, box, cyl, rnd, pick, extrude, WOOD, STONES, DARK, IRON } };
}
