// The photographs of the logbook. They stay in the browser's own store on this computer (IndexedDB) and are sent nowhere.
// One record: { id, book: which campaign, flight: the id of the logbook entry ('' for a loose one), t, words, own, w, h, blob }
// Where the store is refused (a private window), they last until the game is closed.
const DB = 'atl-album',
  SHELF = 'prints',
  MOST = 600; // then the oldest of those the game took itself make room
let door = null;
const shelf = new Map();
const open = () =>
  (door ||= new Promise(ok => {
    try {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(SHELF, { keyPath: 'id' });
      q.onsuccess = () => ok(q.result);
      q.onerror = q.onblocked = () => ok(null);
    } catch {
      ok(null);
    }
  }));
async function ask(way, f) {
  const db = await open();
  if (!db) return null;
  return new Promise((ok, no) => {
    const t = db.transaction(SHELF, way),
      q = f(t.objectStore(SHELF));
    t.oncomplete = () => ok(q?.result);
    t.onerror = t.onabort = () => no(t.error || new Error('The store refused'));
  });
}
export const album = {
  async all() {
    const l = (await ask('readonly', s => s.getAll())) || [];
    return [...l, ...shelf.values()].sort((a, b) => a.made - b.made || a.t - b.t);
  },
  async put(p) {
    p = { made: Date.now(), ...p, id: p.id || `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}` };
    try {
      if ((await ask('readwrite', s => s.put(p))) === null) shelf.set(p.id, p);
    } catch (e) {
      console.warn('The photograph is kept only until the game closes:', e?.message);
      shelf.set(p.id, p);
    }
    return p;
  },
  async drop(ids) {
    for (const id of ids) shelf.delete(id);
    if (ids.length)
      await ask('readwrite', s => {
        for (const id of ids) s.delete(id);
      });
  },
  // Flights that are no longer in the logbook (flown again, or the career begun anew) take the game's pictures with them. The player's own stay, as loose ones
  async tidy(book, flights) {
    const l = await this.all(),
      { gone, loose } = sorted(l, book, flights, MOST);
    await this.drop(gone);
    for (const p of loose) await this.put({ ...p, flight: '' });
  },
};
// Which pictures of this campaign go, and which come loose. Apart, so that Node can test it
export function sorted(l, book, flights, most) {
  const lost = l.filter(p => p.book === book && p.flight && !flights.has(p.flight)),
    gone = lost.filter(p => !p.own).map(p => p.id),
    left = l.filter(p => !gone.includes(p.id)),
    over = left.length - most;
  if (over > 0) gone.push(...left.filter(p => !p.own).slice(0, over).map(p => p.id));
  return { gone, loose: lost.filter(p => p.own) };
}
// As a file. tone: the way it looks on the page, or null for the colours of the game
export async function save(p, name, tone) {
  let blob = p.blob;
  if (tone) {
    const i = await createImageBitmap(blob),
      c = document.createElement('canvas');
    c.width = i.width;
    c.height = i.height;
    const g = c.getContext('2d');
    g.filter = tone;
    g.drawImage(i, 0, 0);
    i.close();
    blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
