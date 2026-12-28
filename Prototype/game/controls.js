// Every control in the game, in one place. The strip at take-off, the pause screen and the Controls page are all drawn from this list,
// so a new key is added here and nowhere else (besides the code that acts on it).
//   key: KeyboardEvent.code   cap: what is printed on the key   word: one or two words, drawn on the key   does: the full sentence
export const GROUPS = { fly: 'Flying', gun: 'Guns', engine: 'Engine', mates: 'Your flight', crew: 'Two-seaters', look: 'Looking', other: 'Other' };
export const KEYS = [
  { keys: ['ArrowUp', 'KeyW'], group: 'fly', word: 'nose down', does: 'Stick forward, nose down' },
  { keys: ['ArrowDown', 'KeyS'], group: 'fly', word: 'nose up', does: 'Stick back, nose up' },
  { keys: ['ArrowLeft', 'KeyA'], group: 'fly', word: 'bank left', does: 'Bank left' },
  { keys: ['ArrowRight', 'KeyD'], group: 'fly', word: 'bank right', does: 'Bank right' },
  { keys: ['KeyQ'], group: 'fly', word: 'rudder left', does: 'Left rudder' },
  { keys: ['KeyE'], group: 'fly', word: 'rudder right', does: 'Right rudder' },
  { keys: ['Space'], group: 'gun', word: 'FIRE', does: 'Fire' },
  { keys: ['KeyJ'], group: 'gun', word: 'jam, repair', does: 'Clear a gun jam, or make a small repair: put out a fire, stop a leak, turn on the reserve tank, nurse the engine' },
  { keys: ['KeyR'], group: 'engine', word: 'more', does: 'More throttle' },
  { keys: ['KeyF'], group: 'engine', word: 'less', does: 'Less throttle' },
  { keys: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'], group: 'engine', word: '%', does: 'Throttle, 10 % to full' },
  // orders to your flight, once you lead one: what they do is in signals.js
  { keys: ['KeyU'], group: 'mates', word: 'at will', does: 'Signal: attack at will' },
  { keys: ['KeyI'], group: 'mates', word: 'attack him', does: 'Signal: attack the one I see' },
  { keys: ['KeyO'], group: 'mates', word: 'cover me', does: 'Signal: cover me' },
  { keys: ['KeyK'], group: 'mates', word: 'close up', does: 'Signal: close up on me' },
  { keys: ['KeyL'], group: 'mates', word: 'go home', does: 'Signal: go home' },
  { keys: ['KeyM'], group: 'crew', word: 'rear gun', does: 'Take the rear gun, or fly again' },
  { keys: ['KeyN'], group: 'crew', word: 'drop, picture', does: 'Drop a bomb, or take a picture' },
  { keys: ['KeyY'], group: 'crew', word: 'sight', does: 'Look straight down, to aim' },
  { keys: ['KeyT'], group: 'look', word: 'the enemy', does: 'Hold to watch the enemy' },
  { keys: ['KeyZ'], group: 'look', word: 'look left', does: 'Look left' },
  { keys: ['KeyX'], group: 'look', word: 'look right', does: 'Look right' },
  { keys: ['KeyB'], group: 'look', word: 'look back', does: 'Look behind' },
  { keys: ['KeyV'], group: 'look', word: 'gauges', does: 'Hold to look at the gauges' },
  { keys: ['KeyC'], group: 'look', word: 'camera', does: 'Cockpit, chase or fly-by' },
  { keys: ['KeyG'], group: 'other', word: 'handling', does: 'Assisted or full control' },
  { keys: ['Period'], group: 'other', word: 'photo', does: 'Take a photograph for your logbook' },
  { keys: ['Backspace'], group: 'other', word: 'JUMP', does: 'Hold to jump with your parachute' },
  { keys: ['KeyP', 'Escape'], group: 'other', word: 'pause', does: 'Pause' },
  { keys: ['Enter'], group: 'other', word: 'home', does: 'Straight home, once nobody is near' },
  { keys: ['KeyH'], group: 'other', word: 'show keys', does: 'Show or hide the keys' },
];
// The one-line reminder shown at take-off
export const STRIP = [['M', 'rear gun'], ['Y', 'look straight down'], ['N', 'drop, or take a picture'], ['Arrows or WASD', 'stick, down pulls up'], ['Space', 'fire'], ['Q E', 'rudder'], ['R F or 1 to 0', 'throttle'], ['T', 'watch the enemy'], ['Z X B', 'look left, right, behind'], ['V', 'look down at the instruments'], ['C', 'camera'], ['J', 'clear a jam, repair'], ['U I O K L', 'signal your flight'], ['Full stop', 'take a photograph'], ['Backspace', 'hold to jump'], ['P', 'pause'], ['H', 'these keys']];
// The same for the mouse. The keys still work and take the stick back until you click
const BY_MOUSE = { 'Arrows or WASD': ['Mouse', 'steer, down pulls up'], Space: ['Left button', 'fire'], 'R F or 1 to 0': ['Wheel', 'throttle'], T: ['Right button', 'watch the enemy'] };
export const OTHERS = {
  mouse: ['Mouse', [['Move', 'Steer: the further from the middle of the screen, the harder she turns'], ['Left button', 'Fire'], ['Right button', 'Hold to keep your eyes on the enemy'], ['Wheel', 'Throttle'], ['Any flying key', 'Takes the stick back from the mouse until you click']]],
  stick: ['Stick', [['Stick and pedals', 'Fly her'], ['Throttle lever', 'Throttle'], ['Trigger, button 1', 'Fire'], ['Button 2', 'Hold to keep your eyes on the enemy'], ['Buttons 3 and 4', 'Camera, and clear a gun jam or make a small repair'], ['Hat', 'Look around'], ['At the rear gun', 'The stick swings the gun, the trigger fires it. Change places with M on the keyboard'], ['The keyboard', 'Every key still works']]],
  touch: ['Touch', [['Left half of the screen', 'Drag to steer'], ['Fire, Look, View, Clear, Photo', 'The buttons on the right'], ['Slider', 'Throttle'], ['Gun, Sight, Drop', 'In a two-seater: the rear gun, the look straight down, and a bomb or a picture']]],
};
const ROWS = [['Escape', ...'1234567890', 'Backspace'].map(k => k.length > 1 ? k : 'Digit' + k), [...'QWERTYUIOP'].map(k => 'Key' + k), [...'ASDFGHJKL'].map(k => 'Key' + k), [...[...'ZXCVBNM'].map(k => 'Key' + k), 'Period'], ['Space']];
const ARROWS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], CAPS = { Escape: 'Esc', Backspace: '⌫', Period: '.', Space: '', ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→' };
const cap = code => CAPS[code] ?? code.replace(/^(Key|Digit)/, ''), of = code => KEYS.find(k => k.keys.includes(code));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// One key as it looks on the keyboard, for a page that wants to show only that one
export function keycap(code) { const k = of(code), b = el('div', 'key ' + (k?.group || 'idle')); b.dataset.code = code; b.append(el('b', '', code === 'Space' ? 'Space' : cap(code)), el('small', '', !k ? '' : k.word === '%' ? (code === 'Digit0' ? 'full' : code.slice(5) + '0 %') : k.word)); return b; }
export function strip(control) { return STRIP.map(q => control === 'mouse' && BY_MOUSE[q[0]] || q).flatMap(([k, what]) => { const s = el('span', what === 'signal your flight' ? 'forflight' : 'MYN'.includes(k) ? 'forcrew' : ''); s.append(el('b', '', k), ' ' + what); return [s, ' ']; }); }
// A picture of the keyboard. Each working key carries its job and the colour of its group; the rest are left blank
export function keyboard() {
  const box = el('div', 'kbd'), draw = code => { const k = of(code), b = el('div', 'key' + (k ? ' ' + k.group : ' idle')); b.dataset.code = code; b.append(el('b', '', cap(code))); if (k) { b.title = k.does; b.append(el('small', '', k.word === '%' ? (code === 'Digit0' ? 'full' : code.slice(5) + '0 %') : k.word)); } return b; };
  const main = el('div', 'kmain'); ROWS.forEach((r, i) => { const row = el('div', 'krow r' + i); row.append(...r.map(draw)); main.append(row); });
  const pad = el('div', 'karrows'); pad.append(...ARROWS.map(draw)); const last = main.lastChild; last.append(pad); box.append(main);
  const key = el('div', 'klegend'); for (const [g, name] of Object.entries(GROUPS)) key.append(el('span', g, name)); box.append(key); return box;
}
// The same thing as a list, for reading and for screen readers
export function list(kind = 'keys') {
  const dl = el('dl', 'left'); const rows = kind === 'keys' ? KEYS.map(k => [k.keys.length > 3 ? '1 to 0' : k.keys.map(c => ({ Space: 'Space', Backspace: '⌫', Period: 'Full stop' })[c] || cap(c)).join(' or '), k.does]) : OTHERS[kind][1];
  for (const [a, b] of rows) { const row = el('div'); row.append(el('dt', '', a), el('dd', '', b)); dl.append(row); } return dl;
}
// Pressing a key lights it up on every picture of the keyboard that is showing
export function listen() {
  const lit = (code, on) => { for (const k of document.querySelectorAll(`.key[data-code="${CSS.escape(code)}"]`)) if (k.offsetParent) k.classList.toggle('down', on); };
  addEventListener('keydown', e => lit(e.code, true)); addEventListener('keyup', e => lit(e.code, false)); addEventListener('blur', () => document.querySelectorAll('.key.down').forEach(k => k.classList.remove('down')));
}
