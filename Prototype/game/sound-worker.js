// Makes every sound off the main thread, so neither the menu nor the flight stops for them
import { LIST } from './synth.js';
onmessage = () => { for (const [name, [, all]] of Object.entries(LIST)) all.forEach((f, i) => { const d = f(); postMessage({ name, i, d }, [d.buffer]); }); };
