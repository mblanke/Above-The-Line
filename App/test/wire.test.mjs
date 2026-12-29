// The line between two games: the code, the seals, strangers, and a pretend router. Nothing here leaves this computer
import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url),
  code = need('../shell/code.cjs'),
  { Wire, BIG } = need('../shell/wire.cjs'),
  router = need('../shell/router.cjs');

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 5000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(10)) if (f()) return;
  assert.fail('waited too long for ' + f);
};
const heard = () => {
  const l = [],
    f = (what, data) => l.push([what, data && what === 'packet' ? Buffer.from(data) : data]);
  f.list = l;
  f.has = w => l.some(q => q[0] === w);
  f.packets = () => l.filter(q => q[0] === 'packet').map(q => q[1].toString());
  return f;
};
const none = { port: 0, find: async () => null };
async function together(t) {
  const a = heard(), b = heard(), host = new Wire(a, none), guest = new Wire(b);
  t.after(() => Promise.all([host.close(), guest.close()]));
  const said = await host.host();
  await guest.join(said.code);
  await until(() => a.has('met') && b.has('met'));
  return { a, b, host, guest, said };
}

test('a code says where and carries a secret, and forgives how it is typed', () => {
  const said = { address: '203.0.113.77', port: 24917, secret: Buffer.from('0102030405', 'hex') }, c = code.write(said);
  assert.match(c, /^([0-9A-Z]{5}-){3}[0-9A-Z]{5}$/);
  assert.deepEqual(code.read(c), said);
  assert.deepEqual(code.read(` ${c.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o').replaceAll('1', 'l')}\n`), said);
  assert.equal(code.read(code.write({ port: 5, secret: said.secret })).address, code.HOME);
});
test('a letter typed wrong is nearly always caught, and rubbish is not a code', () => {
  let passed = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const c = code.write({ address: '198.51.100.4', port: 24917 });
    for (let k = 0; k < c.length; k++) if (c[k] !== '-') { n++; if (code.read(c.slice(0, k) + (c[k] === '7' ? '8' : '7') + c.slice(k + 1))) passed++; }
  }
  assert.ok(passed / n < 0.01, `${passed} of ${n} got through`);
  for (const bad of ['', 'hello', null, 5, {}, 'A'.repeat(20), 'U'.repeat(20), 'x'.repeat(1e6)]) assert.equal(code.read(bad), null);
  for (const address of ['255.255.255.255', '239.1.1.1', '0.1.2.3']) assert.equal(code.read(code.write({ address, port: 9 })), null, address);
});
test('two games meet with the code and talk both ways', async t => {
  const { a, b, host, guest, said } = await together(t);
  assert.equal(said.reach, 'home');
  for (let i = 0; i < 50; i++) { host.send(Buffer.from('h' + i)); guest.send(Buffer.from('g' + i)); }
  await until(() => a.packets().length === 50 && b.packets().length === 50);
  assert.equal(a.packets()[7], 'g7');
  const big = randomBytes(BIG);
  assert.equal(host.send(big), true);
  assert.equal(host.send(randomBytes(BIG + 1)), false, 'too long is not sent');
  await until(() => b.list.some(q => q[1]?.length === BIG));
  await guest.close();
  await until(() => a.has('lost'));
  assert.deepEqual(a.list.at(-1), ['lost', 'left']);
  const c = heard(), back = new Wire(c);
  t.after(() => back.close());
  await back.join(said.code);
  await until(() => c.has('met'));
});
test('a wrong secret gets no answer at all, and nor does a stranger', async t => {
  const a = heard(), host = new Wire(a, none);
  t.after(() => host.close());
  const said = code.read((await host.host()).code), b = heard(), guest = new Wire(b, { search: 900 });
  await guest.join(code.write({ ...said, secret: randomBytes(5) }));
  const s = dgram.createSocket('udp4'), got = [];
  t.after(() => s.close());
  s.on('message', m => got.push(m));
  for (let i = 0; i < 300; i++) {
    const m = randomBytes((i * 7) % 1400);
    if (i % 2 && m.length > 5) { m.write('ATL1'); m[4] = i % 5; }
    s.send(m, said.port, '127.0.0.1');
  }
  await until(() => b.has('failed'));
  assert.equal(got.length, 0);
  assert.deepEqual(a.list, []);
});
test('packets that are recorded, changed or played again do nothing', async t => {
  const a = heard(), b = heard(), host = new Wire(a, none), guest = new Wire(b);
  t.after(() => Promise.all([host.close(), guest.close()]));
  const said = await host.host(), port = code.read(said.code).port, kept = [];
  const put = guest.put.bind(guest);
  guest.put = (m, ...at) => { kept.push(Buffer.from(m)); put(m, ...at); };
  await guest.join(said.code);
  await until(() => a.has('met') && b.has('met'));
  guest.send(Buffer.from('once'));
  await until(() => a.packets().length === 1);
  const s = dgram.createSocket('udp4');
  t.after(() => s.close());
  for (const m of kept) {
    s.send(m, port, '127.0.0.1');
    if (m[4] === 3) for (let i = 5; i < m.length; i += 3) { const x = Buffer.from(m); x[i] ^= 1; s.send(x, port, '127.0.0.1'); }
  }
  await wait(200);
  assert.deepEqual(a.packets(), ['once']);
  assert.equal(host.peer.port, guest.sock.address().port, 'and nobody takes over the line');
  assert.ok(!kept.some(m => m.includes('once')), 'nothing goes over in the clear');
});
test('a third game with the same code has to wait', async t => {
  const { a, host, said } = await together(t), c = heard(), third = new Wire(c, { search: 900 });
  t.after(() => third.close());
  await third.join(said.code);
  await until(() => c.has('failed'));
  assert.equal(a.list.filter(q => q[0] === 'met').length, 1);
  assert.ok(host.peer);
});

