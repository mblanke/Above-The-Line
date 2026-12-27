// Every control in the game, in one place. The strip at take-off, the pause screen and the Controls page are all drawn from this list,
// so a new key is added here and nowhere else (besides the code that acts on it).
//   key: KeyboardEvent.code   cap: what is printed on the key   word: one or two words, drawn on the key   does: the full sentence
export const GROUPS = { fly: 'Flying', gun: 'Guns', engine: 'Engine', flight: 'Your flight', look: 'Looking', other: 'Other' };
export const KEYS = [
  { keys: ['ArrowUp', 'KeyW'], group: 'fly', word: 'nose down', does: 'Stick forward, nose down' },
  { keys: ['ArrowDown', 'KeyS'], group: 'fly', word: 'nose up', does: 'Stick back, nose up' },
  { keys: ['ArrowLeft', 'KeyA'], group: 'fly', word: 'bank left', does: 'Bank left' },
  { keys: ['ArrowRight', 'KeyD'], group: 'fly', word: 'bank right', does: 'Bank right' },
  { keys: ['KeyQ'], group: 'fly', word: 'rudder left', does: 'Left rudder' },
  { keys: ['KeyE'], group: 'fly', word: 'rudder right', does: 'Right rudder' },
  { keys: ['Space'], group: 'gun', word: 'FIRE', does: 'Fire' },
  { keys: ['KeyJ'], group: 'gun', word: 'clear jam', does: 'Clear a gun jam' },
  { keys: ['KeyR'], group: 'engine', word: 'more', does: 'More throttle' },
  { keys: ['KeyF'], group: 'engine', word: 'less', does: 'Less throttle' },
  { keys: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'], group: 'engine', word: '%', does: 'Throttle straight to 10 %, up to full on 0' },
  // orders to your flight, once you lead one: what they do is in signals.js
  { keys: ['KeyU'], group: 'flight', word: 'at will', does: 'Signal: attack at will' },
  { keys: ['KeyI'], group: 'flight', word: 'attack him', does: 'Signal: attack the enemy I am looking at' },
  { keys: ['KeyO'], group: 'flight', word: 'cover me', does: 'Signal: cover me, and drive off whoever comes for me' },
  { keys: ['KeyK'], group: 'flight', word: 'close up', does: 'Signal: break off and close up on me' },
  { keys: ['KeyL'], group: 'flight', word: 'go home', does: 'Signal: go home' },
  { keys: ['KeyT'], group: 'look', word: 'the enemy', does: 'Hold to keep your eyes on the enemy' },
  { keys: ['KeyZ'], group: 'look', word: 'look left', does: 'Look left' },
  { keys: ['KeyX'], group: 'look', word: 'look right', does: 'Look right' },
  { keys: ['KeyB'], group: 'look', word: 'look back', does: 'Look behind' },
  { keys: ['KeyV'], group: 'look', word: 'gauges', does: 'Hold to look down at the instruments' },
  { keys: ['KeyC'], group: 'look', word: 'camera', does: 'Cockpit, chase or fly-by camera' },
  { keys: ['KeyG'], group: 'other', word: 'handling', does: 'Assisted or full control' },
  { keys: ['KeyP', 'Escape'], group: 'other', word: 'pause', does: 'Pause' },
  { keys: ['KeyH'], group: 'other', word: 'show keys', does: 'Show or hide the keys while flying' },
];
// The one-line reminder shown at take-off
export const STRIP = [['Arrows or WASD', 'stick, down pulls up'], ['Space', 'fire'], ['Q E', 'rudder'], ['R F or 1 to 0', 'throttle'], ['T', 'watch the enemy'], ['Z X B', 'look left, right, behind'], ['V', 'look down at the instruments'], ['C', 'camera'], ['J', 'clear a jam'], ['U I O K L', 'signal your flight'], ['P', 'pause'], ['H', 'these keys']];
export const OTHERS = {
  mouse: ['Mouse', [['Move', 'Steer: the further from the middle of the screen, the harder she turns'], ['Left button', 'Fire'], ['Right button', 'Hold to keep your eyes on the enemy'], ['Wheel', 'Throttle'], ['Any flying key', 'Takes the stick back from the mouse until you click']]],
  stick: ['Stick', [['Stick and pedals', 'Fly her'], ['Throttle lever', 'Throttle'], ['Trigger, button 1', 'Fire'], ['Button 2', 'Hold to keep your eyes on the enemy'], ['Buttons 3 and 4', 'Camera, and clear a gun jam'], ['Hat', 'Look around'], ['The keyboard', 'Every key still works']]],
  touch: ['Touch', [['Left half of the screen', 'Drag to steer'], ['Fire, Look, View, Clear', 'The buttons on the right'], ['Slider', 'Throttle']]],
};
const ROWS = [['Escape', ...'1234567890'].map(k => k.length > 1 ? k : 'Digit' + k), [...'QWERTYUIOP'].map(k => 'Key' + k), [...'ASDFGHJKL'].map(k => 'Key' + k), [...'ZXCVBNM'].map(k => 'Key' + k), ['Space']];
const ARROWS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], CAPS = { Escape: 'Esc', Space: '', ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→' };
const cap = code => CAPS[code] ?? code.replace(/^(Key|Digit)/, ''), of = code => KEYS.find(k => k.keys.includes(code));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// One key as it looks on the keyboard, for a page that wants to show only that one
export function keycap(code) { const k = of(code), b = el('div', 'key ' + (k?.group || 'idle')); b.dataset.code = code; b.append(el('b', '', code === 'Space' ? 'Space' : cap(code)), el('small', '', !k ? '' : k.word === '%' ? (code === 'Digit0' ? 'full' : code.slice(5) + '0 %') : k.word)); return b; }
export function strip() { return STRIP.flatMap(([k, what]) => { const s = el('span', what === 'signal your flight' ? 'forflight' : ''); s.append(el('b', '', k), ' ' + what); return [s, ' ']; }); }
// A picture of the keyboard. Each working key carries its job and the colour of its group; the rest are left blank
export function keyboard() {
  const box = el('div', 'kbd'), draw = code => { const k = of(code), b = el('div', 'key' + (k ? ' ' + k.group : ' idle')); b.dataset.code = code; b.append(el('b', '', cap(code))); if (k) { b.title = k.does; b.append(el('small', '', k.word === '%' ? (code === 'Digit0' ? 'full' : code.slice(5) + '0 %') : k.word)); } return b; };
  const main = el('div', 'kmain'); ROWS.forEach((r, i) => { const row = el('div', 'krow r' + i); row.append(...r.map(draw)); main.append(row); });
  const pad = el('div', 'karrows'); pad.append(...ARROWS.map(draw)); const last = main.lastChild; last.append(pad); box.append(main);
  const key = el('div', 'klegend'); for (const [g, name] of Object.entries(GROUPS)) key.append(el('span', g, name)); box.append(key); return box;
}
// The same thing as a list, for reading and for screen readers
export function list(kind = 'keys') {
  const dl = el('dl', 'left'); const rows = kind === 'keys' ? KEYS.map(k => [k.keys.length > 3 ? '1 to 0' : k.keys.map(c => ({ Space: 'Space' })[c] || cap(c)).join(' or '), k.does]) : OTHERS[kind][1];
  for (const [a, b] of rows) dl.append(el('dt', '', a), el('dd', '', b)); return dl;
}
// Pressing a key lights it up on every picture of the keyboard that is showing
export function listen() {
  const lit = (code, on) => { for (const k of document.querySelectorAll(`.key[data-code="${CSS.escape(code)}"]`)) if (k.offsetParent) k.classList.toggle('down', on); };
  addEventListener('keydown', e => lit(e.code, true)); addEventListener('keyup', e => lit(e.code, false)); addEventListener('blur', () => document.querySelectorAll('.key.down').forEach(k => k.classList.remove('down')));
}
