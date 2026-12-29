// A clumsy player on the keys: somebody in his first hour. He sees everything late, holds a key too long, pulls as hard as he can, stays at full throttle, shoots from too far and hardly ever looks at the ground.
// His keys go through KeyStick and the same smoothing as in game.js, so he feels what the keys really do. No graphics.
// node test/clumsy.mjs [flights of each, 4] [levels, easy,gentle,normal]   WAR=sixty,fa62 and FIRST=5 (missions of each campaign) narrow it down. ALONE=1 leaves out the lookout (lookout.js). WHY=1 prints every flight that went wrong
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { Mission, SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js';
import { ground } from '../game/battle.js'; import { KeyStick, aimAt } from '../game/keys.js'; import { Lookout } from '../game/lookout.js'; import { LEVELS, aim, apply, ease } from '../game/level.js'; import { clamp, dist, rng } from '../game/sim.js';

export const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23];
const DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Clumsy {
  // late: seconds before he answers what he sees. hold: the shortest time a key stays down
  // fine: he is over a sight and tries to fly gently (balance-single.mjs)
  constructor(me, rand, { late = .45, hold = .3 } = {}) { Object.assign(this, { me, rand, late, hold, seen: [], next: 0, t: 0, kx: 0, ky: 0, until: [0, 0], fire: false, stick: [0, 0], keys: new KeyStick(), lookout: process.env.ALONE ? null : new Lookout() }); }
  // Where a point is from the seat: to the right, up, and how far off the nose
  look(at) { const l = this.me.local(at), L = Math.hypot(...l) || 1; return { right: l[1] / L, up: -l[2] / L, off: Math.acos(clamp(l[0] / L)), R: L }; }
  // foe: the enemy he is after. mark: where the marker points. help: how much the keys aim for him
  step(foe, mark, dt, help = 1) {
    const me = this.me; this.t += dt; if (me.crashed) return; me.throttle = 1;
    if ((this.next -= dt) < 0) { this.next = .1; const up = me.alt - ground(me.pos[0], me.pos[1]); this.seen.push({ t: this.t, phi: me.phi, th: me.th, up, sink: me.v[2], foe: foe && { ...this.look(foe.pos), aim: aimAt(me, foe).off }, mark: mark && { ...this.look(mark), turn: wrap(Math.atan2(mark[1] - me.pos[1], mark[0] - me.pos[0]) - me.psi), above: -mark[2] - me.alt } }); }
    while (this.seen.length > 1 && this.seen[1].t <= this.t - this.late) this.seen.shift();
    const s = this.seen[0]; let kx = 0, ky = 0; this.fire = false;
    if (s && s.up < (this.fine ? 90 : 170) && s.sink > 4) { kx = Math.abs(s.phi) > .5 ? -Math.sign(s.phi) : 0; ky = Math.abs(s.phi) < 1.2 ? 1 : 0; }      // the ground, seen far too late
    // something on the ground, or somebody ahead who flies straight on: nobody rolls on his back for that. He banks towards it, pushes or pulls, and overdoes both
    else if (s?.foe && foe && (foe.smoke || s.foe.off < .9 && Math.abs(foe.phi) < .45 && foe.nz < 1.4)) { const f = s.foe, side = Math.atan2(f.right * Math.cos(s.phi) - f.up * Math.sin(s.phi), 1), high = f.up * Math.cos(s.phi) + f.right * Math.sin(s.phi), want = Math.abs(side) > .06 ? Math.sign(side) * .6 : 0; kx = Math.abs(want - s.phi) > .25 ? Math.sign(want - s.phi) : 0; ky = Math.abs(high) > .05 ? Math.sign(high) : 0; this.fire = f.R < (foe.smoke ? 700 : 450) && f.aim < .14; }
    else if (s?.foe) { const f = s.foe, lean = Math.atan2(f.right, f.up); if (f.off > .2) { kx = Math.abs(lean) > .5 ? Math.sign(lean) : 0; ky = Math.abs(lean) < 1.1 ? 1 : 0; } else { kx = Math.abs(f.right) > .05 ? Math.sign(f.right) : 0; ky = Math.abs(f.up) > .05 ? Math.sign(f.up) : 0; } this.fire = f.R < 450 && f.aim < .14; }
    else if (s?.mark) { const m = s.mark, [slack, bank, near] = this.fine ? [.04, .3, .12] : [.25, .9, .35], want = Math.abs(m.turn) > slack ? Math.sign(m.turn) * bank : 0; kx = Math.abs(want - s.phi) > near ? Math.sign(want - s.phi) : 0; ky = want && Math.abs(s.phi) > .5 ? 1 : m.above > 120 && s.th < .12 ? 1 : m.above < -200 && s.th > -.15 ? -1 : 0; }
    // a key goes down for at least a moment, and stays down
    if (this.t > this.until[0] && kx !== this.kx) { this.kx = kx; this.until[0] = this.t + this.hold * (.7 + this.rand() * .6); } if (this.t > this.until[1] && ky !== this.ky) { this.ky = ky; this.until[1] = this.t + this.hold * (.7 + this.rand() * .6); }
    let [x, y, z] = this.keys.step(this.kx, this.ky, me, foe, dt, me.assist && !me.dead ? help : 0); const k = Math.min(1, dt * 14); if (this.lookout) [x, y] = this.lookout.hands(me, x, y, dt); this.stick[0] += (x - this.stick[0]) * k; this.stick[1] += (y - this.stick[1]) * k; me.stick.roll = this.stick[0]; me.stick.pitch = this.stick[1]; me.stick.yaw += (z - me.stick.yaw) * Math.min(1, dt * 6); me.trigger = this.fire; if (me.jam) me.clearJam?.();
  }
}
// The enemy he would go after: the nearest he can make out, and one before him sooner than one behind
// A balloon he has been sent to burn hangs still
const gas = q => ({ q, pos: q.pos, v: [0, 0, 0], phi: 0, nz: 1, get out() { return q.out; } });
// Going round and round it he would never get his nose on it. After half a minute of that he sees it, flies straight on, and comes back from further off
export const pick = m => {
  const me = m.me, q = !m.home && m.b.balloons.find(q => !q.out && dist(q.pos, me.pos) < 1100), f = fighter(m); if (!q || f && dist(f.pos, me.pos) < 350) return f; const R = dist(q.pos, me.pos), c = me.rounding ||= { t: 0, away: false };
  if (R > 400 || me.fired0 !== me.rounds) { c.t = m.b.t; me.fired0 = me.rounds; } if (!c.away && m.b.t - c.t > 30) c.away = true; if (c.away && R > 750) c.away = false; return c.away ? null : gas(q);
};
// The smoke he has to fire into: he points the nose at it from a kilometre away, and flies on for a while after each pass
const smoking = q => Object.assign(gas(q), { smoke: true });
export const smoke = m => {
  const g = m.def.job === 'strafe' && !m.home && m.goals.find(g => !g.seen), me = m.me; if (!g) return null; const R = Math.hypot(g.at[0] - me.pos[0], g.at[1] - me.pos[1]), up = me.alt - ground(me.pos[0], me.pos[1]);
  if (g.off ? R > 1300 : R < 170 || up < 120) g.off = !g.off; return g.off ? null : R < 1900 ? smoking({ pos: [g.at[0], g.at[1], -ground(g.at[0], g.at[1])], out: false }) : null;
};
// Where he flies when nobody is about: straight on after a pass, low, and else to the marker
export const course = m => { if (m.me.rounding?.away && !m.home) { const { pos: p, v } = m.me; return [p[0] + v[0] * 40, p[1] + v[1] * 40, p[2]]; } const g = m.goals?.find(g => !g.seen), me = m.me; if (m.def.job !== 'strafe' || !g || m.home) return m.target; const h = -(ground(g.at[0], g.at[1]) + 400); return g.off ? [me.pos[0] + me.v[0] * 40, me.pos[1] + me.v[1] * 40, h] : [g.at[0], g.at[1], h]; };
const fighter = m => m.foesLeft.filter(f => dist(f.pos, m.me.pos) < (m.home ? 400 : 1100)).sort((a, b) => dist(a.pos, m.me.pos) - dist(b.pos, m.me.pos))[0];
export function fly(war, def, id, seed, opt) {
  const o = LEVELS[id], m = new Mission(def, rng(seed), {}, false, ease(o), war), me = m.me; me.assist = true; apply(m, o); me.assist = true;
  const p = new Clumsy(me, rng(seed + 5), opt), log = { first: 0, quiet: 0, stall: 0, hit: 0, far: 0, home: 0, goal: 0 }; let foe = null, look = 0, calm = 0, T = 0;
  while (!m.done && m.b.t < 920) {
    if ((look -= DT) < 0) { look = .5; foe = pick(m); const g = !(foe && dist(foe.pos, me.pos) < 300) && smoke(m); if (g) foe = g; else if (foe && m.goals.some(g => g.off)) foe = dist(foe.pos, me.pos) < 300 ? foe : null; } p.step(foe?.out ? null : foe, course(m), DT, aim(o)); m.step(DT); m.b.take(); T = m.b.t;
    if (foe) { log.first ||= T; calm = 0; } else log.quiet = Math.max(log.quiet, calm += DT); if (me.gone > .6) log.stall += DT; if (m.home) log.home ||= T; if (me.crashed) log.down ??= T;
  }
  const d = m.done, by = me.lastHit; return { war: war.id, mission: def.id, job: def.job || 'patrol', level: id, seed, fate: d?.fate || 'stuck', ok: !!d?.ok, cause: me.cause || (me.crashed ? '?' : ''), T, claims: d?.claims.length || 0, broke: !!me.broken, hp: { ...me.hp }, mine: me.hitsMade, fired: d?.fired, by: by?.type, ...log };
}
if (!isMainThread && !workerData?.dogfight) parentPort.on('message', ([w, d, id, seed]) => parentPort.postMessage(fly(WARS[w], WARS[w].missions[d], id, seed)));
else if (isMainThread && process.argv[1]?.endsWith('clumsy.mjs')) {
  const N = +process.argv[2] || 4, ids = (process.argv[3] || 'easy,gentle,normal').split(','), wars = process.env.WAR?.split(','), first = +process.env.FIRST || 5, jobs = [], got = [];
  WARS.forEach((w, i) => { if (!wars || wars.includes(w.id)) w.missions.slice(0, first).forEach((_, d) => { for (const id of ids) for (let s = 1; s <= N; s++) jobs.push([i, d, id, s * 31 + d]); }); }); let next = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise((done, bad) => { const w = new Worker(new URL(import.meta.url)), more = () => next < jobs.length ? w.postMessage(jobs[next++]) : (w.terminate(), done()); w.on('error', bad); w.on('message', r => { got.push(r); more(); }); more(); })));
  const pc = (l, f) => (l.filter(f).length / l.length * 100).toFixed(0).padStart(3) + '%', mean = (l, f) => { const v = l.map(f).filter(q => q); return (v.reduce((a, b) => a + b, 0) / (v.length || 1)).toFixed(0).padStart(4); }, bad = r => r.fate !== 'home';
  const row = (name, l) => console.log(name.padEnd(28), 'won', pc(l, r => r.ok), ' down', pc(l, bad), ' early', pc(l, r => bad(r) && r.down < 150), ' wing off', pc(l, r => r.broke), ' first enemy', mean(l, r => r.first), 's  longest quiet', mean(l, r => r.quiet), 's  stalled', mean(l, r => r.stall), 's  lasts', mean(l, r => r.T), 's  claims', (l.reduce((s, r) => s + r.claims, 0) / l.length).toFixed(1));
  for (const id of ids) row(id, got.filter(r => r.level === id));
  for (const w of WARS) for (const d of w.missions.slice(0, first)) { const l = got.filter(r => r.war === w.id && r.mission === d.id); if (l.length) row(`${w.id} ${d.id} ${d.job || ''}`, l); }
  const why = {}; for (const r of got) if (bad(r)) { const k = `${r.level}: ${r.fate}, ${r.cause}`; why[k] = (why[k] || 0) + 1; } console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}  ${k}`).join('\n'));
  if (process.env.WHY) for (const r of got) if (bad(r) || !r.ok) console.log(JSON.stringify(r));
}
