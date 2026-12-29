// Verdun, the fourth front, and the campaign with Escadrille N 23. The ground is chosen when the modules load, so without ATL_FRONT this file starts itself once for each of the five lines
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const { LINES, lineAt, verdunFor } = await import('../game/verdun/when.js');

// Who held what, from the days on which the villages changed hands (Michelin guide, docs/verdun.md): France, then Germany
const HELD = {
  feb16: [['Verdun', 'Douaumont', 'Vaux', 'Ornes', 'Bezonvaux', 'Samogneux', 'Brabant', 'Forges', 'Malancourt', 'Fleury', 'Fresnes', 'Beaumont', 'Louvemont'], ['Consenvoye', 'Azannes', 'Montfaucon', 'Étain', 'Sivry', 'Damvillers', 'Septsarges', 'Romagne', 'Varennes']],
  apr16: [['Verdun', 'Fleury', 'Bras', 'Charny', 'Esnes', 'Chattancourt', 'Cumières', 'Damloup'], ['Douaumont', 'Louvemont', 'Samogneux', 'Brabant', 'Forges', 'Béthincourt', 'Malancourt', 'Haucourt', 'Bezonvaux', 'Ornes', 'Fresnes', 'Étain']],
  july16: [['Verdun', 'Bras', 'Charny', 'Esnes', 'Chattancourt', 'Belleville'], ['Douaumont', 'Fleury', 'Vaux', 'Cumières', 'Damloup', 'Louvemont', 'Forges', 'Béthincourt', 'Étain']],
  nov16: [['Verdun', 'Fleury', 'Douaumont', 'Vaux', 'Bras'], ['Louvemont', 'Vacherauville', 'Bezonvaux', 'Ornes', 'Cumières', 'Forges', 'Étain', 'Beaumont']],
  dec16: [['Verdun', 'Douaumont', 'Vaux', 'Louvemont', 'Bezonvaux', 'Vacherauville'], ['Ornes', 'Beaumont', 'Samogneux', 'Cumières', 'Forges', 'Étain']],
};
test('dates find their line', () => {
  for (const [d, l] of [['20 February 1916', 'feb16'], ['2 March 1916', 'apr16'], ['7 June 1916', 'apr16'], ['22 June 1916', 'july16'], ['24 October 1916', 'nov16'], ['17 December 1916', 'dec16']]) assert.equal(lineAt(d), l, d);
  assert.equal(verdunFor('n23', 'sweep', '2 March 1916'), 'verdun-apr16');
  assert.equal(verdunFor('sq24', 'x', '2 March 1916'), '');
});
if (!process.env.ATL_FRONT)
  for (const l of LINES)
    test(`Verdun on the line of ${l}`, () =>
      new Promise((ok, no) => execFile(process.execPath, ['--test', fileURLToPath(import.meta.url)], { env: { ...process.env, NODE_TEST_CONTEXT: undefined, ATL_FRONT: 'verdun-' + l } }, (e, out) => (e ? no(Error(out.slice(0, 4000))) : ok()))));
