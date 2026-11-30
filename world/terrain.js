// KOLOK WORLD terrain: grass, paths, banks and water are drawn live by one shader from a distance map,
// so they stay sharp at any zoom. The water carries a real wave simulation: wading and drips make rings
// that travel, meet and bounce off the banks.
import * as THREE from 'three';

export function makeTerrain({ S, ponds, rivers, paths, zones }) {
  const N = 640, cell = S / N, FAR = 8;
  const waterD = new Float32Array(N * N).fill(FAR), pathD = new Float32Array(N * N).fill(FAR);
  const flowX = new Float32Array(N * N), flowZ = new Float32Array(N * N);
  const wrapI = (i) => ((i % N) + N) % N;
  const idx = (i, j) => wrapI(j) * N + wrapI(i);
  const world = (i) => (i + 0.5) * cell - S / 2;

  // visit every cell near a box (cells wrap, so shapes may cross the edge of the map)
  function around(x0, z0, x1, z1, fn) {
    for (let j = Math.floor((z0 + S / 2) / cell); j <= Math.ceil((z1 + S / 2) / cell); j++)
      for (let i = Math.floor((x0 + S / 2) / cell); i <= Math.ceil((x1 + S / 2) / cell); i++) fn(idx(i, j), world(i), world(j));
  }
  const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px - ax - u * dx, pz - az - u * dz); };
  // a smooth curve through the given points
  function smooth(pts, closed, steps = 10) {
    const out = [], n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  // rivers: { pts, half, raw } - signed distance to the bank, and the direction the water runs
  for (const { pts, half, raw } of rivers) {
    const line = raw ? pts : smooth(pts, false);
    for (let s = 0; s < line.length - 1; s++) {
      const [ax, az] = line[s], [bx, bz] = line[s + 1], l = Math.hypot(bx - ax, bz - az) || 1;
      around(Math.min(ax, bx) - FAR, Math.min(az, bz) - FAR, Math.max(ax, bx) + FAR, Math.max(az, bz) + FAR, (k, x, z) => {
        const d = segDist(x, z, ax, az, bx, bz) - half;
        if (d < waterD[k]) { waterD[k] = d; flowX[k] = (bx - ax) / l; flowZ[k] = (bz - az) / l; }
      });
    }
  }
  for (const pts of ponds) {
    const line = smooth(pts, true), xs = line.map((p) => p[0]), zs = line.map((p) => p[1]);
    around(Math.min(...xs) - FAR, Math.min(...zs) - FAR, Math.max(...xs) + FAR, Math.max(...zs) + FAR, (k, x, z) => {
      let d = FAR, inside = false;
      for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
        const [xi, zi] = line[i], [xj, zj] = line[j];
        d = Math.min(d, segDist(x, z, xi, zi, xj, zj));
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
      }
      if (inside) d = -d;
      if (d < waterD[k]) { waterD[k] = d; flowX[k] = 0; flowZ[k] = 0; }
    });
  }
  for (const pts of paths) {
    const line = smooth(pts, false);
    for (let s = 0; s < line.length - 1; s++) {
      const [ax, az] = line[s], [bx, bz] = line[s + 1];
      around(Math.min(ax, bx) - 4, Math.min(az, bz) - 4, Math.max(ax, bx) + 4, Math.max(az, bz) + 4, (k, x, z) => { pathD[k] = Math.min(pathD[k], segDist(x, z, ax, az, bx, bz)); });
    }
  }

  // the same map, readable by the game (is this point wet? on a path?)
  function read(a, x, z) {
    const fx = (x + S / 2) / cell - 0.5, fz = (z + S / 2) / cell - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    return (a[idx(i, j)] * (1 - u) + a[idx(i + 1, j)] * u) * (1 - v) + (a[idx(i, j + 1)] * (1 - u) + a[idx(i + 1, j + 1)] * u) * v;
  }
  const water = (x, z) => read(waterD, x, z), path = (x, z) => read(pathD, x, z);

  const half = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < N * N; k++) { half[k * 4] = H(waterD[k]); half[k * 4 + 1] = H(pathD[k]); half[k * 4 + 2] = H(flowX[k]); half[k * 4 + 3] = H(flowZ[k]); }
  const map = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;

  // soft colour of each region
  const TN = 256, cv = document.createElement('canvas'); cv.width = cv.height = TN; const c = cv.getContext('2d');
  c.fillStyle = '#5f9e52'; c.fillRect(0, 0, TN, TN);
  const TINT = { wheat: '214,180,90,0.6', meadow: '160,210,100,0.55', forest: '40,94,64,0.8', rocks: '140,135,100,0.5', yard: '176,160,104,0.45', orchard: '118,180,82,0.5' };
  for (const key in TINT) { const [zx, zz, r] = zones[key], k = TN / S;
    for (const dx of [-S, 0, S]) for (const dz of [-S, 0, S]) { const px = (zx + dx + S / 2) * k, pz = (zz + dz + S / 2) * k, g = c.createRadialGradient(px, pz, r * k * 0.35, px, pz, r * k * 1.15);
      g.addColorStop(0, `rgba(${TINT[key]})`); g.addColorStop(1, `rgba(${TINT[key].replace(/,[^,]*$/, ',0')})`); c.fillStyle = g; c.fillRect(0, 0, TN, TN); } }
  const tint = new THREE.CanvasTexture(cv); tint.wrapS = tint.wrapT = THREE.RepeatWrapping; tint.flipY = false;

  // ---------- waves: a small height field that follows the visitor ----------
  const RN = 192, RS = 24, rc = RS / RN;
  let cur = new Float32Array(RN * RN), prev = new Float32Array(RN * RN), ox = 0, oz = 0, acc = 0, drip = 0;
  const wetCell = new Uint8Array(RN * RN), bytes = new Uint8Array(RN * RN).fill(128);
  const rip = new THREE.DataTexture(bytes, RN, RN, THREE.RedFormat); rip.magFilter = rip.minFilter = THREE.LinearFilter; rip.needsUpdate = true;
  const uRipO = { value: new THREE.Vector2() };
  const mask = () => { for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) wetCell[j * RN + i] = water((ox + i) * rc, (oz + j) * rc) < 0 ? 1 : 0; };
  function shift(nx, nz) {
    const dx = nx - ox, dz = nz - oz, a = new Float32Array(RN * RN), b = new Float32Array(RN * RN);
    for (let j = 0; j < RN; j++) { const sj = j + dz; if (sj < 0 || sj >= RN) continue; for (let i = 0; i < RN; i++) { const si = i + dx; if (si < 0 || si >= RN) continue; a[j * RN + i] = cur[sj * RN + si]; b[j * RN + i] = prev[sj * RN + si]; } }
    cur = a; prev = b; ox = nx; oz = nz; mask();
  }
  function disturb(x, z, amp, radius = 0.25) {
    const ci = x / rc - ox, cj = z / rc - oz, r = radius / rc;
    for (let j = Math.max(1, Math.floor(cj - r)); j <= Math.min(RN - 2, cj + r); j++) for (let i = Math.max(1, Math.floor(ci - r)); i <= Math.min(RN - 2, ci + r); i++) {
      const d = Math.hypot(i - ci, j - cj) / r; if (d < 1 && wetCell[j * RN + i]) cur[j * RN + i] += amp * (Math.cos(d * Math.PI) * 0.5 + 0.5);
    }
  }
  mask();
  function step(dt, focus) {
    const nx = Math.floor((focus.x - RS / 2) / (rc * 8)) * 8, nz = Math.floor((focus.z - RS / 2) / (rc * 8)) * 8;
    if (nx !== ox || nz !== oz) shift(nx, nz);
    drip -= dt;
    if (drip < 0) { drip = 0.12; disturb((ox + Math.random() * RN) * rc, (oz + Math.random() * RN) * rc, 0.35, 0.2); }
    acc = Math.min(acc + dt, 0.1);
    while (acc > 1 / 45) {
      acc -= 1 / 45;
      for (let j = 1; j < RN - 1; j++) for (let i = 1, k = j * RN + 1; i < RN - 1; i++, k++) {
        if (!wetCell[k]) { prev[k] = 0; continue; }
        // a dry neighbour reflects the wave: it counts as the cell itself
        const h = cur[k], l = wetCell[k - 1] ? cur[k - 1] : h, r = wetCell[k + 1] ? cur[k + 1] : h, u = wetCell[k - RN] ? cur[k - RN] : h, d = wetCell[k + RN] ? cur[k + RN] : h;
        prev[k] = ((l + r + u + d) * 0.5 - prev[k]) * 0.984;
      }
      const t = cur; cur = prev; prev = t;
    }
    for (let k = 0; k < RN * RN; k++) bytes[k] = Math.max(0, Math.min(255, 128 + cur[k] * 255));
    rip.needsUpdate = true; uRipO.value.set(ox * rc, oz * rc);
  }

  const material = (head, project, uniforms) => new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uMap: { value: map }, uTint: { value: tint }, uRip: { value: rip }, uRipO, uRipS: { value: RS }, uSize: { value: S }, uFogC: { value: new THREE.Color('#c4e9f6') } },
    vertexShader: head + 'varying vec2 vW; varying float vDist; void main(){ vec3 transformed = position; vW = ( modelMatrix * vec4( position, 1.0 ) ).xz;' + project + ' vec4 mv = viewMatrix * wp; vDist = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: FRAG,
  });
  return { water, path, disturb, step, material };
}

