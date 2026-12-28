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

export async function ease(work, ms = 25) {
  for (;;) {
    const t = performance.now();
    do {
      const { done, value } = work.next();
      if (done) return value;
    } while (performance.now() - t < ms);
    await breath();
  }
}
