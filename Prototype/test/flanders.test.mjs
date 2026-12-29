// Flanders, the second front. The ground is chosen when the modules load, so this file asks for it first
process.env.ATL_FRONT = process.env.ATL_FRONT || 'flanders';
import test from 'node:test';
import assert from 'node:assert/strict';
const c = await import('../game/country.js'),
  { ORDER, FLIGHTS, fly } = await import('../game/flanders/flights.js'),
  { Pilot, rng } = await import('../game/sim.js'),
  { ground } = await import('../game/battle.js'),
  { LINE } = await import('../game/region.js');
const town = n => c.TOWNS.find(t => t.name === n).at;
// N flights each; every flight must end. IDS picks some of them. Which line stands depends on ATL_FRONT: run it with flanders/voss17 too
const N = +(process.env.N || 4),
  ids = process.env.IDS?.split(',') || ORDER;

test('the sea lies level, the land stands above it, and the front runs down to the beach', () => {
  for (let e = -29000; e < 29000; e += 900) {
    const n = c.FL.shore(e);
    if (n + 900 < c.SIZE / 2) assert.ok(Math.abs(c.ground(n + 900, e)) < 0.01 || c.seaward(n + 900, e) > 0);
    assert.ok(c.seaward(n + 50, e) > 0 && c.seaward(n - 50, e) < 0);
  }
  const mouth = town('Nieuport-Bains');
  assert.ok(Math.abs(mouth[1] - c.front(mouth[0])) < 2500, 'the line ends near Nieuport-Bains');
});
test('towns are on the side of the line that held them', () => {
  for (const n of ['Ypres', 'Poperinghe', 'Nieuport', 'Furnes', 'Dunkirk'].filter(n => c.TOWNS.some(t => t.name === n)))
    assert.ok(town(n)[1] < c.front(town(n)[0]), n);
  for (const n of ['Ostend', 'Roulers', 'Menin', 'Passchendaele', 'Bisseghem', 'Dixmude'].filter(n => c.TOWNS.some(t => t.name === n)))
    assert.ok(town(n)[1] > c.front(town(n)[0]), n);
});
test('no town, field or wood lies in the water', () => {
  for (const t of c.TOWNS) assert.ok(!c.drowned(...t.at), t.name);
  for (const p of Object.values(c.FIELDS)) assert.ok(c.dryland(...p, 600));
  for (const w of c.WOODS) assert.ok(!c.drowned(...w.at));
});
test('every flight has its words and its source', () => {
  for (const id of ORDER) {
    const f = FLIGHTS[id];
    assert.ok(f.title && f.date && f.where && f.mine && f.brief && f.fact, id);
    assert.match(f.src[1], /^https:/);
  }
});
test(`every flight ends, and can go either way (${LINE})`, () => {
  const how = {};
  for (const id of ids) {
    how[id] = [];
    for (let k = 0; k < N; k++) {
      const r = rng(k * 31 + 7),
        m = fly(id, r),
        p = new Pilot(m.me, 0.82, r);
      let foe = null,
        i = 0;
      for (; i < 1500 * 120 && !m.done; i++) {
        const floor = ground(m.me.pos[0], m.me.pos[1]);
        if (m.rack && !m.left) {
          const to = m.course;
          p.go([to[0], to[1], -Math.max(to[2], floor + 100)], 1 / 120, floor);
          if (m.ready) m.work();
        } else {
          if (!foe || foe.out || i % 240 === 0)
            foe = m.foesLeft.sort(
              (a, b) => Math.hypot(...a.pos.map((q, j) => q - m.me.pos[j])) - Math.hypot(...b.pos.map((q, j) => q - m.me.pos[j])),
            )[0];
          const far = foe ? Math.hypot(...foe.pos.map((q, j) => q - m.me.pos[j])) : 1e9;
          // once the work is done he goes home, and turns only on somebody who has caught him
          if (foe && !foe.out && !((m.left || m.him?.out) && far > 500)) {
            p.think(foe, 1 / 120, floor);
            if (foe.raider && far > 130) m.me.trigger = false; // goes in close, as the briefing says
          } else p.go([m.me.pos[0], m.me.pos[1] - 3000, -Math.max(900, floor + 400)], 1 / 120, floor);
        }
        m.step(1 / 120);
      }
      assert.ok(m.done, `${id} did not end`);
      assert.ok(m.result.head);
      how[id].push(`${m.result.how}: ${m.result.head} ${Math.round(m.b.t)}s`);
    }
  }
  console.log(JSON.stringify(how, null, 1));
});
test('an aircraft that comes down in the sea says so, wheels or no wheels', async () => {
  const { Battle } = await import('../game/battle.js');
  const e = -9000,
    n = c.FL.shore(e) + 1500;
  for (const gear of [null, { rest: 0.2, sit: 1.4, tail: 1.1 }]) {
    const b = new Battle(rng(3)),
      a = b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: [n, e, 60], heading: 1, kmh: 130 });
    b.flak = () => {};
    if (gear) a.gear = gear;
    a.throttle = 0;
    a.stick.pitch = -0.2;
    for (let i = 0; i < 120 * 60 && !a.crashed; i++) b.step(1 / 120);
    assert.ok(a.crashed);
    assert.match(a.cause, /water/);
  }
});
test('trains run behind both sides, on dry land', async () => {
  const { trains, STRIDE } = await import('../game/traffic.js');
  assert.deepEqual([...new Set(trains.map(t => t.side))].sort(), ['A', 'C']);
  for (const { line, a, b, side } of trains)
    for (let s = a; s < b; s += 400) {
      const i = Math.round(s / STRIDE),
        [n, e] = [line.n[i], line.e[i]];
      assert.ok(!c.drowned(n, e));
      assert.equal(e < c.front(n), side === 'A');
    }
});

