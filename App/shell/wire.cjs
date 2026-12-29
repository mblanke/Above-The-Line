// The line between two games, straight from one computer to the other over UDP. No server of ours or of anybody else is involved.
//
// The code (code.cjs) carries a secret. Both sides prove that they know it before anything else is listened to, agree on fresh keys (X25519), and from then on every
// packet is sealed (AES-256-GCM) and numbered. Anything that is not sealed with those keys is thrown away unread and never answered, so to a stranger the port is silent.
// What the friend's game says inside the packets is not trusted either: that is checked in Prototype/game/friendly.js. Here it is only bytes, at most BIG of them
const dgram = require('dgram'), C = require('crypto'), { promisify } = require('util');
const code = require('./code.cjs'), router = require('./router.cjs');

const PORT = 24917, // tried first, so that somebody who opens a port by hand knows which
  BIG = 1200, // fits in one packet on any road
  HELLO = 1, WELCOME = 2, SEALED = 3, // kinds of packet
  ALIVE = 0, DATA = 1, BYE = 2; // and what is inside a sealed one
const MARK = Buffer.from('ATL1'), SILENT = 10000, SEARCH = 15000, WINDOW = 512n;
const scrypt = promisify(C.scrypt);

const mac = (key, ...parts) => C.createHmac('sha256', key).update(Buffer.concat(parts)).digest().subarray(0, 16);
const same = (a, b) => a.length === b.length && C.timingSafeEqual(a, b);
const HEAD = Buffer.from('302a300506032b656e032100', 'hex'); // what comes before the 32 bytes of an X25519 key in its usual wrapping
const pair = () => { const k = C.generateKeyPairSync('x25519'); return { secret: k.privateKey, open: k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32) }; };
const meet = (secret, open) => C.diffieHellman({ privateKey: secret, publicKey: C.createPublicKey({ key: Buffer.concat([HEAD, open]), format: 'der', type: 'spki' }) });

// The keys of one meeting: one for each direction
class Seal {
  constructor(base, shared, joiner, host, hosting) {
    const k = Buffer.from(C.hkdfSync('sha256', shared, base, Buffer.concat([Buffer.from('atl line'), joiner, host]), 64)), a = k.subarray(0, 32), b = k.subarray(32);
    [this.mine, this.theirs] = hosting ? [b, a] : [a, b];
    this.n = 0n;
    this.top = -1n;
    this.seen = 0n;
  }
  close(kind, data) {
    const nonce = Buffer.alloc(12);
    nonce.writeBigUInt64BE(this.n++, 4);
    const c = C.createCipheriv('aes-256-gcm', this.mine, nonce), head = Buffer.concat([MARK, Buffer.from([SEALED]), nonce.subarray(4)]);
    c.setAAD(head);
    return Buffer.concat([head, c.update(Buffer.from([kind])), c.update(data), c.final(), c.getAuthTag()]);
  }
  // [kind, bytes], or null for anything forged, spoiled or seen before
  open(m) {
    if (m.length < 13 + 1 + 16) return null;
    const n = m.readBigUInt64BE(5), back = this.top - n;
    if (back >= WINDOW || (back >= 0n && (this.seen >> back) & 1n)) return null;
    const nonce = Buffer.alloc(12), d = (m.copy(nonce, 4, 5, 13), C.createDecipheriv('aes-256-gcm', this.theirs, nonce, { authTagLength: 16 }));
    let p;
    try {
      d.setAAD(m.subarray(0, 13));
      d.setAuthTag(m.subarray(-16));
      p = Buffer.concat([d.update(m.subarray(13, -16)), d.final()]);
    } catch { return null; }
    if (back < 0n) {
      this.seen = -back > WINDOW ? 1n : ((this.seen << -back) | 1n) & ((1n << WINDOW) - 1n);
      this.top = n;
    } else this.seen |= 1n << back;
    return [p[0], p.subarray(1)];
  }
}

