// What the page can ask of the line, and that an old line never speaks to a new page
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { friend } = require('../shell/friend.cjs'), { Wire } = require('../shell/wire.cjs');

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 5000) => { for (const t = Date.now(); !f(); await wait(10)) if (Date.now() - t > ms) throw new Error('never happened: ' + f); };
const side = (opts = {}) => { const heard = []; return { heard, line: friend((...a) => heard.push(a), t => new Wire(t, { port: 0, find: async () => null, ...opts })) }; };

test('two pages meet, talk, and the one who stops is missed', async () => {
  const a = side(), b = side(), open = await a.line.host({});
  assert.equal(open.reach, 'home');
  assert.deepEqual(await b.line.join(open.code), {});
  await until(() => a.heard.some(h => h[0] === 'met') && b.heard.some(h => h[0] === 'met'));
  a.line.send(new Uint8Array([1, 2, 3]));
  await until(() => b.heard.some(h => h[0] === 'packet'));
  assert.deepEqual([...b.heard.find(h => h[0] === 'packet')[1]], [1, 2, 3]);
  a.line.send('text'); a.line.send(new Uint8Array(5000)); a.line.send(null);      // refused, not thrown
  await b.line.stop();
  await until(() => a.heard.some(h => h[0] === 'lost' && h[1] === 'left'));
  assert.ok(a.line.open && !b.line.open);
  await a.line.stop();
  assert.ok(!a.line.open);
});
test('mistakes come back as words, not as errors', async () => {
  const a = side({ search: 300 });
  assert.deepEqual(await a.line.join('nonsense'), { error: 'code' });
  assert.deepEqual(await a.line.join(undefined), { error: 'code' });
  assert.deepEqual(await a.line.host({ address: '999.1.1.1' }), { error: 'address' });
  assert.ok(!a.line.open);
  const h = side(), { code } = await h.line.host(); await h.line.stop();
  await a.line.join(code);
  await until(() => a.heard.some(e => e[0] === 'failed'));
  assert.ok(!a.line.open);
});