test('half-metre tiles are made from the measured metre ones and meet them', async () => {
  const { makeTile, FULL } = await import('../game/tiles.js');
  const was = globalThis.fetch,
    asked = [];
  // a slope that rises 1 cm for each metre north and 2 cm for each metre east, high above the floods
  globalThis.fetch = async url => {
    asked.push(url);
    const [k, i, j] = url
        .match(/(\d+)\/(-?\d+)\/(-?\d+)\.bin/)
        .slice(1)
        .map(Number),
      S = 128 * 2 ** k,
      a = new Uint16Array(FULL * FULL);
    for (let y = 0, o = 0; y < FULL; y++)
      for (let x = 0; x < FULL; x++, o++) a[o] = 14000 + ((j + 1) * S - (y * S) / 256 + 21000) * 1 + (i * S + (x * S) / 256 - 20000) * 2;
    return { ok: true, arrayBuffer: async () => a.buffer };
  };
  try {
    // far behind the line, where nothing is dug
    for (const [i, j] of [
      [160, -160],
      [161, -161],
    ]) {
      const h = await makeTile(0, i, j, 'x/', true);
      for (const [x, y] of [
        [0, 0],
        [256, 256],
        [101, 34],
        [57, 201],
      ]) {
        const n = (j + 1) * 128 - y / 2,
          e = i * 128 + x / 2;
        assert.ok(Math.abs(h[y * FULL + x] - (14000 + n + 21000 + (e - 20000) * 2)) <= 1, `${i},${j} at ${x},${y}`);
      }
    }
    assert.deepEqual([...new Set(asked)], ['x/1/80/-80.bin', 'x/1/80/-81.bin']);
  } finally {
    globalThis.fetch = was;
  }
});
test("the ground's graphics program can be written out before this front is loaded, to the letter", async () => {
  const { HERE, abroad } = await import('../game/soil.js');
  assert.deepEqual(await abroad(LINE), HERE);
});
test('brick and broken walls lie between the ruins, clear of streets and houses, and always in the same place', async () => {
  const { plan, setHouses } = await import('../game/towns.js'),
    { readFileSync } = await import('node:fs'),
    d = JSON.parse(readFileSync(new URL('../game/flanders/houses.json', import.meta.url))),
    lay = () => (setHouses(d), plan(c.TOWNS.find(t => t.name === 'Ypres'))),
    P = lay(),
    first = JSON.stringify(P.litter);
  assert.ok(P.litter.length > 1000, `${P.litter.length}`);
  for (const q of P.litter) for (const h of P.homes) assert.ok(Math.hypot(q.n - h.n, q.e - h.e) > Math.min(h.long, h.deep) / 2);
  assert.equal(JSON.stringify(lay().litter), first);
  assert.equal(plan(c.TOWNS.find(t => t.name === 'Poperinghe')).litter, undefined);
});

