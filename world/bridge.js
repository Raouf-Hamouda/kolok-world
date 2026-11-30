// KOLOK WORLD bridge: arched planks, posts and hand rails across the river (it runs along z).
export function makeBridge({ batch, stone, box, rnd, pick, WOOD, STONES, DARK, IRON }, span = 6.4, width = 3) {
  const b = batch(), n = Math.round(span / 0.4), half = span / 2;
  const rise = (z) => 0.1 + 0.42 * Math.max(0, Math.cos(z / half * Math.PI / 2));
  const slope = (z) => Math.atan((rise(z + 0.05) - rise(z - 0.05)) / 0.1);
  for (let i = 0; i < n; i++) {
    const z = -half + (i + 0.5) * span / n, y = rise(z), a = -slope(z);
    b.add(stone(width * rnd(0.97, 1.04), 0.13, span / n * 0.92, 0.03), pick(WOOD), { at: [rnd(-0.03, 0.03), y, z], rot: [a, 0, 0] });
    for (const s of [-1, 1]) {
      b.add(box(0.07, 0.04, 0.07), IRON, { at: [s * (width / 2 - 0.22), y + 0.085, z], rot: [a, 0, 0] });
      b.add(box(0.2, 0.2, span / n * 1.06), DARK, { at: [s * (width / 2 - 0.12), y - 0.16, z], rot: [a, 0, 0] });
    }
  }
  for (const s of [-1, 1]) {
    const posts = 6;
    for (let i = 0; i <= posts; i++) {
      const z = -half + 0.15 + i * (span - 0.3) / posts, y = rise(z);
      b.add(stone(0.17, 0.82, 0.17, 0.04), WOOD[1], { at: [s * (width / 2 + 0.02), y + 0.36, z], ink: 'bold' });
      b.add(stone(0.23, 0.12, 0.23, 0.05), DARK, { at: [s * (width / 2 + 0.02), y + 0.81, z] });
      if (i < posts) {
        const z2 = z + (span - 0.3) / posts, mid = (z + z2) / 2, len = Math.hypot(z2 - z, rise(z2) - y), a = -Math.atan2(rise(z2) - y, z2 - z);
        for (const lift of [0.34, 0.68]) b.add(box(0.1, 0.1, len), pick(WOOD), { at: [s * (width / 2 + 0.02), (y + rise(z2)) / 2 + lift, mid], rot: [a, 0, 0] });
      }
    }
    for (const end of [-1, 1]) for (let i = 0; i < 4; i++) b.add(stone(0.42, 0.28, 0.4), pick(STONES), { at: [s * (width / 2 - 0.05 + (i % 2) * 0.22), 0.13 + (i > 1 ? 0.2 : 0), end * (half + 0.05 + (i % 2) * 0.15)] });
  }
  return b.build();
}
