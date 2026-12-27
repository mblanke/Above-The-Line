import test from 'node:test'; import assert from 'node:assert/strict';
import { TOWNS, FIELDS } from '../game/country.js'; import { plan } from '../game/towns.js';
test('towns: no house stands on a street, in another house or on an airfield', () => {
  let all = 0; for (const t of TOWNS) { const P = plan(t); all += P.homes.length; assert.ok(P.homes.length > 12, t.name + ' has ' + P.homes.length);
    for (const h of P.homes) assert.ok(Number.isFinite(h.n + h.e + h.turn + h.tall) && h.tall < 14 && h.long < 30, t.name);
    if (t.size > 2) continue; for (let i = 0; i < P.homes.length; i++) for (let j = i + 1; j < P.homes.length; j++) { const a = P.homes[i], b = P.homes[j]; assert.ok(Math.hypot(a.n - b.n, a.e - b.e) > 4.5, t.name + ' overlap'); } }
  const f = FIELDS.filescamp; for (const t of TOWNS) for (const h of plan(t).homes) if (Math.abs(h.n - f[0]) < 200) assert.ok(Math.abs(h.e - f[1]) > 150, t.name + ' is on the airfield'); assert.ok(all > 25000 && all < 60000, String(all));
});
test('Neuville-Saint-Vaast is ruined, Filescamp is not', () => { const share = n => { const p = plan(TOWNS.find(t => t.name === n)); return p.homes.filter(h => h.hurt).length / p.homes.length; }; assert.ok(share('Neuville-Saint-Vaast') > .6); assert.equal(share('Izel-lès-Hameau'), 0); });
test('how badly houses are hit: worst by the line, worse in the squares of Arras than at its western edge, nothing far behind', () => {
  const t = TOWNS.find(t => t.name === 'Arras'), mean = f => { const l = plan(t).homes.filter(f); return l.reduce((a, h) => a + h.harm, 0) / l.length; }; assert.ok(mean(h => Math.hypot(h.n + 3206, h.e + 1636) < 250) > 2 * mean(h => h.e < -2300));
  const share = n => { const p = plan(TOWNS.find(t => t.name === n)); return p.homes.filter(h => h.harm > 2).length / p.homes.length; }; assert.ok(share('Souchez') > .7); assert.ok(share('Boyelles') > .7, 'blown up in the German withdrawal'); for (const n of ['Douai', 'Aubigny-en-Artois', 'Carvin']) assert.equal(share(n), 0, n);
});