test('flat ground is drawn with few triangles, close to the full heights, without holes', async () => {
  const { makeTile, meshOf, sizeOf, FULL } = await import('../game/tiles.js'),
    { SLACK } = await import('../game/thin.js');
  const spots = { town: town('Ypres'), dunes: [17463, -7707], plain: [0, -6000] };
  for (const [name, [n, e]] of Object.entries(spots))
    for (const k of [0, 1, 3, 5, 8]) {
      const S = sizeOf(k),
        c = S / 256,
        h = await makeTile(k, Math.floor(e / S), Math.floor(n / S), '', false),
        { P, ix } = meshOf(h, k, 1),
        seen = new Uint8Array(FULL * FULL);
      let area = 0,
        worst = 0;
      const tris = ix.length / 3;
      for (let t = 0; t < ix.length; t += 3) {
        const [a, b, d] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3],
          xs = [P[a], P[b], P[d]].map(v => v / c),
          ys = [P[a + 2], P[b + 2], P[d + 2]].map(v => v / c);
        if (Math.min(...xs, ...ys) < 0 || Math.max(...xs, ...ys) > 256) continue; // the hem
        const A = (ys[1] - ys[0]) * (xs[2] - xs[0]) - (xs[1] - xs[0]) * (ys[2] - ys[0]);
        if (!A) continue;
        assert.ok(A > 0, 'every triangle faces up');
        area += A / 2;
        for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
          for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
            const u = ((ys[2] - ys[0]) * (x - xs[0]) - (xs[2] - xs[0]) * (y - ys[0])) / -A,
              v = ((xs[1] - xs[0]) * (y - ys[0]) - (ys[1] - ys[0]) * (x - xs[0])) / -A;
            if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
            seen[y * FULL + x] = 1;
            const z = P[a + 1] + u * (P[b + 1] - P[a + 1]) + v * (P[d + 1] - P[a + 1]);
            worst = Math.max(worst, Math.abs(z - (h[y * FULL + x] / 100 - 100)));
          }
      }
      assert.ok(Math.abs(area - 65536) < 1e-3, `${name} ${k}: covered once, ${area}`);
      assert.ok(seen.every(Boolean));
      assert.ok(worst < 3 * SLACK.height(k), `${name} ${k}: ${worst.toFixed(3)} m off`);
      assert.ok(tris < 131072 * 0.3, `${name} ${k}: ${tris} triangles`);
      if (process.env.SAY) console.log(name, k, worst.toFixed(3), SLACK.height(k), tris);
    }
});

test('the Yser meets the sea where the ground’s program is told, and runs over the beach there', async () => {
  const { crossing } = await import('../game/flanders/water.js'),
    [mouth, turn] = crossing(),
    p = c.RIVERS.find(r => r.name === 'Yser mouth').p;
  for (const d of [0, 60, 120]) {
    const e = mouth + turn * d,
      n = c.FL.shore(e) - d;
    let near = 1e9;
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]],
        u = b[0] - a[0],
        v = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((n - a[0]) * u + (e - a[1]) * v) / (u * u + v * v)));
      near = Math.min(near, Math.hypot(a[0] + u * t - n, a[1] + v * t - e));
    }
    assert.ok(near < 12, `${d} m inland the program puts the river ${near.toFixed(0)} m beside its bed`);
  }
});

