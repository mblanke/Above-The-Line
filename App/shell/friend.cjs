// What the page may ask of the line to a friend: open one, join one, send bytes, stop. One at a time. Nothing listens until the player asks for it (Prototype/game/friend.js)
const { Wire, BIG } = require('./wire.cjs');

const PATIENCE = 1500; // ms the game waits at most for the goodbyes before it quits

// tell(what, data): passed on to the page. The last word about an old line never reaches a new one, because each Wire is silent once it is closed
function friend(tell, make = t => new Wire(t)) {
  let wire = null;
  const stop = async () => {
    const w = wire;
    wire = null;
    if (w) await Promise.race([w.close().catch(() => {}), new Promise(r => setTimeout(r, PATIENCE))]);
  };
  const begin = async f => {
    await stop();
    const w = (wire = make((what, data) => {
      if (wire !== w) return;
      if (what === 'failed' || (what === 'lost' && !w.hosting)) wire = null; // it has closed itself
      tell(what, what === 'packet' ? new Uint8Array(data) : data);
    }));
    try {
      return await f(w);
    } catch (e) {
      if (wire === w) wire = null;
      w.close().catch(() => {});
      return { error: ['code', 'address'].includes(e.message) ? e.message : 'broken' };
    }
  };
  return {
    host: o => begin(w => w.host({ address: typeof o?.address === 'string' ? o.address.trim().slice(0, 15) : '' })),
    join: code => begin(async w => (await w.join(String(code ?? '').slice(0, 60)), {})),
    send: b => { if (wire && b instanceof Uint8Array && b.length <= BIG) wire.send(b); },
    stop,
    get open() { return !!wire; },
  };
}
module.exports = { friend };
