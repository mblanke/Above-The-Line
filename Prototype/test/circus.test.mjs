// The Flying Circus: a campaign that is complete, sourced and honest about where it is flown, and the day Richthofen was killed
import test from 'node:test'; import assert from 'node:assert/strict';
import { TYPES } from '../game/sim.js'; import { CIRCUS as C, COATS } from '../game/circus.js'; import { LIVERIES } from '../game/jasta.js'; import { LIVERIES as FRENCH } from '../game/lafayette.js'; import { Mission, fresh, settle } from '../game/campaign.js'; import { front, ground } from '../game/country.js';
import { Pilot, rng } from '../game/sim.js'; import { drive, nearest } from '../game/command.js';
import { FITS } from '../game/cockpits.js'; import { dayOf } from '../game/news.js';
const idx = id => C.missions.findIndex(m => m.id === id), R = 'Richthofen', painted = l => l in LIVERIES || l in COATS || l in FRENCH || l === 'triplane_red';
test('the campaign is complete: people, paint, sources, dates, cockpits', () => {
  const parts = C.parts.map(p => idx(p.start)); assert.deepEqual(parts, [...parts].sort((a, b) => a - b)); assert.equal(parts[0], 0); assert.ok(idx(C.vacancy) > 0); let last = -Infinity;
  assert.equal(new Set(C.missions.map(m => m.id)).size, C.missions.length);
  for (const d of C.missions) {
    assert.ok(d.flight.includes(d.lead) && d.flight.every(m => m in C.skill), d.id); assert.ok(d.fact && d.src.length && d.src.every(k => C.sources[k]), d.id); assert.ok(['documented', 'reconstructed', 'generated'].includes(d.tag), d.id);
    assert.ok(d.where && /Arras|map|south|east|Marne|Aisne|Somme/.test(d.moved), d.id + ' says where it really was'); for (const [n, e] of d.points) assert.ok(Math.abs(n) < 21000 && Math.abs(e) < 19000, d.id); assert.ok(dayOf(d.date) >= last, d.id + ' comes in order'); last = dayOf(d.date);
    assert.ok(TYPES[d.ride || C.type] && FITS[d.ride || C.type], d.id); for (const f of d.foes) assert.ok(TYPES[f[0]], d.id + ' ' + f[0]); if (d.foeLivery) assert.ok(painted(d.foeLivery), d.id); for (const l of Object.values(d.livery || {})) assert.ok(painted(l), d.id + ' ' + l);
    const i = idx(d.id), part = C.parts.findLast((_, k) => parts[k] <= i); for (const m of d.flight) { if (part.until?.[m]) assert.ok(i < idx(part.until[m]), `${m} had gone by ${d.id}`); if (part.since?.[m]) assert.ok(i >= idx(part.since[m]), `${m} had not come by ${d.id}`); }
    assert.ok(!d.flight.includes(R) || i <= idx('april21'), 'Richthofen flies in ' + d.id);
  }
  for (const m of C.roster) assert.ok(C.skill[m], m); for (const l of Object.values(C.livery)) assert.ok(painted(l), l); for (const c of ['white', 'yellow', 'black', 'blue', 'green']) assert.ok(COATS[C.paint + c], c); for (const [name, url] of Object.values(C.sources)) assert.ok(name && /^https:/.test(url));
});
const DT = 1 / 60;
function fly(id, seed, watch) {
  const r = rng(seed), m = new Mission(C.missions[idx(id)], r, {}, false, 1, C), p = new Pilot(m.me, .7, r), words = []; let look = 0, foe = null;
  while (!m.done && m.b.t < 920) { if ((look -= DT) < 0) { look = 1; foe = nearest(m); } drive(m, p, foe, DT); m.step(DT); watch?.(m); words.push(...m.b.take().filter(e => e.kind === 'word').map(e => e.text)); } return { m, words };
}
test('Richthofen cannot be lost before 21 April, and the reader is told how he came home', () => {
  const { m } = fly('hangard', 7, m => { const p = m.b.planes.find(q => q.pilot === R); if (!p.out && m.b.t > 20) p.kill('test'); }); assert.ok(m.done.walked.includes(R)); assert.ok(!m.done.lost.includes(R));
  const s = fresh(), news = settle(s, m.done, C); assert.ok(news.some(n => /Richthofen came down/.test(n))); assert.ok(!s.lost[R]);
});
test('on 21 April he goes after the Camel, crosses the lines, and does not come back', () => {
  let story = 0; for (const seed of [31, 62, 93, 124]) { let deep = -1e9, low = 1e9; const { m, words } = fly('april21', seed, m => { const p = m.b.planes.find(q => q.pilot === R); if (p && !p.out) { deep = Math.max(deep, front(p.pos[0]) - p.pos[1]); low = Math.min(low, p.alt - ground(p.pos[0], p.pos[1])); } });
    assert.ok(m.done.lost.includes(R), 'seed ' + seed); if (process.env.TELL) console.log(seed, m.done.fate, Math.round(deep), Math.round(low), Math.round(m.b.t), words); if (words.some(w => /running for home/.test(w)) && words.some(w => /very low/.test(w)) && deep > 1000 && low < 350) story++; }
  assert.ok(story >= 2, 'the story was seen in ' + story + ' of 4 flights');
});
