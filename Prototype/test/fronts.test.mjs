// The line near Arras at each of its dates (artois.js). The line is chosen when the game loads, so each is looked at in a program of its own
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LINES, frontFor, lineOf, stamp } from '../game/when.js';

const G = '../game/';
// Who held what, with the source in docs/front.md: A the Allies, C the Germans
const HELD = {
  1915: ['Vermelles Mazingarbe Bully-les-Mines Aix-Noulette Carency Neuville-Saint-Vaast Écurie Roclincourt Arras Agny Wailly Berles-au-Bois Bienvillers-au-Bois', 'Loos-en-Gohelle Hulluch Liévin Angres Souchez Givenchy-en-Gohelle Thélus Beaurains Ficheux Ransart Monchy-au-Bois Bapaume'],
  1916: ['Loos-en-Gohelle Vermelles Souchez Neuville-Saint-Vaast Roclincourt Arras Agny Wailly Berles-au-Bois Bienvillers-au-Bois', 'Hulluch Lens Liévin Givenchy-en-Gohelle Thélus Beaurains Ficheux Ransart Monchy-au-Bois Bapaume'],
  april: ['Souchez Neuville-Saint-Vaast Roclincourt Beaurains Croisilles Écoust-Saint-Mein Bapaume', 'Lens Liévin Thélus Vimy Neuville-Vitasse Monchy-le-Preux Bullecourt'],
  after: ['Liévin Givenchy-en-Gohelle Vimy Willerval Bailleul-Sir-Berthoult Fampoux Monchy-le-Preux Wancourt Héninel Croisilles Noreuil Lagnicourt', 'Lens Avion Méricourt Arleux-en-Gohelle Oppy Gavrelle Rœux Guémappe Chérisy Fontaine-lès-Croisilles Bullecourt Quéant'],
  summer: ['Liévin Avion Vimy Arleux-en-Gohelle Gavrelle Rœux Monchy-le-Preux Guémappe Bullecourt Croisilles', 'Lens Méricourt Fresnoy Oppy Plouvain Pelves Chérisy Fontaine-lès-Croisilles Riencourt-lès-Cagnicourt Quéant'],
  spring18: ['Avion Vimy Willerval Bailleul-Sir-Berthoult Fampoux Feuchy Arras Beaurains Ayette Berles-au-Bois', 'Lens Oppy Gavrelle Rœux Monchy-le-Preux Neuville-Vitasse Hénin-sur-Cojeul Boyelles Hamelincourt Moyenneville Bapaume Achiet-le-Grand'],
  autumn18: ['Gavrelle Rœux Plouvain Monchy-le-Preux Vis-en-Artois Dury Cagnicourt Quéant Inchy-en-Artois Hermies', 'Lens Douai Marquion Lécluse Bourlon Écourt-Saint-Quentin'],
};
const LOOK = `
import assert from 'node:assert/strict';
const c = await import('${new URL(G, import.meta.url)}country.js'), b = await import('${new URL(G, import.meta.url)}batteries.js'), t = await import('${new URL(G, import.meta.url)}traffic.js'), w = await import('${new URL(G, import.meta.url)}towns.js');
const [A, C] = JSON.parse(process.env.HELD), off = n => { const [y, x] = c.town(n); return x - c.front(y); };
for (const n of A.split(' ')) assert.ok(off(n) < 0, n + ' should be Allied, lies ' + off(n).toFixed(0) + ' m east of the line');
for (const n of C.split(' ')) assert.ok(off(n) > 0, n + ' should be German, lies ' + off(n).toFixed(0) + ' m east of the line');
for (let n = -24900; n < 24900; n += 50) { const e = c.front(n); assert.ok(Math.abs(e) < 23500, 'on the map at ' + n); assert.ok(Math.abs(c.front(n + 50) - e) < 200, 'no jump at ' + n); }
for (const f of ['filescamp', 'brayelle', 'roucourt']) assert.ok(Math.abs(c.FIELDS[f][1] - c.front(c.FIELDS[f][0])) > 8000, f + ' is too near the line');
for (const g of b.BATTERIES) assert.equal(g.e < c.front(g.n) ? 'A' : 'C', g.side);
assert.ok(b.BATTERIES.length > 60 && b.KITES.length > 8 && t.trains.length > 5 && t.columns.length > 50);
// every mission of this time starts in reach of its goal, on the map, and the detailed land holds its whole way
const { Mission } = await import('${new URL(G, import.meta.url)}campaign.js'), { heart } = await import('${new URL(G, import.meta.url)}heart.js'), { lineOf } = await import('${new URL(G, import.meta.url)}when.js');
let flights = 0; for (const [file, name] of [['campaign', 'SIXTY'], ['jasta', 'JASTA'], ['lafayette', 'LAFAYETTE'], ['douai', 'DOUAI'], ['hawker', 'HAWKER'], ['circus', 'CIRCUS']]) { const war = (await import('${new URL(G, import.meta.url)}' + file + '.js'))[name]; for (const d of war.missions.filter(d => lineOf(d.date) === process.env.ATL_FRONT.slice(6))) {
  flights++; const m = new Mission(d, () => .5, {}, false, 1, war), h = heart(m), P = d.points.map(p => [p[0], c.front(p[0]) + p[1]]); for (const p of [m.me.pos, ...P]) { assert.ok(Math.max(Math.abs(p[0]), Math.abs(p[1])) < 24500, d.id + ' is on the map'); assert.ok(Math.abs(p[0] - h[0]) < 5500 && Math.abs(p[1] - h[1]) < 5500, d.id + ' lies in the detailed land'); }
  assert.ok(Math.hypot(P[0][0] - m.me.pos[0], P[0][1] - m.me.pos[1]) < 8500, d.id + ' starts ' + Math.hypot(P[0][0] - m.me.pos[0], P[0][1] - m.me.pos[1]).toFixed(0) + ' m from its goal'); if (war.side === 'A') assert.ok(d.points[0][1] < 9000, d.id + ' is too deep to come home from');
} }
console.log(JSON.stringify({ flights, guns: b.BATTERIES.length, kites: b.KITES.length, trains: t.trains.length, columns: t.columns.length, blown: c.TOWNS.filter(w.blown).length, ruined: c.TOWNS.filter(q => w.ruined(q) > .5).length, old: c.TRENCHES.filter(q => q.old).length, vimy: +w.ruined(c.TOWNS.find(q => q.name === 'Vimy')).toFixed(2) }));
`;
test('dates find their line', () => {
  assert.equal(stamp('Before 5 January 1916, afternoon'), 19160105);
  for (const [d, l] of [['21 September 1915', '1915'], ['10 October 1915', '1916'], ['17 March 1917', '1916'], ['8 April 1917', 'april'], ['11 April 1917', 'april'], ['13 April 1917, morning', 'after'], ['Late April 1917', 'after'], ['June 1917', 'summer'], ['21 March 1918', 'summer'], ['21 April 1918', 'spring18'], ['3 September 1918', 'autumn18'], ['', 'april']]) assert.equal(lineOf(d), l, d);
  assert.equal(frontFor({}, { date: '1 May 1917' }), 'arras-after');
});
for (const [line] of LINES)
  test(`the line of ${line} leaves each village on the right side`, async () => {
    const out = await new Promise((ok, no) =>
      execFile(process.execPath, ['--input-type=module', '-e', LOOK], { cwd: fileURLToPath(new URL('.', import.meta.url)), env: { ...process.env, ATL_FRONT: 'arras-' + line, HELD: JSON.stringify(HELD[line]) } }, (e, o, err) => (e ? no(Error(err.split('\n').find(l => /Error/.test(l)) || err)) : ok(o))),
    );
    console.log(line, out.trim());
  });
