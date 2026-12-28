// What the water throws up when an aircraft, a bomb or a shell hits it
const R = s => (Math.random() - 0.5) * 2 * s,
  FOAM = [0xe4e8e4, 0xcfd7d4, 0xb4bfbd];
// size: 1 for an aircraft at full speed or a heavy shell
export function splash(fx, p, y, size = 1) {
  const at = { x: p.x, y: y + 0.3, z: p.z };
  // the column in the middle, up and straight down again
  for (let i = 0; i < 46 * size; i++) fx.add(at, FOAM[i % 3], { size: 0.5 + Math.random() * size, grow: 1.6, life: 1.6 + Math.random() * 1.6, vel: [R(2.2), (7 + Math.random() * 15) * Math.sqrt(size), R(2.2)], drag: 0.5, lift: -9, alpha: 0.85 });
  // the skirt round its foot
  for (let i = 0; i < 40 * size; i++) {
    const a = Math.random() * 6.3,
      s = (4 + Math.random() * 7) * Math.sqrt(size);
    fx.add(at, FOAM[i % 3], { size: 0.4, grow: 1.4, life: 1 + Math.random(), vel: [Math.cos(a) * s, 2 + Math.random() * 6, Math.sin(a) * s], drag: 1, lift: -8, alpha: 0.7 });
  }
  // and the patch of white water that stays
  for (let i = 0; i < 16; i++) fx.add({ x: at.x + R(2), y: y + 0.4, z: at.z + R(2) }, 0xd6dedb, { size: 1.4 * size, grow: 1.1, life: 7 + Math.random() * 6, vel: [R(1.6), 0, R(1.6)], drag: 0.8, alpha: 0.35 });
}
