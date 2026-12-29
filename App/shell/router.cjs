// Asks the home router to let the friend's game in, by UPnP, which most home routers speak. Only while a fight is open, and only for this game's one port.
// What a router answers is not trusted: it is short, it is waited for briefly, and it can only point back at the router itself
const dgram = require('dgram'), http = require('http'), os = require('os');
const { inside, usable } = require('./code.cjs');

const LEASE = 7200, // seconds the router keeps the way open if the game never says goodbye
  MOST = 200000;
const KINDS = ['WANIPConnection:2', 'WANIPConnection:1', 'WANPPPConnection:1'].map(k => 'urn:schemas-upnp-org:service:' + k);

const locals = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter(a => a && a.family === 'IPv4' && !a.internal);

function ask(url, { method = 'GET', headers = {}, body = '', wait = 3000 } = {}) {
  return new Promise((ok, no) => {
    let mine = '';
    const q = http.request(url, { method, headers: { ...headers, 'content-length': Buffer.byteLength(body) }, agent: false }, r => {
      const parts = [];
      let size = 0;
      mine = r.socket.localAddress;
      r.on('data', d => {
        if ((size += d.length) > MOST) q.destroy(new Error('too long'));
        else parts.push(d);
      });
      r.on('end', () => ok({ status: r.statusCode, text: Buffer.concat(parts).toString('utf8'), mine }));
      r.on('error', no);
    });
    const late = setTimeout(() => q.destroy(new Error('no answer')), wait); // the whole answer, not only its first byte
    q.on('close', () => clearTimeout(late));
    q.on('error', no);
    q.end(body);
  });
}
const tag = (xml, name) => new RegExp(`<(?:\\w+:)?${name}>\\s*([^<]*?)\\s*</`, 'i').exec(xml)?.[1] || '';

// Calls out on every network this computer is on. Gives the addresses of the routers' descriptions
function search({ wait = 2500, at = ['239.255.255.250', 1900], from = locals().map(a => a.address) } = {}) {
  return new Promise(ok => {
    const found = new Set(), socks = [];
    let first = null;
    const end = () => {
      clearTimeout(all);
      clearTimeout(first);
      for (const s of socks) try { s.close(); } catch { /* never opened */ }
      ok([...found]);
    };
    const all = setTimeout(end, wait);
    if (!from.length) return end();
    for (const address of from) {
      const s = dgram.createSocket({ type: 'udp4' });
      socks.push(s);
      s.on('error', () => {});
      s.on('message', (m, r) => {
        const where = /^location:\s*(\S+)/im.exec(m.toString('latin1').slice(0, 2000))?.[1];
        let u;
        try { u = new URL(where); } catch { return; }
        if (u.protocol !== 'http:' || u.hostname !== r.address || !inside(u.hostname) || found.size > 7) return;
        found.add(u.href);
        first ||= setTimeout(end, 400); // the others have a moment more
      });
      s.bind(0, address, () => {
        for (const st of ['urn:schemas-upnp-org:device:InternetGatewayDevice:1', ...KINDS])
          s.send(`M-SEARCH * HTTP/1.1\r\nHOST: ${at[0]}:${at[1]}\r\nMAN: "ssdp:discover"\r\nMX: 1\r\nST: ${st}\r\n\r\n`, at[1], at[0], () => {});
      });
    }
  });
}
class Router {
  constructor(control, kind, mine) { Object.assign(this, { control, kind, mine }); }
  async call(name, args = {}) {
    const inner = Object.entries(args).map(([k, v]) => `<${k}>${v}</${k}>`).join('');
    const body = `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${name} xmlns:u="${this.kind}">${inner}</u:${name}></s:Body></s:Envelope>`;
    const r = await ask(this.control, { method: 'POST', headers: { 'content-type': 'text/xml; charset="utf-8"', soapaction: `"${this.kind}#${name}"` }, body });
    if (r.status !== 200) throw Object.assign(new Error('refused'), { code: +tag(r.text, 'errorCode') || 0 });
    return r.text;
  }
  async address() {
    const ip = tag(await this.call('GetExternalIPAddress'), 'NewExternalIPAddress');
    return usable(ip) ? ip : null;
  }
  // The outside port is the same as ours, so that one number in the code is enough
  async open(port) {
    const add = lease => this.call('AddPortMapping', { NewRemoteHost: '', NewExternalPort: port, NewProtocol: 'UDP', NewInternalPort: port, NewInternalClient: this.mine, NewEnabled: 1, NewPortMappingDescription: 'Above the Lines', NewLeaseDuration: lease });
    try { await add(LEASE); } catch (e) {
      if (e.code !== 725 && e.code !== 402) throw e; // some routers only know openings without an end; close() takes it away again
      await add(0);
    }
    this.port = port;
  }
  async close() {
    if (!this.port) return;
    const port = this.port;
    this.port = 0;
    await this.call('DeletePortMapping', { NewRemoteHost: '', NewExternalPort: port, NewProtocol: 'UDP' }).catch(() => {});
  }
}
// The first router that answers sensibly, or null
async function find(opts) {
  for (const where of await search(opts)) {
    try {
      const { text, mine } = await ask(where), base = new URL(where);
      for (const kind of KINDS) {
        const part = text.split(/<service>/i).find(p => tag(p, 'serviceType') === kind);
        if (!part) continue;
        const control = new URL(tag(part, 'controlURL'), where);
        if (control.protocol !== 'http:' || control.hostname !== base.hostname) continue;
        return new Router(control.href, kind, mine);
      }
    } catch { /* the next one */ }
  }
  return null;
}
module.exports = { find, locals, LEASE };
