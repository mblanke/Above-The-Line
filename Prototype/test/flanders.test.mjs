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
  for (const n of ['Ypres', 'Poperinghe', 'Nieuport', 'Furnes', 'Dunkirk'].filter(n => c.TOWNS.some(t => t.name === n))) assert.ok(town(n)[1] < c.front(town(n)[0]), n);
  for (const n of ['Ostend', 'Roulers', 'Menin', 'Passchendaele', 'Bisseghem', 'Dixmude'].filter(n => c.TOWNS.some(t => t.name === n))) assert.ok(town(n)[1] > c.front(town(n)[0]), n);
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
          if (!foe || foe.out || i % 240 === 0) foe = m.foesLeft.sort((a, b) => Math.hypot(...a.pos.map((q, j) => q - m.me.pos[j])) - Math.hypot(...b.pos.map((q, j) => q - m.me.pos[j])))[0];
          const far = foe ? Math.hypot(...foe.pos.map((q, j) => q - m.me.pos[j])) : 1e9;
          // once the work is done he goes home, and turns only on somebody who has caught him
          if (foe && !foe.out && !((m.left || m.him?.out) && far > 500)) {
            p.think(foe, 1 / 120, floor);
            if (foe.raider && far > 130) m.me.trigger = false; // goes in close, as the briefing says
          }
          else p.go([m.me.pos[0], m.me.pos[1] - 3000, -Math.max(900, floor + 400)], 1 / 120, floor);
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
    const [k, i, j] = url.match(/(\d+)\/(-?\d+)\/(-?\d+)\.bin/).slice(1).map(Number),
      S = 128 * 2 ** k,
      a = new Uint16Array(FULL * FULL);
    for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) a[o] = 14000 + ((j + 1) * S - (y * S) / 256 + 21000) * 1 + (i * S + (x * S) / 256 - 20000) * 2;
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

test('measured ground is drawn every metre at the front, and every second metre elsewhere', async () => {
  globalThis.document ??= { baseURI: 'http://localhost/' };
  const { Stream } = await import('../game/stream.js'),
    { sizeOf } = await import('../game/tiles.js');
  const levels = {};
  for (let k = 1; k <= 9; k++) {
    const R = k > 4 ? 2 ** (9 - k) : 15 * 2 ** (4 - k);
    levels[k] = [-R, R, -R, R];
  }
  const s = new Stream('http://localhost/', { cells: 256, root: 9, split: true, levels }, 1);
  s.ready = () => true;
  s.pick = function (t, n, e, alt) {
    t.mesh = {};
    return Stream.prototype.pick.call(this, t, n, e, alt);
  };
  // tiles drawn from 80 m up, by level; together they must cover the world once
  const drawn = (n, e) => {
    s.show = [];
    for (const i of [-1, 0]) for (const j of [-1, 0]) s.pick(s.tile(9, i, j), n, e, 80);
    assert.equal(
      s.show.reduce((a, t) => a + sizeOf(t.k) ** 2, 0),
      4 * sizeOf(9) ** 2,
    );
    return s.show.map(t => t.k);
  };
  const [wn, we] = town('Ypres');
  // the first trenches met going east from Ypres
  let east = we;
  while (c.belt(wn, east) > 100 && east < 29000) east += 50;
  assert.ok(east < 29000);
  assert.equal(Math.min(...drawn(0, -6000)), 2);
  assert.equal(Math.min(...drawn(wn, we)), 2);
  assert.equal(Math.min(...drawn(wn, east)), 0);
});
