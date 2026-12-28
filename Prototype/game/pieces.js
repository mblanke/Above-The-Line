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
    if (!door) return setTimeout(r);
    waiting.push(r);
    door.port2.postMessage(0);
  });

// While something moves on the screen and nobody waits for the work, it gets one small piece in each picture, and only one: everybody who asks stands in one queue.
// gentle() is set by game.js and says whether that is so now
export const pace = { gentle: () => false };
const queue = [];
const serve = () => {
  queue.shift()?.();
  if (queue.length) requestAnimationFrame(serve);
};
export const turn = () =>
  !pace.gentle()
    ? breath()
    : new Promise(r => {
        let done = false;
        const go = () => {
          if (done) return;
          done = true;
          clearInterval(late);
          r();
        };
        // no pictures are drawn while the tab is hidden, and somebody may start to wait
        const late = setInterval(() => (document.hidden || !pace.gentle()) && go(), 100);
        queue.push(go);
        if (queue.length === 1) requestAnimationFrame(serve);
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
