// Long work cut into pieces, so that the menu goes on answering while the world behind it is made.
// Such work is written as a generator that stops at each `yield`. whole() does it all at once; ease() lets the page have its turn every few milliseconds
export function whole(work) {
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

// A turn for the page: clicks, keys and drawing. Not a timer, because those come only once a second while the tab is hidden
const door = globalThis.MessageChannel && globalThis.document ? new MessageChannel() : null,
  waiting = [];
if (door) door.port1.onmessage = () => waiting.shift()?.();
export const breath = () =>
  new Promise(r => {
    if (pace.left) return;
    if (!door) return setTimeout(r);
    waiting.push(r);
    door.port2.postMessage(0);
  });

// While something moves on the screen and nobody waits for the work, it gets one small piece in each picture, and only one: everybody who asks stands in one queue.
// gentle() is set by game.js and says whether that is so now; the game's loop calls serve() once in each picture
export const pace = { gentle: () => false, left: false };
const queue = [];
// The page is about to load again for another front: whoever asks for a turn from here on gets none, so that nothing holds up the leaving
const never = new Promise(() => {});
export const quit = () => (pace.left = true);
export const serve = () => queue.shift()?.();
export const turn = () =>
  pace.left
    ? never
    : !pace.gentle()
    ? breath()
    : new Promise(r => {
        let done = false;
        const go = () => {
          if (done) return serve();
          done = true;
          clearInterval(late);
          r();
        };
        // no pictures are drawn while the tab is hidden, and somebody may start to wait
        const late = setInterval(() => (document.hidden || !pace.gentle()) && go(), 100);
        queue.push(go);
      });

export async function ease(work, ms = 25) {
  for (;;) {
    const t = performance.now(),
      most = pace.gentle() ? Math.min(ms, 4) : ms;
    do {
      const { done, value } = work.next();
      if (done) return value;
    } while (performance.now() - t < most);
    await turn();
  }
}