test('the moat of Ypres holds water, and nothing stands in it, on the open beach or in the mouth of the Yser', async () => {
  const [n, e] = town('Ypres');
  assert.ok(c.FL.PONDS.length >= 8);
  for (const q of c.FL.PONDS) assert.ok(Math.hypot((q.n0 + q.n1) / 2 - n, (q.e0 + q.e1) / 2 - e) < 1200);
  for (const q of c.FL.PONDS) {
    let wet = 0;
    for (let a = q.n0; a < q.n1; a += 5) for (let b = q.e0; b < q.e1; b += 5) if (c.ponded(a, b) && !c.dryland(a, b)) wet += 25;
    assert.ok(wet > 800, `only ${wet} square metres of water`);
  }
  const { willows } = await import('../game/verge.js'),
    out = c.RIVERS.find(r => r.name === 'Yser mouth').p.at(-2);
  assert.ok(c.mouth(...out) && !c.dryland(...out));
  let r = 1;
  for (const [a, b] of willows(false, () => (r = (r * 16807) % 2147483647) / 2147483647))
    assert.ok(c.seaward(a, b) < -150 && !c.mouth(a, b), 'scrub in the water');
  for (let i = Math.floor((out[0] - 1500) / c.PIT); i < (out[0] + 100) / c.PIT; i++)
    for (let j = Math.floor((out[1] - 600) / c.PIT); j < (out[1] + 1000) / c.PIT; j++) {
      const p = c.pit(i, j);
      assert.ok(!p || !c.mouth(p.n, p.e, 10), 'a shell hole cuts the bank');
    }
});

test('the moat lies level in each stretch, its banks climb from the water, and neighbouring tiles agree', async () => {
  const { makeTile } = await import('../game/tiles.js'),
    old = globalThis.fetch,
    F = 257;
  // a made-up survey: a wall of 9 m wherever the map has the outer 6 m of the water, a wavy surface, a notch in the bank
  const survey = (n, e) => (c.ponded(n + 6, e - 6) ? 16.4 + 0.2 * Math.sin(n / 3) * Math.cos(e / 4) : Math.abs(n + 16000) < 8 ? 14 : 25);
  globalThis.fetch = async url => {
    const [k, i, j] = url.replace('.bin', '').split('/').slice(-3).map(Number),
      S = 128 * 2 ** k,
      h = new Uint16Array(F * F);
    for (let y = 0, o = 0; y < F; y++)
      for (let x = 0; x < F; x++, o++) h[o] = Math.round((survey((j + 1) * S - (y * S) / 256, i * S + (x * S) / 256) + 100) * 100);
    return { ok: true, arrayBuffer: async () => h.buffer };
  };
  try {
    let checked = 0;
    for (const q of c.FL.PONDS) {
      const levels = new Set(),
        edge = new Map();
      for (let i = Math.floor(q.e0 / 256); i <= Math.floor(q.e1 / 256); i++)
        for (let j = Math.floor(q.n0 / 256); j <= Math.floor(q.n1 / 256); j++) {
          const h = await makeTile(1, i, j, 'made-up/', true);
          for (let y = 0, o = 0; y < F; y++)
            for (let x = 0; x < F; x++, o++) {
              const n = (j + 1) * 256 - y,
                e = i * 256 + x;
              if (c.inPond(q, n, e)) levels.add(h[o]);
              if (x % 256 && y % 256) continue;
              const id = n + ',' + e;
              if (edge.has(id)) assert.equal(edge.get(id), h[o], `tiles differ at ${id}`);
              edge.set(id, h[o]);
              checked++;
            }
        }
      assert.equal(levels.size, 1, `${levels.size} heights in one stretch of water`);
      const l = [...levels][0] / 100 - 100;
      assert.ok(l > 16 && l < 16.8, `the water lies at ${l} m`);
    }
    assert.ok(checked > 2000);
  } finally {
    globalThis.fetch = old;
  }
});

test('pieces of one water share its level, and a gap between them is a dam', async () => {
  const { agree } = await import('../game/pools.js'),
    box = (e0, e1, size = 10) => ({
      n0: 0,
      n1: size,
      e0,
      e1,
      rings: [
        [
          [0, e0],
          [size, e0],
          [size, e1],
          [0, e1],
        ],
      ],
    });
  assert.deepEqual(agree([box(0, 50), box(50, 60), box(60, 70), box(200, 210)], [16, 16.3, 17.6, 16.2]), [16, 16, 16, 16.2]);
});
