// The same table as balance.mjs for the flights that stand alone: Flanders and its coast, the Somme, the famous fights and the two-seaters.
// node test/balance-single.mjs [flights of each, 6] [level, normal]    IDS=destroyers,monitors narrows it down; FROM=6 takes the seeds after the first six
// The careful one drops his bombs and takes his pictures the moment the cross is right; the clumsy one answers four tenths of a second late
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
const N = +process.argv[2] || 6, level = process.argv[3] || 'normal', from = +process.env.FROM || 0;
if (process.env.JOB) {
  const [set, id] = process.env.JOB.split(':'), make = set === 'flanders' ? (await import('../game/flanders/flights.js')).fly : set === 'somme' ? (await import('../game/somme/flights.js')).fly : set === 'famous' ? await import('../game/famous.js').then(q => (id, r) => new q.Famous(id, r)) : await import('../game/twoseat.js').then(q => (id, r) => new q.Sortie(id, r));
  const { Pilot, rng, dist } = await import('../game/sim.js'), { ground } = await import('../game/battle.js'), { LEVELS, aim, apply } = await import('../game/level.js'), { Clumsy } = await import('./clumsy.mjs');
  const got = [], o = LEVELS[level], DT = 1 / 60; for (let s = from + 1; s <= from + N; s++) for (const who of ['careful', 'clumsy']) {
    const r = rng(s * 31 + 7), m = make(id, r), me = m.me; if (who === 'clumsy') me.assist = true; apply(m, o, true); const p = who === 'careful' ? new Pilot(me, .7, r) : new Clumsy(me, rng(s)); let foe = null, look = 0, late = 0;
    for (let t = 0; t < 1500 && !m.done; t += DT) {
      if ((look -= DT) < 0) { look = 1; foe = m.foesLeft.sort((a, b) => dist(a.pos, me.pos) - dist(b.pos, me.pos))[0]; } const far = foe ? dist(foe.pos, me.pos) : 1e9, busy = (m.rack || m.camera) && !m.left, floor = ground(me.pos[0], me.pos[1]), way = m.left && m.goal, ward = m.watch?.find(q => !q.out) || m.ward, home = way ? [way[0], way[1], -Math.max(700, floor + 400)] : ward && !ward.out ? [ward.pos[0], ward.pos[1], ward.pos[2] - 150] : [me.pos[0], me.pos[1] - 3000 * (me.side === 'A' ? 1 : -1), -Math.max(900, floor + 400)];
      const to = busy ? [m.course[0], m.course[1], -Math.max(m.course[2], floor + 100)] : home, chase = foe && !foe.out && !busy && !((m.left || m.got || m.him?.out) && far > 500);
      late = busy && m.ready ? late + DT : 0; if (late > (who === 'careful' ? 0 : .4)) { m.work(); late = 0; }
      p.fine = busy; if (who === 'clumsy') p.step(chase && far < 1500 ? foe : null, busy ? to : chase ? foe.pos : to, DT, aim(o)); else if (!chase) p.go(to, DT, floor); else { p.think(foe, DT, floor); if (foe.raider && far > 130) me.trigger = false; }
      m.step(DT); m.b.take();
    }
    got.push({ who, how: m.result?.how || 'stuck', head: m.result?.head, down: !!me.crashed, T: m.b.t, claims: m.b.planes.filter(q => q.side !== me.side && q.creditTo === me).length });
  }
  process.stdout.write(JSON.stringify(got));
} else {
  const { WHEN: F } = await import('../game/flanders/when.js'), { WHEN: S } = await import('../game/somme/when.js'), { FAMOUS } = await import('../game/famous.js'), { JOBS } = await import('../game/twoseat.js'), real = q => Object.keys(q).filter(k => k !== 'free'), want = process.env.IDS?.split(',');
  const jobs = [...real(F).map(id => ['flanders', id, `flanders/${id}`]), ...real(S).map(id => ['somme', id, `somme-${S[id]}/${id}`]), ...real(FAMOUS).map(id => ['famous', id, '']), ...real(JOBS).map(id => ['crew', id, ''])].filter(j => !want || want.includes(j[1])), out = {}; let next = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (next < jobs.length) { const [set, id, at] = jobs[next++]; out[set + id] = await new Promise((done, bad) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), N, level], { env: { ...process.env, JOB: `${set}:${id}`, ATL_FRONT: at }, stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', q => s += q); c.on('exit', k => k ? (console.log(`${set} ${id} failed`), done([])) : done(JSON.parse(s))); }); } }));
  for (const [set, id] of jobs) for (const who of ['careful', 'clumsy']) { const l = out[set + id].filter(r => r.who === who), pc = f => String(Math.round(l.filter(f).length / l.length * 100)).padStart(4) + '%', mean = f => l.reduce((a, r) => a + f(r), 0) / l.length, heads = {}; for (const r of l) { const k = `${r.how}: ${r.head}`; heads[k] = (heads[k] || 0) + 1; }
    console.log(`${set} ${id}`.padEnd(20), who.padEnd(8), 'won', pc(r => r.how === 'won'), ' down', pc(r => r.down), (mean(r => r.T) / 60).toFixed(1).padStart(5), 'min  shot down', mean(r => r.claims).toFixed(1), ' ', Object.entries(heads).map(([k, n]) => `${n} ${k}`).join(' | ')); }
}
