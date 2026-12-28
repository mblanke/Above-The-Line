// Finds the houses and heaps of brick of the Flanders towns that the finer ground puts on the side of a rampart, a bank or a dune, and has the game leave them out.
//   node Tools/terrain/steep.mjs <folder with the tiles, .../ground-flanders> [metres, 2.5] [--write]
// It says how many there are; with --write their numbers go into Prototype/game/flanders/houses.json (x of each place; y for the heaps), for both grounds alike. Run it again after flanders.py has made that file anew.
// Cassel is left alone: it stands on a real hill, and a quarter of its houses would go.
// The rule is a guess: nobody builds a house where the ground rises more than this from one corner to another.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
process.env.ATL_FRONT = 'flanders';
const [dir, most = '2.5'] = process.argv.slice(2).filter(a => !a.startsWith('--')),
  HEAP = 1.2, // metres, for a heap or a stump of wall
  HILL = ['Cassel'],
  file = new URL('../../Prototype/game/flanders/houses.json', import.meta.url),
  houses = JSON.parse(readFileSync(file, 'utf8')),
  { TOWNS } = await import('../../Prototype/game/country.js'),
  { plan, setHouses } = await import('../../Prototype/game/towns.js'),
  tiles = new Map();
const tile = (i, j) => {
  const k = `${i}/${j}`;
  if (!tiles.has(k)) {
    const f = `${dir}/1/${k}.bin`;
    let a = null;
    if (existsSync(f)) {
      const b = readFileSync(f);
      a = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    }
    tiles.set(k, a);
  }
  return tiles.get(k);
};
// Height at the nearest metre; tiles are 256 m wide with 257 points a side, north row first
const height = (n, e) => {
  const i = Math.floor(e / 256),
    j = Math.floor(n / 256),
    a = tile(i, j);
  return a ? a[Math.round((j + 1) * 256 - n) * 257 + Math.round(e - i * 256)] / 100 - 100 : NaN;
};
const relief = h => {
  let lo = Infinity,
    hi = -Infinity;
  // turn: from east towards north, along the length
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      const u = (a / 4) * h.long,
        v = (b / 4) * h.deep,
        z = height(h.n + Math.sin(h.turn) * u + Math.cos(h.turn) * v, h.e + Math.cos(h.turn) * u - Math.sin(h.turn) * v);
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
  return hi - lo;
};
for (const p of Object.values(houses.places)) {
  delete p.x;
  delete p.y;
}
setHouses(houses);
let all = 0,
  out = 0;
for (const t of TOWNS) {
  const P = plan(t);
  if (!P.real || HILL.includes(t.name)) continue;
  const steep = [];
  for (const h of P.homes) if (relief(h) > +most) steep.push([h.id, relief(h)]);
  all += P.homes.length;
  out += steep.length;
  if (!steep.length) continue;
  houses.places[t.name].x = steep.map(q => q[0]);
  console.log(`${t.name}: ${steep.length} of ${P.homes.length}, the steepest ${Math.max(...steep.map(q => q[1])).toFixed(1)} m`);
}
// the heaps are laid out round the houses that are left, so they come second
setHouses(houses);
for (const t of TOWNS) {
  const P = plan(t),
    y = (P.litter || []).filter(h => relief(h) > HEAP).map(h => +h.id.toFixed(1));
  if (!y.length) continue;
  houses.places[t.name].y = y;
  console.log(`${t.name}: ${y.length} of ${P.litter.length} heaps`);
}
console.log(`${out} of ${all} houses stand on more than ${most} m`);
if (process.argv.includes('--write')) writeFileSync(file, JSON.stringify(houses));