// ---------- a pretend router ----------
async function pretend(t, { outside = '203.0.113.9', refuse = 0, location, description } = {}) {
  const calls = [], open = new Map();
  const web = http.createServer((q, r) => {
    let body = '';
    q.on('data', d => (body += d)).on('end', () => {
      if (q.method === 'GET') return r.end(description ?? '<root><device><serviceList><service><serviceType>urn:schemas-upnp-org:service:WANIPConnection:1</serviceType><controlURL>/ctl</controlURL></service></serviceList></device></root>');
      const name = /#(\w+)"/.exec(q.headers.soapaction)[1], v = k => new RegExp(`<${k}>([^<]*)`).exec(body)?.[1];
      calls.push(name);
      const no = c => { r.statusCode = 500; r.end(`<s:Fault><errorCode>${c}</errorCode></s:Fault>`); };
      if (name === 'AddPortMapping') {
        if (refuse && !(refuse === 725 && v('NewLeaseDuration') === '0')) return no(refuse);
        open.set(+v('NewExternalPort'), [v('NewInternalClient'), +v('NewInternalPort'), v('NewProtocol')]);
      }
      if (name === 'DeletePortMapping') open.delete(+v('NewExternalPort'));
      r.end(name === 'GetExternalIPAddress' ? `<a><NewExternalIPAddress>${outside}</NewExternalIPAddress></a>` : '<ok/>');
    });
  });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const u = dgram.createSocket('udp4');
  await new Promise(r => u.bind(0, '127.0.0.1', r));
  u.on('message', (m, f) => u.send(`HTTP/1.1 200 OK\r\nLOCATION: ${location ?? `http://127.0.0.1:${web.address().port}/d.xml`}\r\n\r\n`, f.port, f.address));
  t.after(() => { u.close(); web.close(); });
  return { calls, open, find: () => router.find({ at: ['127.0.0.1', u.address().port], from: ['127.0.0.1'], wait: 700 }) };
}
test('the router opens one port while a fight is open, and shuts it afterwards', async t => {
  const r = await pretend(t), host = new Wire(() => {}, { port: 0, find: r.find }), said = await host.host(), at = code.read(said.code);
  assert.equal(said.reach, 'internet');
  assert.equal(at.address, '203.0.113.9');
  assert.deepEqual([...r.open], [[at.port, ['127.0.0.1', at.port, 'UDP']]]);
  await host.close();
  assert.equal(r.open.size, 0);
});
test('a router that only knows openings without an end is asked again, and still shut', async t => {
  const r = await pretend(t, { refuse: 725 }), host = new Wire(() => {}, { port: 0, find: r.find });
  assert.equal((await host.host()).reach, 'internet');
  await host.close();
  assert.equal(r.open.size, 0);
});
test('when the router says no, or the address is shared by the provider, the code is for this home and says why', async t => {
  for (const [how, why] of [[{ refuse: 606 }, 'refused'], [{ outside: '100.72.1.5' }, 'shared'], [{ outside: '192.168.0.2' }, 'shared'], [{ outside: 'rubbish' }, 'shared'], [{ location: 'http://203.0.113.50/x' }, 'none'], [{ location: 'file:///c:/x' }, 'none'], [{ description: '<service><serviceType>urn:schemas-upnp-org:service:WANIPConnection:1</serviceType><controlURL>http://203.0.113.50/x</controlURL></service>' }, 'none'], [{ description: 'x'.repeat(5e5) }, 'none']]) {
    const r = await pretend(t, how), host = new Wire(() => {}, { port: 0, find: r.find }), said = await host.host();
    assert.deepEqual([said.reach, said.why, r.open.size], ['home', why, 0], JSON.stringify(how).slice(0, 90));
    await host.close();
  }
});