class Wire {
  // tell(what, data): 'met' the friend is there; 'packet' bytes from him; 'lost' he has gone; 'failed' nothing came of joining
  constructor(tell, opts = {}) {
    this.tell = (...a) => { if (!this.shut) tell(...a); };
    this.opts = opts;
    this.waiting = new Map();
    this.peer = null;
    this.shut = false;
  }
  async listen(port) {
    const bind = p => new Promise((ok, no) => {
      const s = dgram.createSocket({ type: 'udp4' });
      s.once('error', no);
      s.bind(p, () => { s.off('error', no); s.on('error', () => {}); ok(s); });
    });
    this.sock = await bind(port).catch(() => bind(0));
    if (this.shut) { this.sock.close(); throw new Error('stopped'); }
    this.sock.on('message', (m, from) => { try { this.hear(m, from); } catch { /* nothing a stranger sends may stop the game */ } });
    this.clock = setInterval(() => this.beat(), 250);
    return this.sock.address().port;
  }
  async keys(said) {
    const at = Buffer.from(`atl ${said.address} ${said.port}`);
    this.base = await scrypt(said.secret, at, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }); // slow on purpose: nobody can try all the codes on a conversation he has overheard
  }
  // Opens a fight. address: the player's own, if he has opened the port by hand or uses a private network. Gives the code, and how far it reaches
  async host({ address = '' } = {}) {
    this.hosting = true;
    const port = await this.listen(this.opts.port ?? PORT);
    let at = code.HOME, reach = 'home', why = '';
    if (address) {
      if (!code.usable(address)) throw new Error('address');
      at = address;
      reach = 'given';
    } else {
      const r = await (this.opts.find || router.find)().catch(() => null);
      if (!r) why = 'none';
      else try {
        await r.open(port);
        this.router = r;
        if (this.shut) { await r.close(); throw new Error('stopped'); }
        const ip = await r.address();
        if (ip && !code.inside(ip) && !code.shared(ip)) { at = ip; reach = 'internet'; } else { why = 'shared'; await r.close(); }
      } catch (e) { why ||= 'refused'; await r.close(); }
    }
    if (this.shut) throw new Error('stopped');
    if (reach === 'internet') this.renew = setInterval(() => this.router.open(port).catch(() => {}), (router.LEASE / 2) * 1000);
    const said = { address: at, port, secret: C.randomBytes(5) };
    await this.keys(said);
    return { code: code.write(said), reach, why, port };
  }
  async join(text) {
    const said = code.read(text);
    if (!said) throw new Error('code');
    await this.listen(0);
    await this.keys(said);
    if (this.shut) throw new Error('stopped');
    this.sock.setBroadcast(true);
    this.me = pair();
    this.hello = Buffer.concat([MARK, Buffer.from([HELLO]), this.me.open, mac(this.base, Buffer.from('hello'), this.me.open)]);
    // The address in the code, and everybody in this home: from inside, many routers do not let you reach their own outside address
    const near = router.locals().map(a => { const m = a.netmask.split('.'); return a.address.split('.').map((k, i) => (+k & +m[i]) | (255 - +m[i])).join('.'); });
    this.at = [...new Set([said.address, ...near, '255.255.255.255', '127.0.0.1'])].filter(a => a !== code.HOME).map(a => [said.port, a]);
    this.since = Date.now();
    this.beat();
  }
  put(m, port, address) { try { this.sock.send(m, port, address, () => {}); } catch { /* closing */ } }
  hear(m, from) {
    if (m.length < 5 || m.length > BIG + 64 || !m.subarray(0, 4).equals(MARK)) return;
    const kind = m[4];
    if (kind === HELLO && this.hosting && m.length === 53) return this.greeted(m, from);
    if (kind === WELCOME && this.hello && !this.peer && m.length === 53) {
      const open = m.subarray(5, 37);
      if (!same(m.subarray(37), mac(this.base, Buffer.from('welcome'), this.me.open, open))) return;
      this.peer = { seal: new Seal(this.base, meet(this.me.secret, open), this.me.open, open, false), port: from.port, address: from.address, heard: Date.now(), said: 0 };
      this.say(ALIVE);
      return this.tell('met');
    }
    if (kind !== SEALED) return;
    let p = this.peer, got = p?.seal.open(m);
    if (!got) for (const w of this.waiting.values()) if ((got = w.seal.open(m))) {
      // the first thing sealed with the new keys: it is really him
      this.waiting.clear();
      p = this.peer = w;
      this.tell('met');
      break;
    }
    if (!got) return;
    Object.assign(p, { heard: Date.now(), port: from.port, address: from.address, answered: true });
    if (got[0] === DATA) this.tell('packet', got[1]);
    else if (got[0] === BYE) this.gone('left');
  }
  greeted(m, from) {
    if (!this.base) return;
    const open = Buffer.from(m.subarray(5, 37));
    if (!same(m.subarray(37), mac(this.base, Buffer.from('hello'), open))) return;
    const id = open.toString('hex');
    if (this.peer?.id === id) return void (this.peer.answered || this.put(this.peer.welcome, from.port, from.address));
    if (this.peer && Date.now() - this.peer.heard < 4000) return; // one friend at a time
    let w = this.waiting.get(id);
    if (!w) {
      if (this.waiting.size > 3) this.waiting.delete(this.waiting.keys().next().value);
      const me = pair();
      w = { id, seal: new Seal(this.base, meet(me.secret, open), open, me.open, true), welcome: Buffer.concat([MARK, Buffer.from([WELCOME]), me.open, mac(this.base, Buffer.from('welcome'), open, me.open)]) };
      this.waiting.set(id, w);
    }
    this.put(w.welcome, from.port, from.address);
  }
  say(kind, data = Buffer.alloc(0)) {
    const p = this.peer;
    if (!p || this.shut) return false;
    p.said = Date.now();
    this.put(p.seal.close(kind, data), p.port, p.address);
    return true;
  }
  send(bytes) { return bytes.length > 0 && bytes.length <= BIG && this.say(DATA, Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)); }
  beat() {
    const now = Date.now(), p = this.peer;
    if (p) {
      if (now - p.heard > SILENT) return this.gone('silent');
      if (now - p.said > (p.answered ? 1000 : 200)) this.say(ALIVE);
    } else if (this.hello) {
      if (now - this.since > (this.opts.search ?? SEARCH)) { this.tell('failed', 'nobody'); return void this.close(); }
      for (const [port, a] of this.at) this.put(this.hello, port, a);
    }
  }
  // The host goes on listening: the friend can come back with the same code
  gone(why) {
    this.peer = null;
    this.tell('lost', why);
    if (!this.hosting) this.close();
  }
  async close() {
    if (this.shut) return;
    if (this.peer) for (let i = 0; i < 3; i++) this.say(BYE);
    this.shut = true;
    clearInterval(this.clock);
    clearInterval(this.renew);
    if (this.sock) await new Promise(r => setTimeout(r, 30)).then(() => { try { this.sock.close(); } catch { /* closed */ } });
    await this.router?.close();
  }
}
module.exports = { Wire, PORT, BIG };