const FRAG = /* glsl */`
uniform sampler2D uMap, uTint, uRip; uniform vec2 uRipO; uniform float uRipS, uSize, uT, uWind; uniform vec3 uFogC;
varying vec2 vW; varying float vDist;
const vec3 INK = vec3(0.09, 0.06, 0.045);
float hash(vec2 c){ return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 c){ return vec2(hash(c), hash(c + 19.19)); }
// value noise that repeats with the map; f = cells per world unit
float noise(vec2 p, vec2 f){
  vec2 q = p * f, i = floor(q), u = fract(q), per = uSize * f; u = u * u * (3.0 - 2.0 * u);
  float a = hash(mod(i, per)), b = hash(mod(i + vec2(1.0, 0.0), per)), c = hash(mod(i + vec2(0.0, 1.0), per)), d = hash(mod(i + vec2(1.0, 1.0), per));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float edge(float d, float aa){ return 1.0 - smoothstep(-aa, aa, d); }
// one scattered thing per grid cell: returns the offset from its centre, and its random number
vec3 scatter(vec2 p, float g){ vec2 i = floor(p * g), m = mod(i, uSize * g); vec2 o = hash2(m) * 0.6 + 0.2; return vec3((fract(p * g) - o) / g, hash(m + 7.7)); }
// a tapered grass blade from a to b
float blade(vec2 p, vec2 a, vec2 b, float w){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * t) - w * (1.0 - t); }

vec3 grass(vec2 p, float aa){
  vec3 c = texture2D(uTint, p / uSize + 0.5).rgb;
  float n = noise(p, vec2(0.25)) * 0.65 + noise(p, vec2(0.8)) * 0.35;
  c *= mix(0.86, 1.0, smoothstep(0.36, 0.40, n)); c = mix(c, c * vec3(1.14, 1.12, 0.92), smoothstep(0.62, 0.66, n));
  vec3 f = scatter(p, 0.8);
  float drift = noise(p, vec2(0.2));
  if (f.z < 0.3 && drift > 0.56) {
    float a = atan(f.y, f.x), r = length(f.xy), pet = 0.085 + 0.03 * cos(a * 5.0 + f.z * 40.0);
    vec3 col = f.z < 0.1 ? vec3(0.98, 0.96, 0.9) : f.z < 0.2 ? vec3(1.0, 0.82, 0.36) : vec3(1.0, 0.62, 0.76);
    c = mix(c, INK, edge(r - pet - 0.025, aa)); c = mix(c, col, edge(r - pet, aa)); c = mix(c, vec3(0.93, 0.55, 0.12), edge(r - 0.032, aa));
  }
  return c;
}
vec3 pebbles(vec3 c, vec2 p, float g, float chance, float aa){
  vec3 s = scatter(p, g);
  if (s.z > chance) return c;
  float a = s.z * 31.0, r = 0.05 + fract(s.z * 13.0) * 0.1;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * s.xy; q.y *= 1.5;
  float d = length(q) - r;
  c = mix(c, c * 0.68, edge(length(q - vec2(0.03, -0.04)) - r * 1.1, aa));
  c = mix(c, INK, edge(d - 0.022, aa));
  vec3 col = fract(s.z * 7.0) < 0.5 ? vec3(0.72, 0.68, 0.58) : vec3(0.6, 0.57, 0.5);
  c = mix(c, col, edge(d, aa)); return mix(c, vec3(0.93, 0.9, 0.8), edge(length(q - vec2(-r * 0.3, r * 0.3)) - r * 0.36, aa) * edge(d, aa));
}
float ripple(vec2 p){ vec2 u = (p - uRipO) / uRipS; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0; return texture2D(uRip, u).r - 0.502; }

void main(){
  vec2 p = vW;
  float aa = clamp(length(fwidth(p)) * 0.7, 0.004, 0.12);
  vec4 m = texture2D(uMap, p / uSize + 0.5);
  float wob = (noise(p, vec2(1.7)) - 0.5) * 0.32 + (noise(p, vec2(4.0)) - 0.5) * 0.1;
  float w = m.r + wob * 0.6, pd = m.g + wob;
  vec3 c = grass(p, aa);

  // paths: grass border, sandy bed, wheel tracks, pebbles
  if (pd < 2.0) {
    c = mix(c, c * 0.72, edge(pd - 1.72, 0.06));
    vec3 sand = vec3(0.82, 0.69, 0.46) * (0.93 + 0.14 * step(0.52, noise(p, vec2(1.1))));
    sand = mix(sand, sand * 0.84, edge(abs(pd - 0.62) - 0.14, 0.08) * step(0.4, noise(p, vec2(0.9))));
    sand += (noise(p, vec2(9.0)) - 0.5) * 0.09;
    sand = pebbles(sand, p, 1.5, 0.3, aa); sand = pebbles(sand, p + 0.31, 3.2, 0.2, aa);
    sand = mix(sand, sand * 0.8, smoothstep(1.15, 1.45, pd));
    c = mix(c, sand, edge(pd - 1.46, aa));
    // grass tongues reaching over the edge
    vec3 t = scatter(p, 2.4);
    float d = min(blade(t.xy, vec2(0.0), vec2((t.z - 0.5) * 0.3, -0.24), 0.05), blade(t.xy, vec2(0.02, 0.0), vec2(0.14, -0.14), 0.04));
    if (abs(m.g - 1.45) < 0.28 && t.z < 0.75) c = mix(c, vec3(0.34, 0.56, 0.27), edge(d, aa));
  }

  // banks: wet earth with stones
  if (w < 1.0) {
    float bank = edge(w - 0.62, aa);
    c = mix(c, c * 0.7, edge(w - 0.85, 0.05));
    vec3 earth = mix(vec3(0.47, 0.36, 0.23), vec3(0.62, 0.5, 0.32), smoothstep(0.1, 0.55, w));
    earth = pebbles(earth, p + 0.13, 2.2, 0.6, aa);
    c = mix(c, earth, bank);
  }

  // water
  if (w < 0.05) {
    vec2 dir = m.ba; float run = clamp(length(dir), 0.0, 1.0); dir = run > 0.05 ? dir / run : vec2(1.0, 0.0);
    float h = ripple(p);
    vec2 grad = vec2(ripple(p + vec2(0.13, 0.0)) - ripple(p - vec2(0.13, 0.0)), ripple(p + vec2(0.0, 0.13)) - ripple(p - vec2(0.0, 0.13)));
    vec2 axis = abs(dir.x) > abs(dir.y) ? vec2(sign(dir.x), 0.0) : vec2(0.0, sign(dir.y));
    vec2 flow = p - axis * step(0.5, run) * uT * 1.5;
    vec2 sway = vec2(noise(flow + uT * 0.21, vec2(1.2)), noise(flow - uT * 0.17, vec2(1.2))) - 0.5;
    vec2 seen = p + sway * 0.16 + grad * 0.9;                       // what is under the surface, bent by the waves
    float depth = clamp(-m.r / 1.9, 0.0, 1.0);
    vec3 bed = pebbles(vec3(0.6, 0.55, 0.36), seen, 1.8, 0.7, aa * 1.5);
    bed = pebbles(bed, seen + 0.47, 3.4, 0.4, aa * 1.5);
    vec3 col = mix(vec3(0.38, 0.76, 0.74), vec3(0.17, 0.55, 0.66), smoothstep(0.15, 0.5, depth));
    col = mix(col, vec3(0.08, 0.31, 0.45), smoothstep(0.5, 0.95, depth));
    col = mix(bed * vec3(0.6, 0.92, 0.9), col, 0.42 + 0.58 * smoothstep(0.02, 0.55, depth));
    // light dancing on the bed
    float n1 = noise(seen + vec2(uT * 0.31, uT * 0.13), vec2(1.6)), n2 = noise(seen - vec2(uT * 0.23, -uT * 0.19), vec2(2.1));
    col += vec3(0.2, 0.3, 0.24) * smoothstep(0.075, 0.0, abs(n1 - n2)) * (1.0 - depth * 0.75);
    // streaks carried by the current, longer along the flow
    vec2 f = abs(dir.x) > abs(dir.y) ? vec2(0.5, 3.5) : vec2(3.5, 0.5);
    float streak = noise(flow + sway * 0.5, f) * 0.7 + noise(flow * 1.0 + 3.1, f * 2.0) * 0.3;
    col = mix(col, vec3(0.8, 0.95, 0.96), smoothstep(0.7, 0.74, streak) * (0.25 + 0.6 * run));
    // the sky reflected, broken by wind
    float gust = noise(p + vec2(uT * (0.7 + uWind * 2.0), uT * 0.2), vec2(0.45));
    col = mix(col, vec3(0.66, 0.86, 0.95), smoothstep(0.52, 0.8, gust) * 0.28);
    // rings: lit on one side, shaded on the other, white on the crest
    float lit = dot(grad, vec2(-0.6, -0.8));
    col += vec3(0.55, 0.65, 0.66) * smoothstep(0.015, 0.09, lit); col *= 1.0 - 0.32 * smoothstep(0.015, 0.09, -lit);
    col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.09, 0.17, h));
    // sparkles
    vec3 s = scatter(p + sway * 0.2, 2.0);
    float tw = sin(uT * 2.4 + s.z * 90.0);
    if (s.z < 0.16 && tw > 0.5) col = mix(col, vec3(1.0), edge(abs(s.x) * abs(s.y) * 60.0 + length(s.xy) - 0.11 * (tw - 0.5) * 2.0, aa));
    // foam: a white lip on the shore and a line that washes in again and again
    float shore = -w;
    float broken = noise(p + uT * 0.12, vec2(3.0));
    col = mix(col, vec3(0.94, 0.98, 0.97), edge(shore - 0.1 - broken * 0.1, aa));
    float beat = fract(uT * 0.28 + noise(p, vec2(0.3)));
    col = mix(col, vec3(0.9, 0.98, 0.98), edge(abs(shore - 0.16 - beat * 0.65) - 0.028, aa) * (1.0 - beat) * step(0.42, broken));
    c = mix(c, col, edge(w, aa));
  }
  c = mix(c, INK, edge(abs(w) - 0.035, aa));
  vec3 lin = pow(c, vec3(2.2));
  gl_FragColor = vec4(mix(lin, uFogC, smoothstep(48.0, 85.0, vDist)), 1.0);
  #include <colorspace_fragment>
}`;
