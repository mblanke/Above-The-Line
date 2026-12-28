import test from 'node:test'; import assert from 'node:assert/strict';
import { makeTile, even, sizeOf, FULL } from '../game/tiles.js'; import { FIELDS } from '../game/country.js';

// A measured tile that is flat at 20 m, as the files on disk hold it
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new Uint16Array(FULL * FULL).fill(12000).buffer });
const at = async (n, e, k = 1) => { const S = sizeOf(k), i = Math.floor(e / S), j = Math.floor(n / S), h = await makeTile(k, i, j, '', true), c = S / 256; return h[Math.round(((j + 1) * S - n) / c) * FULL + Math.round((e - i * S) / c)] / 100 - 100; };

test('the field at La Brayelle is even, whatever was dug there since, and runs into the land round it', async () => {
  const [N, E] = FIELDS.brayelle;
  for (const [n, e] of [[152, 235], [152, -365], [-300, 420], [0, 0]]) for (const k of [0, 1, 4]) assert.ok(Math.abs(await at(N + n, E + e, k) - even('brayelle', N + n, E + e)) < .25, `${n} ${e} at fineness ${k}`);
  assert.ok(Math.abs(await at(N, E + 700) - 20) < .05); let worst = 0, was = null; for (let e = 430; e < 620; e += 5) { const y = await at(N + 150, E + e); if (was !== null) worst = Math.max(worst, Math.abs(y - was) / 5); was = y; } assert.ok(worst < .16, `slope at the edge ${worst}`);
});
test('Filescamp keeps the measured ground', async () => { const [N, E] = FIELDS.filescamp; assert.ok(Math.abs(await at(N + 100, E) - 20) < .05); });
