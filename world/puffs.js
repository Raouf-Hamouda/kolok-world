// KOLOK WORLD smoke: soft drawn puffs that rise, grow, drift with the wind and fade.
import * as THREE from 'three';
export function makeSmoke(group, from, { ticks, wind, time, n = 7, size = 0.6 }) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const bumps = [[64, 70, 34], [40, 76, 24], [90, 76, 22], [52, 46, 24], [82, 50, 25]];
  x.fillStyle = '#6d747c'; for (const [a, b, r] of bumps) { x.beginPath(); x.arc(a, b, r + 3.5, 0, 7); x.fill(); }
  x.fillStyle = '#e9ecef'; for (const [a, b, r] of bumps) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.fillStyle = '#ffffff'; for (const [a, b, r] of bumps) { x.beginPath(); x.arc(a - r * 0.15, b - r * 0.2, r * 0.66, 0, 7); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const puffs = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); group.add(s); return s; });
  ticks.push(() => puffs.forEach((s, i) => {
    const u = (time() * 0.18 + i / n) % 1;
    s.position.set(from[0] + u * u * (0.6 + wind.s * 3.2) + Math.sin(u * 7 + i) * 0.12, from[1] + u * 2.6, from[2]);
    s.scale.setScalar(size * (0.45 + u * 1.5)); s.material.rotation = Math.sin(i * 3) * 0.4 + u * 0.6; s.material.opacity = Math.min(1, u * 6) * (1 - u) * 0.95;
  }));
}
