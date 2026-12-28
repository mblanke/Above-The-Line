// The Somme, the third front. The ground is chosen when the modules load, so this file asks for it first. Run it with ATL_FRONT=somme- and each of july16, aug16, sept16, nov16, 1918 and 1918aug
process.env.ATL_FRONT = process.env.ATL_FRONT || 'somme-sept16';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const c = await import('../game/country.js'),
  { ORDER, SOMME, fly } = await import('../game/somme/flights.js'),
  { WHEN } = await import('../game/somme/when.js'),
  { Pilot, rng } = await import('../game/sim.js'),
  { ground } = await import('../game/battle.js'),
  { LINE } = await import('../game/region.js');
const town = n => c.TOWNS.find(t => t.name === n).at;
const N = +(process.env.N || 4),
  ids = process.env.IDS?.split(',') || ORDER.filter(id => WHEN[id] === LINE);

test('the ground is as high as the map says', () => {
  // the places' own heights, from today's 1:25,000 map, to the nearest few metres
  for (const [name, h] of [['Bapaume', 120], ['Albert', 65], ['Péronne', 52], ['Amiens', 30], ['Pozières', 150]]) assert.ok(Math.abs(ground(...town(name)) - h) < 12, `${name} ${ground(...town(name)).toFixed(0)}`);
});
test('towns are on the side of the line that held them', () => {
  const held = {
    july16: [['Albert', 'Bray', 'Maricourt', 'Hébuterne', 'Amiens'], ['Thiepval', 'Pozières', 'Fricourt', 'Mametz', 'Beaumont-Hamel', 'Serre', 'Bapaume', 'Péronne', 'Curlu', 'Combles', 'Chaulnes']],
    aug16: [['Pozières', 'Fricourt', 'Longueval', 'Maricourt', 'Hardecourt'], ['Thiepval', 'Combles', 'Guillemont', 'Ginchy', 'Flers', 'Martinpuich', 'Courcelette', 'Péronne', 'Chaulnes']],
    '1918aug': [['Morlancourt', 'Harbonnières', 'Villers-Bretonneux', 'Hamel', 'Rosières'], ['Albert', 'Bray', 'Chaulnes', 'Péronne', 'Cappy', 'Bapaume']],
    sept16: [['Thiepval', 'Pozières', 'Flers', 'Combles', 'Morval', 'Maurepas'], ['Bapaume', 'Péronne', 'Beaumont-Hamel', 'Le Sars', 'Sailly-Saillisel', 'Chaulnes']],
    nov16: [['Beaumont-Hamel', 'Le Sars', 'Gueudecourt', 'Les Bœufs', 'Sailly-Saillisel', 'Combles'], ['Bapaume', 'Péronne', 'Le Transloy', 'Serre', 'Chaulnes', 'Miraumont']],
    1918: [['Villers-Bretonneux', 'Amiens', 'Corbie', 'Hébuterne', 'Vaux-sur-Somme'], ['Albert', 'Hamel', 'Moreuil', 'Bray', 'Cappy', 'Morlancourt', 'Beaumont-Hamel', 'Péronne', 'Bapaume']],
  }[LINE];
  held.forEach((list, i) => {
    for (const n of list) assert.ok(c.TOWNS.some(t => t.name === n), 'not on the map: ' + n);
    for (const n of list) assert.equal(town(n)[1] > c.front(town(n)[0]), !!i, `${n} ${Math.round(town(n)[1] - c.front(town(n)[0]))}`);
  });
});
test('nothing of the sea is left on dry land', () => {
  for (const t of c.TOWNS) assert.ok(!c.drowned(...t.at) && c.dryland(...t.at, 900), t.name);
});
test('the flying fields lie clear of houses, rivers and the line', () => {
  for (const [k, p] of Object.entries(c.FIELDS)) {
    for (const t of c.TOWNS) assert.ok(Math.hypot(t.at[0] - p[0], t.at[1] - p[1]) > 480 + 170 * t.size, `${k} ${t.name}`);
    for (const r of c.RIVERS) assert.ok(c.away(...p, r.p) > 700, `${k} ${r.name}`);
    assert.ok(Math.abs(c.gap(...p)) > 5000, k);
    assert.equal(p[1] < c.front(p[0]), k === 'filescamp');
  }
});
test('trenches keep their distance from the line where it runs east', () => {
  for (const o of [-640, -95, 95, 350, 900]) {
    const p = c.works(o, -20000, 20000),
      mid = [];
    for (let n = -22000; n < 22000; n += 15) mid.push([n, c.front(n)]);
    for (let i = 0; i < p.length; i += 97) {
      if (Math.abs(p[i][0]) > 20000) continue;
      const near = Math.min(...mid.map(q => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])));
      assert.ok(near > Math.abs(o) * 0.55 - 25 && near < Math.abs(o) * 1.45 + 45, `${o}: ${near.toFixed(0)} at ${p[i].map(Math.round)}`);
    }
  }
});
test('houses stand in the places of the map', () => {
  const d = JSON.parse(readFileSync(new URL('../game/somme/houses.json', import.meta.url)));
  const known = new Set(c.TOWNS.map(t => t.name));
  for (const k of Object.keys(d.places)) assert.ok(known.has(k), k);
});
test('trains run behind both sides', async () => {
  const { trains, STRIDE } = await import('../game/traffic.js');
  assert.deepEqual([...new Set(trains.map(t => t.side))].sort(), ['A', 'C']);
  for (const { line, a, b, side } of trains)
    for (let s = a; s < b; s += 400) {
      const i = Math.round(s / STRIDE);
      assert.equal(line.e[i] < c.front(line.n[i]), side === 'A');
    }
});
test('the missions of both campaigns that belong here lie where they happened, on the right side, and can be flown', async () => {
  const { HAWKER } = await import('../game/hawker.js'),
    { CIRCUS } = await import('../game/circus.js'),
    { Mission } = await import('../game/campaign.js'),
    { MOVES, sommeFor } = await import('../game/somme/when.js');
  for (const war of [HAWKER, CIRCUS])
    for (const d of war.missions) {
      const [line] = MOVES[war.id][d.id] || [];
      assert.equal(sommeFor(war.id, d.id), line ? 'somme-' + line : '');
      if (line !== LINE) continue;
      assert.equal(d.moved, undefined, d.id);
      const m = new Mission(d, rng(3), {}, false, 1, war),
        [n, e] = d.points[0],
        far = Math.hypot(m.me.pos[0] - n, m.me.pos[1] - e - c.front(n));
      assert.ok(far > 400 && far < 9000, `${d.id} ${far.toFixed(0)}`);
      for (const p of m.b.planes) assert.ok(Math.abs(p.pos[0]) < 26000 && Math.abs(p.pos[1]) < 26000 && p.alt > ground(p.pos[0], p.pos[1]) + 300, `${d.id} ${p.pos.map(Math.round)}`);
    }
});
test('every flight has its words and its source', () => {
  for (const id of ORDER) {
    const f = SOMME[id];
    assert.ok(f.title && f.date && f.where && f.mine && f.brief && f.fact && WHEN[id], id);
    assert.match(f.src[1], /^https:/);
  }
});
test(`every flight ends, and can go either way (${LINE})`, { skip: !ids.length }, () => {
  const how = {};
  for (const id of ids) {
    how[id] = [];
    for (let k = 0; k < N; k++) {
      const r = rng(k * 31 + 7),
        m = fly(id, r),
        p = new Pilot(m.me, 0.82, r);
      let foe = null;
      for (let i = 0; i < 1500 * 120 && !m.done; i++) {
        const floor = ground(m.me.pos[0], m.me.pos[1]);
        if (id === 'last') foe = m.got ? null : m.him;
        else if (!foe || foe.out || i % 240 === 0) foe = (m.bombers?.filter(b => !b.out).length ? m.bombers.filter(b => !b.out) : m.foesLeft).sort((a, b) => Math.hypot(...a.pos.map((q, j) => q - m.me.pos[j])) - Math.hypot(...b.pos.map((q, j) => q - m.me.pos[j])))[0];
        if (foe && !foe.out) p.think(foe, 1 / 120, floor);
        else p.go([m.me.pos[0], m.me.pos[1] + 3000 * (m.me.side === 'C' ? 1 : -1), -Math.max(900, floor + 400)], 1 / 120, floor);
        m.step(1 / 120);
      }
      assert.ok(m.done, `${id} did not end`);
      how[id].push(`${m.result.how}: ${m.result.head} ${Math.round(m.b.t)}s`);
    }
  }
  console.log(JSON.stringify(how, null, 1));
});