else {
  const c = await import('../game/country.js'),
    { ground } = await import('../game/battle.js'),
    { rng } = await import('../game/sim.js'),
    { LINE, TURN } = await import('../game/region.js'),
    { N23 } = await import('../game/n23.js'),
    { Mission } = await import('../game/campaign.js'),
    { heart } = await import('../game/heart.js');
  const town = n => {
    const t = c.TOWNS.find(t => t.name === n);
    assert.ok(t, 'not on the map: ' + n);
    return t.at;
  };
  test('the ground is as high as the map says', () => {
    // the heights the armies named their hills after, in metres. The ground has a point every 125 m and the trees of today taken off, so a summit comes out up to 15 m low
    for (const [name, lat, lon, h] of [['Fort Douaumont', 49.2167, 5.4389, 388], ['Mort-Homme', 49.2295, 5.2535, 295], ['Hill 304', 49.2235, 5.2025, 304], ['Verdun', 49.1589, 5.3867, 205]]) {
      const at = c.place(lat, lon);
      let top = -1e9;
      for (let a = -400; a <= 400; a += 80) for (let b = -400; b <= 400; b += 80) top = Math.max(top, ground(at[0] + a, at[1] + b));
      if (process.env.TELL) console.log(name, Math.round(top), h);
      assert.ok(Math.abs(top - h) < (name === 'Verdun' ? 45 : 16), `${name} ${top.toFixed(0)}`);
    }
  });
  test('the map is turned, and true north with it', () => {
    const [n0, e0] = c.place(49.2, 5.4),
      [n1, e1] = c.place(49.21, 5.4),
      way = Math.atan2(e1 - e0, n1 - n0);
    assert.ok(Math.abs(way - TURN) < 0.01, 'a true bearing plus TURN is a bearing in the game');
  });
  test('towns are on the side of the line that held them', () => {
    HELD[LINE].forEach((list, i) => {
      for (const n of list) {
        const at = town(n);
        assert.equal(at[1] > c.front(at[0]), !!i, `${n} ${Math.round(at[1] - c.front(at[0]))}`);
      }
    });
  });
  test('the flying fields lie clear of houses, rivers and the line', () => {
    for (const [k, p] of Object.entries(c.FIELDS)) {
      for (const t of c.TOWNS) assert.ok(Math.hypot(t.at[0] - p[0], t.at[1] - p[1]) > 480 + 170 * t.size, `${k} ${t.name}`);
      for (const r of c.RIVERS) assert.ok(c.away(...p, r.p) > 700, `${k} ${r.name}`);
      // nobody flew from Sivry before March: until the attack of 21 February the French lines were less than five kilometres away
      if (LINE !== 'feb16' || k !== 'roucourt') assert.ok(Math.abs(c.gap(...p)) > 5000, k);
      assert.equal(p[1] < c.front(p[0]), k === 'filescamp');
    }
  });
  test('houses stand in the places of the map', () => {
    const d = JSON.parse(readFileSync(new URL('../game/verdun/houses.json', import.meta.url))),
      known = new Set(c.TOWNS.map(t => t.name));
    for (const k of Object.keys(d.places)) assert.ok(known.has(k), k);
  });
  test('trains run behind both sides, and guns stand on their own', async () => {
    const { trains, STRIDE } = await import('../game/traffic.js'),
      { BATTERIES, KITES } = await import('../game/batteries.js');
    assert.deepEqual([...new Set(trains.map(t => t.side))].sort(), ['A', 'C']);
    for (const { line, a, b, side } of trains)
      for (let s = a; s < b; s += 400) {
        const i = Math.round(s / STRIDE);
        assert.equal(line.e[i] < c.front(line.n[i]), side === 'A');
      }
    assert.ok(BATTERIES.length > 200 && KITES.length > 15);
    for (const g of BATTERIES) assert.equal(g.e < c.front(g.n) ? 'A' : 'C', g.side);
  });
  test('the missions of this line start in reach of their goal, on the map and in the detailed land', () => {
    for (const d of N23.missions) {
      if (lineAt(d.date) !== LINE) continue;
      const m = new Mission(d, rng(3), {}, false, 1, N23),
        h = heart(m),
        P = d.points.map(p => [p[0], c.front(p[0]) + p[1]]);
      const far = Math.hypot(P[0][0] - m.me.pos[0], P[0][1] - m.me.pos[1]);
      if (process.env.TELL) console.log(d.id, 'start to goal', Math.round(far), 'goal from the front', Math.round(c.gap(...P[0])), 'enemy', Math.round(c.gap(d.foeAt[0], c.front(d.foeAt[0]) + d.foeAt[1])));
      assert.ok(far > 400 && far < 8500, `${d.id} ${far.toFixed(0)}`);
      for (const p of [m.me.pos, ...P]) {
        assert.ok(Math.max(Math.abs(p[0]), Math.abs(p[1])) < 24500, d.id + ' is on the map');
        assert.ok(Math.abs(p[0] - h[0]) < 5500 && Math.abs(p[1] - h[1]) < 5500, d.id + ' lies in the detailed land');
      }
      for (const p of m.b.planes) assert.ok(Math.abs(p.pos[0]) < 26000 && Math.abs(p.pos[1]) < 26000 && p.alt > ground(p.pos[0], p.pos[1]) + 300, `${d.id} ${p.pos.map(Math.round)}`);
    }
  });
  test('the campaign is complete: people, paint, sources, dates', async () => {
    const { LIVERIES } = await import('../game/n23.js'),
      { LIVERIES: FRENCH } = await import('../game/lafayette.js'),
      { TYPES } = await import('../game/sim.js'),
      { dayOf } = await import('../game/news.js'),
      idx = id => N23.missions.findIndex(m => m.id === id),
      starts = N23.parts.map(p => idx(p.start));
    assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
    assert.equal(starts[0], 0);
    assert.ok(idx(N23.vacancy) > 0);
    let last = -Infinity;
    for (const [i, d] of N23.missions.entries()) {
      const part = N23.parts.findLast((_, k) => starts[k] <= i);
      assert.ok(d.flight.includes(d.lead), d.id);
      for (const m of d.flight) {
        assert.ok(m in N23.skill && part.men.includes(m), `${m} in ${d.id}`);
        if (part.until?.[m]) assert.ok(i < idx(part.until[m]), `${m} had gone by ${d.id}`);
        if (part.since?.[m]) assert.ok(i >= idx(part.since[m]), `${m} had not come by ${d.id}`);
      }
      assert.ok(d.fact && d.src.length && d.src.every(k => N23.sources[k]), d.id);
      for (const f of d.foes) assert.ok(TYPES[f[0]], d.id);
      assert.ok(dayOf(d.date) >= last, d.id + ' comes in order');
      last = dayOf(d.date);
    }
    for (const p of N23.parts) for (const id of [...Object.values(p.until || {}), ...Object.values(p.since || {})]) assert.ok(idx(id) >= 0, id);
    for (const m of N23.real) assert.ok(N23.roster.includes(m), m);
    for (const l of Object.values(N23.livery)) assert.ok(l in LIVERIES || l in FRENCH, l);
  });
}
