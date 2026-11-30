// KOLOK WORLD farmyard objects, built piece by piece like the buildings.
// Each function returns a group standing on y = 0.
import * as THREE from 'three';

export function makeYard({ batch, stone, box, cyl, rnd, pick, extrude, WOOD, STONES, DARK, IRON }) {
  const BARK = [0x7a5232, 0x6b4429, 0x8a5f3a], END = 0xe2c08a, RING = 0xa77b45, ROPE = 0xd9bd7e, STRAW = [0xe8c45a, 0xd6ac45, 0xf2d57a, 0xc4983a];
  const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  const torus = (r, t, n = 22) => new THREE.TorusGeometry(r, t, 6, n).rotateX(Math.PI / 2);

  // a log lying along z: bark, ridges, two cut ends with rings and a split
  function logPiece(b, x, y, z, r, len, ry = 0) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    const put = (geo, color, local, opt = {}) => b.add(geo, color, { matrix: m.clone().multiply(local), ...opt });
    const T = (a, c, d) => new THREE.Matrix4().makeTranslation(a, c, d);
    put(cyl(r, r, len, 14).rotateX(Math.PI / 2), pick(BARK), T(0, 0, 0));
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + rnd(-0.15, 0.15), l = len * rnd(0.35, 0.8); put(box(0.035, 0.03, l), DARK, T(Math.cos(a) * r, Math.sin(a) * r, rnd(-1, 1) * (len - l) / 2), { ink: null }); }
    for (const s of [-1, 1]) {
      put(cyl(r * 0.83, r * 0.83, 0.03, 16).rotateX(Math.PI / 2), END, T(0, 0, s * (len / 2 + 0.008)));
      for (const k of [0.58, 0.34, 0.13]) put(new THREE.TorusGeometry(r * k, 0.008, 4, 18), RING, T(rnd(-0.01, 0.01), rnd(-0.01, 0.01), s * (len / 2 + 0.028)), { ink: null });
      put(box(r * 0.62, 0.016, 0.012), DARK, T(r * 0.4, 0, s * (len / 2 + 0.03)).multiply(new THREE.Matrix4().makeRotationZ(rnd(-0.3, 0.3))), { ink: null });
    }
  }
  function logs() {
    const b = batch();
    for (const [x, y, len] of [[-0.62, 0.3, 1.8], [0.02, 0.3, 1.9], [0.66, 0.3, 1.75], [-0.3, 0.82, 1.7], [0.34, 0.82, 1.85], [0.02, 1.34, 1.6]]) logPiece(b, x, y, rnd(-0.08, 0.08), 0.31, len);
    for (const s of [-1, 1]) b.add(box(0.12, 0.62, 0.14), WOOD[1], { at: [s * 1.04, 0.31, 0.35], rot: [0, 0, s * 0.12] });
    return b.build();
  }

  // barrel: bellied staves, three iron hoops with rivets, a plank lid and a tap
  function barrel() {
    const b = batch(), n = 16, rows = 5, H = 1.05;
    const radius = (u) => 0.38 + Math.sin(u * Math.PI) * 0.12;
    for (let i = 0; i < n; i++) {
      const color = WOOD[i % 3];
      for (let r = 0; r < rows; r++) {
        const u = (r + 0.5) / rows, a = i / n * 6.283, R = radius(u), tilt = Math.atan((radius(u + 0.05) - radius(u - 0.05)) / (0.1 * H));
        const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, u * H, R)).multiply(new THREE.Matrix4().makeRotationX(tilt));
        b.add(box(6.283 * R / n * 0.94, H / rows * 1.04, 0.07), color, { matrix: m, ink: null });
      }
      const a = (i + 0.5) / n * 6.283;
      for (let r = 0; r < rows; r++) { const u = (r + 0.5) / rows, R = radius(u) + 0.03; b.add(box(0.016, H / rows * 1.05, 0.016), DARK, { at: [Math.sin(a) * R, u * H, Math.cos(a) * R], ink: null }); }
    }
    for (const u of [0.1, 0.5, 0.9]) { const R = radius(u) + 0.045; b.add(torus(R, 0.032, 28), IRON, { at: [0, u * H, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(ball(0.025, 6, 4), 0x8d8b90, { at: [Math.sin(a) * (R + 0.03), u * H, Math.cos(a) * (R + 0.03)], ink: null }); } }
    b.add(torus(0.37, 0.045), WOOD[1], { at: [0, H, 0] });
    for (let i = -2; i <= 2; i++) b.add(box(0.135, 0.05, 2 * Math.sqrt(0.13 - (i * 0.14) ** 2)), WOOD[(i + 3) % 3], { at: [i * 0.14, H - 0.02, 0] });
    b.add(cyl(0.06, 0.06, 0.08, 10), DARK, { at: [0.05, H + 0.02, 0.1] });
    b.add(cyl(0.035, 0.035, 0.2, 8).rotateX(Math.PI / 2), 0xc9973f, { at: [0, 0.3, 0.55] }); b.add(box(0.04, 0.1, 0.04), 0xc9973f, { at: [0, 0.37, 0.62] });
    return b.build();
  }

  // crate: slats, corner posts, diagonal braces, nails
  function crate(s = 1) {
    const b = batch(), W = 0.9 * s, t = W / 2;
    b.add(box(W * 0.86, W * 0.86, W * 0.86), DARK, { at: [0, t, 0], ink: null });
    for (let face = 0; face < 4; face++) {
      const m = new THREE.Matrix4().makeRotationY(face * Math.PI / 2);
      const put = (geo, color, x, y, z, rz = 0, ink = 'fine') => b.add(geo, color, { matrix: m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationZ(rz)), ink });
      for (let i = 0; i < 4; i++) put(box(W * 0.94, W * 0.215, 0.05), pick(WOOD), 0, W * (0.12 + i * 0.253), t - 0.04);
      for (const y of [0.07, 0.93]) put(box(W, W * 0.13, 0.07), WOOD[1], 0, W * y, t);
      for (const x of [-1, 1]) put(box(W * 0.13, W * 0.74, 0.07), WOOD[1], x * (t - W * 0.065), t, t);
      put(box(W * 1.02, W * 0.11, 0.05), WOOD[2], 0, t, t, face % 2 ? 0.74 : -0.74);
      for (const x of [-1, 1]) for (const y of [0.07, 0.93]) put(ball(0.022 * s, 6, 4), IRON, x * (t - W * 0.065), W * y, t + 0.045, 0, null);
    }
    for (let i = 0; i < 4; i++) b.add(box(W * 0.235, 0.06, W), WOOD[(i + 1) % 3], { at: [W * (i - 1.5) * 0.25, W, 0] });
    return b.build();
  }

  // cart: plank bed with side boards, spoked wheels, shafts and a load of vegetables
  function cart() {
    const b = batch();
    for (let i = 0; i < 6; i++) b.add(box(0.325, 0.07, 1.2), pick(WOOD), { at: [-0.83 + i * 0.332, 0.74, 0] });
    for (const s of [-1, 1]) {
      for (let r = 0; r < 2; r++) b.add(box(2.02, 0.17, 0.07), pick(WOOD), { at: [0, 0.89 + r * 0.2, s * 0.6] });
      for (const x of [-0.95, 0, 0.95]) { b.add(box(0.09, 0.55, 0.1), WOOD[1], { at: [x, 0.98, s * 0.65] }); b.add(ball(0.025, 6, 4), IRON, { at: [x, 1.09, s * 0.71], ink: null }); }
      for (let r = 0; r < 2; r++) b.add(box(0.07, 0.17, 1.14), pick(WOOD), { at: [s * 0.99, 0.89 + r * 0.2, 0] });
      b.add(box(1.5, 0.09, 0.09), WOOD[0], { at: [1.68, 0.66, s * 0.4], rot: [0, 0, -0.16] });
      // wheel
      const z = s * 0.77, cx = -0.15, cy = 0.46;
      b.add(new THREE.TorusGeometry(0.42, 0.065, 8, 26), WOOD[1], { at: [cx, cy, z] });
      b.add(new THREE.TorusGeometry(0.49, 0.022, 6, 28), IRON, { at: [cx, cy, z] });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(box(0.06, 0.37, 0.05), WOOD[2], { at: [cx - Math.sin(a) * 0.2, cy + Math.cos(a) * 0.2, z], rot: [0, 0, a] }); }
      b.add(cyl(0.11, 0.11, 0.18, 10).rotateX(Math.PI / 2), WOOD[1], { at: [cx, cy, z] }); b.add(ball(0.045), IRON, { at: [cx, cy, z + s * 0.11] });
    }
    b.add(cyl(0.05, 0.05, 1.6, 8).rotateX(Math.PI / 2), IRON, { at: [-0.15, 0.46, 0] });
    for (let i = 0; i < 6; i++) { // pumpkins in ribs
      const x = -0.66 + (i % 3) * 0.55, z = i < 3 ? -0.24 : 0.26, r = rnd(0.2, 0.25), col = pick([0xf08a24, 0xe5771c, 0xf59b35]);
      for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; b.add(ball(r * 0.62, 10, 8).scale(0.8, 1.15, 0.8), col, { at: [x + Math.cos(a) * r * 0.45, 0.96, z + Math.sin(a) * r * 0.45] }); }
      b.add(cyl(0.025, 0.04, 0.12, 6), 0x4a7a32, { at: [x, 0.96 + r * 0.8, z], rot: [0, 0, 0.3] });
    }
    return b.build();
  }

  // a stretch of fence along x: rough posts with caps, two uneven rails, pegs
  function fence(length) {
    const b = batch(), n = Math.max(1, Math.round(length / 1.35)), step = length / n;
    for (let i = 0; i <= n; i++) {
      const x = -length / 2 + i * step, h = rnd(0.98, 1.14), lean = rnd(-0.05, 0.05);
      b.add(stone(0.19, h, 0.19, 0.05), pick(WOOD), { at: [x, h / 2, 0], rot: [0, rnd(-0.2, 0.2), lean], ink: 'bold' });
      b.add(cyl(0.015, 0.14, 0.14, 4).rotateY(Math.PI / 4), WOOD[1], { at: [x - lean * h / 2, h + 0.06, 0], rot: [0, 0, lean] });
      b.add(box(0.025, h * 0.4, 0.02), DARK, { at: [x + 0.03, h * 0.42, 0.1], rot: [0, 0, lean], ink: null });
      for (const y of [0.42, 0.8]) b.add(ball(0.032, 6, 4), DARK, { at: [x, y, 0.15] });
      if (i < n) for (const y of [0.42, 0.8]) b.add(stone(step + 0.08, rnd(0.11, 0.14), 0.07, 0.04), pick(WOOD), { at: [x + step / 2, y + rnd(-0.025, 0.025), 0.095], rot: [0, 0, rnd(-0.035, 0.035)] });
    }
    return b.build();
  }

  // lamp post with a glazed lantern
  function lamp() {
    const b = batch();
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(stone(0.19, 0.14, 0.17), pick(STONES), { at: [Math.sin(a) * 0.18, 0.07, Math.cos(a) * 0.18], rot: [0, a, 0] }); }
    b.add(cyl(0.075, 0.105, 2.25, 8), WOOD[1], { at: [0, 1.15, 0], ink: 'bold' });
    for (const y of [0.35, 1.95]) b.add(torus(0.1, 0.025, 14), IRON, { at: [0, y, 0] });
    b.add(cyl(0.22, 0.13, 0.08, 4).rotateY(Math.PI / 4), IRON, { at: [0, 2.31, 0] });
    b.add(box(0.27, 0.36, 0.27), 0xffd36b, { at: [0, 2.53, 0], ink: null }); b.add(ball(0.07).scale(0.8, 1.4, 0.8), 0xfff3c4, { at: [0, 2.5, 0.14], ink: null });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.045, 0.4, 0.045), IRON, { at: [x * 0.14, 2.53, z * 0.14] });
    for (const z of [-0.14, 0.14]) { b.add(box(0.28, 0.025, 0.025), IRON, { at: [0, 2.53, z] }); b.add(box(0.025, 0.38, 0.025), IRON, { at: [0, 2.53, z] }); }
    b.add(cyl(0.03, 0.31, 0.24, 4).rotateY(Math.PI / 4), IRON, { at: [0, 2.85, 0] }); b.add(ball(0.055), 0xc9973f, { at: [0, 3.0, 0] });
    return b.build();
  }

  // signpost: two arrow boards with painted marks
  function signpost() {
    const b = batch();
    b.add(stone(0.19, 2.25, 0.19, 0.04), WOOD[1], { at: [0, 1.12, 0], ink: 'bold' });
    b.add(cyl(0.015, 0.15, 0.15, 4).rotateY(Math.PI / 4), DARK, { at: [0, 2.32, 0] });
    for (const [y, dir, tilt, col] of [[1.85, 1, 0.05, WOOD[2]], [1.35, -1, -0.07, WOOD[0]]]) {
      b.add(extrude((s) => { s.moveTo(-0.55, -0.17); s.lineTo(0.5, -0.17); s.lineTo(0.8, 0); s.lineTo(0.5, 0.17); s.lineTo(-0.55, 0.17); s.lineTo(-0.48, 0); }, 0.08), col, { at: [dir * 0.2, y, 0.13], rot: [0, dir < 0 ? Math.PI : 0, tilt * dir] });
      for (let i = 0; i < 5; i++) b.add(box(rnd(0.07, 0.12), 0.045, 0.02), DARK, { at: [dir * 0.2 - 0.34 + i * 0.16, y + rnd(-0.015, 0.015), 0.18], ink: null });
      for (const dx of [-0.05, 0.07]) b.add(ball(0.027, 6, 4), IRON, { at: [dx, y + 0.1, 0.18], ink: null });
    }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(cyl(0.004, 0.04, rnd(0.18, 0.3), 5), pick([0x4a9150, 0x73b957]), { at: [Math.sin(a) * 0.19, 0.11, Math.cos(a) * 0.19], rot: [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4] }); }
    return b.build();
  }

  // haystack: layers of loose straw over a core, tied with rope
  function haystack(s = 1) {
    const b = batch();
    const radius = (u) => (u < 0.5 ? 1.15 : 1.15 * Math.cos((u - 0.5) / 0.5 * 1.42)) * s, H = 2.2 * s;
    for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8; b.add(cyl(radius(Math.min(1, u + 0.07)) * 0.93, radius(Math.max(0, u - 0.07)) * 0.93, H / 8, 18), STRAW[1], { at: [0, u * H, 0], ink: null }); }
    for (let row = 0; row < 9; row++) {
      const u = (row + 0.6) / 9.4, R = radius(u), n = Math.max(7, Math.round(R * 34 / s));
      for (let i = 0; i < n; i++) {
        const a = (i + rnd(-0.3, 0.3) + (row % 2) * 0.5) / n * 6.283, len = rnd(0.28, 0.46) * s;
        const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, u * H, R)).multiply(new THREE.Matrix4().makeRotationX(-Math.max(0, u - 0.45) * 2)).multiply(new THREE.Matrix4().makeRotationZ(rnd(-0.28, 0.28)));
        b.add(cyl(0.012 * s, 0.05 * s, len, 4), pick(STRAW), { matrix: m });
      }
    }
    for (const u of [0.2, 0.52]) b.add(torus(radius(u) + 0.035, 0.035 * s, 36), 0x9a7430, { at: [0, u * H, 0] });
    for (let i = 0; i < 14; i++) b.add(cyl(0.006, 0.025 * s, rnd(0.25, 0.5) * s, 4), pick(STRAW), { at: [rnd(-0.12, 0.12) * s, H + 0.08 * s, rnd(-0.12, 0.12) * s], rot: [rnd(-0.7, 0.7), 0, rnd(-0.7, 0.7)] });
    return b.build();
  }

  // beehive: coiled straw rings on a stool, an entrance and bees' landing board
  function beehive() {
    const b = batch();
    for (const x of [-0.32, 0.32]) for (const z of [-0.28, 0.28]) b.add(box(0.09, 0.36, 0.09), WOOD[1], { at: [x, 0.18, z] });
    for (let i = 0; i < 3; i++) b.add(box(0.3, 0.08, 0.8), pick(WOOD), { at: [(i - 1) * 0.31, 0.4, 0] });
    for (let i = 0; i < 8; i++) { const u = i / 7.6, R = 0.42 * Math.cos(u * 1.28), y = 0.52 + i * 0.12; b.add(torus(Math.max(0.05, R - 0.07), 0.082, 26), STRAW[i % 2 ? 0 : 1], { at: [0, y, 0] }); b.add(cyl(Math.max(0.03, R - 0.09), Math.max(0.03, R - 0.09), 0.12, 14), STRAW[3], { at: [0, y, 0], ink: null }); }
    b.add(ball(0.09), STRAW[1], { at: [0, 1.49, 0] });
    b.add(extrude((s) => { s.moveTo(-0.1, 0); s.lineTo(0.1, 0); s.lineTo(0.1, 0.07); s.absarc(0, 0.07, 0.1, 0, Math.PI, false); }, 0.06), 0x24160d, { at: [0, 0.48, 0.43] });
    b.add(box(0.34, 0.035, 0.16), WOOD[2], { at: [0, 0.465, 0.5] });
    return b.build();
  }

  return { logs, barrel, crate, cart, fence, lamp, signpost, haystack, beehive };
}
