// The code that joins two games: where the host's game listens, and a secret only the two of you know. 20 letters and digits, 100 bits:
//   2 version   32 address   16 port   40 secret   10 check, which catches a letter typed wrong
// Address 0.0.0.0 means the host has no way in from the internet: the code then works inside one home only
const { createHash, randomBytes } = require('crypto');
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford: no I, L, O or U, which are taken for other signs
const VERSION = 1n,
  HOME = '0.0.0.0';

const toInt = ip => ip.split('.').reduce((n, k) => n * 256n + BigInt(k), 0n);
const toIp = n => [24n, 16n, 8n, 0n].map(k => Number((n >> k) & 255n)).join('.');
const isIp = ip => typeof ip === 'string' && /^(\d{1,3})(\.\d{1,3}){3}$/.test(ip) && ip.split('.').every(k => +k < 256);
// An address that a single computer can have
const usable = ip => isIp(ip) && +ip.split('.')[0] > 0 && +ip.split('.')[0] < 224;
// Addresses inside a home or a company, and those a provider shares between many customers (100.64 to 100.127): nobody outside can reach them
const inside = ip => /^(10|127)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip);
const shared = ip => /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip);

const check = n => {
  const d = createHash('sha256').update(`above the lines ${n.toString(16)}`).digest();
  return BigInt(((d[0] << 8) | d[1]) & 1023);
};
function write({ address = HOME, port, secret = randomBytes(5) }) {
  let n = VERSION;
  n = (n << 32n) | toInt(address);
  n = (n << 16n) | BigInt(port);
  n = (n << 40n) | BigInt('0x' + secret.toString('hex'));
  n = (n << 10n) | check(n);
  let s = '';
  for (let i = 0; i < 20; i++) {
    s = LETTERS[Number(n & 31n)] + s;
    n >>= 5n;
  }
  return s.match(/.{5}/g).join('-');
}
// What a code says, or null if it is not one. Small letters, spaces and dashes do not matter, nor do I or L for 1 and O for 0
function read(text) {
  if (typeof text !== 'string' || text.length > 200) return null;
  const s = text.toUpperCase().replace(/[\s\-_.]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (!/^[0-9A-HJKMNP-TV-Z]{20}$/.test(s)) return null;
  let n = 0n;
  for (const c of s) n = (n << 5n) | BigInt(LETTERS.indexOf(c));
  const body = n >> 10n;
  if ((n & 1023n) !== check(body) || body >> 88n !== VERSION) return null;
  const address = toIp((body >> 56n) & 0xffffffffn),
    port = Number((body >> 40n) & 0xffffn);
  if (!port || (address !== HOME && !usable(address))) return null;
  return { address, port, secret: Buffer.from((body & 0xffffffffffn).toString(16).padStart(10, '0'), 'hex') };
}
module.exports = { write, read, usable, inside, shared, HOME };
