// The flying school: nine short lessons, from the controls to a first fight. Rules only; no graphics here, so Node can fly them.
// A lesson is a list of steps. Each step says what to do, watches how you fly, tells you what is going wrong, and moves on when you have done it.
//   say: the task   keys: which controls to show (names from CONTROLS)   test: true, or how far along you are (0 to 1)   hold: for how many seconds it must stay true
//   coach: what to say about the flying right now, or nothing   enter: once, at the start   assist: false hands you every surface   bar: progress to draw when test cannot say
//   again: the step to go back to if the instructor has to take over   when: leave the step out if this is false   tick: every step of the clock
import { Battle, ground } from './battle.js';
import { air, clamp, euler } from './sim.js';
import { FIELDS } from './country.js';

const DEG = 180 / Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// What each control is called with a stick, a mouse and a finger. With the keyboard the real key is drawn, from controls.js
export const CONTROLS = {
  up: { code: 'ArrowUp', stick: 'Stick forward', mouse: 'Mouse up', touch: 'Drag up' }, down: { code: 'ArrowDown', stick: 'Stick back', mouse: 'Mouse down', touch: 'Drag down' },
  left: { code: 'ArrowLeft', stick: 'Stick left', mouse: 'Mouse left', touch: 'Drag left' }, right: { code: 'ArrowRight', stick: 'Stick right', mouse: 'Mouse right', touch: 'Drag right' },
  pedalL: { code: 'KeyQ', stick: 'Left pedal' }, pedalR: { code: 'KeyE', stick: 'Right pedal' },
  more: { code: 'KeyR', stick: 'Throttle forward', mouse: 'Wheel up', touch: 'Slider up' }, less: { code: 'KeyF', stick: 'Throttle back', mouse: 'Wheel down', touch: 'Slider down' },
  full: { code: 'Digit0', stick: 'Throttle fully forward', touch: 'Slider to the top' }, third: { code: 'Digit3', stick: 'Throttle to a third', touch: 'Slider to a third' },
  fire: { code: 'Space', stick: 'Trigger', mouse: 'Left button', touch: 'Fire' }, look: { code: 'KeyT', stick: 'Button 2', mouse: 'Right button', touch: 'Look' }, back: { code: 'KeyB', stick: 'Hat back' },
  jam: { code: 'KeyJ', stick: 'Button 4', touch: 'Clear' }, free: { text: 'Let go of everything' }, centre: { text: 'Let go' },
};
const BOOKS = {
  bishop: ['W. A. Bishop, Winged Warfare (1918), who flew with 60 Squadron in 1917', 'https://gutenberg.org/cache/epub/75637/pg75637-images.html'],
  richthofen: ['Manfred von Richthofen, The Red Battle Flyer (1918 translation)', 'https://gutenberg.org/cache/epub/41159/pg41159-images.html'],
  spins: ['Evan Hadingham, Spin Control, Aviation History, September 2012', 'https://historynet.com/spin-control/'],
};

// ---------- things several lessons say ----------
const bank = r => r.me.phi * DEG, kmh = r => r.me.speed * 3.6;
const strained = r => r.me.stress > .8 ? 'She is creaking. Ease off before something breaks.' : '';
const level = r => Math.abs(bank(r)) > 12 ? (bank(r) > 0 ? 'Right wing low. A touch of left.' : 'Left wing low. A touch of right.') : r.me.v[2] > 3 ? 'You are sinking. Nose up a little.' : r.me.v[2] < -3 ? 'You are climbing. Nose down a little.' : '';
// The instructor asks for less the longer somebody is stuck (`slack`, 1 to 3)
const flat = r => Math.abs(bank(r)) < 9 * r.slack && Math.abs(r.me.v[2]) < 3 * r.slack, hits = (r, n) => { const k = r.hits / Math.ceil(n / r.slack); return k >= 1 || k; };
const throttled = (r, most) => r.me.throttle > most ? 'Throttle further back.' : '';

// ---------- one circle, either way ----------
const circle = side => {
  const to = side > 0 ? 'right' : 'left', from = side > 0 ? 'left' : 'right';
  return [
    { say: `Bank ${to} to about 45 degrees, then let go. She holds the bank by herself.`, keys: [to, 'centre'], hold: .8, test: r => bank(r) * side > 40 - 4 * r.slack && bank(r) * side < 50 + 8 * r.slack, enter: r => { r.turned = 0; r.me.throttle = 1; },
      coach: r => bank(r) * side < -8 ? `That is ${from}. The other way.` : bank(r) * side > 58 ? `Too steep. A touch of ${from}.` : r.stepT > 5 && bank(r) * side < 36 ? 'More bank. Look at the horizon against the top wing.' : '' },
    { say: `Now pull, and go all the way round to the ${to}. Keep your height: ${to === 'right' ? 'the nose wants to drop' : 'ease off if she climbs'}.`, keys: ['down'], enter: r => { r.turned = 0; r.h0 = r.me.alt; r.t0 = r.b.t; r.off = 0; },
      test: r => { r.off = Math.max(r.off, Math.abs(r.me.alt - r.h0)); if (r.turned * side < 6.2) return Math.max(0, r.turned * side / 6.2); r.wander = Math.max(r.wander || 0, r.off); r.quick = Math.min(r.quick || 1e9, r.b.t - r.t0); return true; },
      coach: r => { const b = bank(r) * side, dh = r.me.alt - r.h0; return strained(r) || (b < -8 ? `You are turning the wrong way. Bank ${to}.` : b < 28 ? `More bank. ${side > 0 ? 'Right' : 'Left'}, then let go.` : b > 66 ? `Too steep, she will fall out of the turn. A touch of ${from}.` : dh < -35 && r.me.v[2] > 1 ? 'You are losing height. Pull more.' : dh > 35 && r.me.v[2] < -1 ? 'You are climbing. Pull less.' : r.me.speed < 27 ? 'She is getting slow. Pull less.' : r.me.nz < 1.12 && r.stepT > 3 ? 'Bank alone does not turn her much. Pull as well.' : ''); } },
    { say: 'Wings level again, and hold your height.', keys: [from], hold: 1.5, test: flat, coach: level },
  ];
};

export const LESSONS = [
  {
    id: 'controls', title: 'The controls', about: 'One key at a time, high up, with nothing to hit.', from: 900,
    steps: [
      { say: 'Bank right until the wings lean over, then let go.', keys: ['right'], test: r => bank(r) > 28, bar: r => bank(r) / 28, coach: r => bank(r) < -8 ? 'That is left. Try the other one.' : r.stepT > 7 && bank(r) < 10 ? 'Hold it down until she leans.' : '' },
      { say: 'She stays where you put her. Bring the wings level again.', keys: ['left'], hold: .8, test: r => Math.abs(bank(r)) < 9 * r.slack, coach: r => bank(r) < -12 ? 'Too far. A touch of right.' : bank(r) > 45 ? 'The other way: left.' : '' },
      { say: 'Now bank left the same way.', keys: ['left'], test: r => bank(r) < -28, bar: r => -bank(r) / 28, coach: r => bank(r) > 8 ? 'That is right. Left is the other one.' : '' },
      { say: 'And level again.', keys: ['right'], hold: .8, test: r => Math.abs(bank(r)) < 9 * r.slack, coach: r => bank(r) > 12 ? 'Too far. A touch of left.' : bank(r) < -45 ? 'The other way: right.' : '' },
      { say: 'Pull the nose up. It works like a real stick: down is back, and back is up.', keys: ['down'], test: r => r.me.th * DEG > 13, bar: r => r.me.th * DEG / 13, coach: r => r.me.th * DEG < -7 ? 'That pushes the nose down. Pull back instead.' : '' },
      { say: 'Push the nose down.', keys: ['up'], test: r => r.me.th * DEG < -9, bar: r => (13 - r.me.th * DEG) / 22, coach: r => r.me.th * DEG > 20 ? 'Push. The nose is still high.' : '' },
      { say: 'Fly level. Small taps are enough.', keys: ['up', 'down'], hold: 2, test: flat, coach: r => strained(r) || level(r) },
      { say: 'Throttle back to half. Hear the engine drop.', keys: ['less'], test: r => r.me.throttle <= .52, bar: r => (1 - r.me.throttle) / .48 },
      { say: 'And full throttle again. The number keys go straight there: 5 is half, 0 is full.', keys: ['full', 'more'], test: r => r.me.throttle > .95, bar: r => r.me.throttle },
      { say: 'Push the right pedal and watch the nose slide across. In Assisted your feet do this for you.', keys: ['pedalR'], when: r => r.control !== 'touch', hold: .7, test: r => r.me.stick.yaw > .5, coach: r => r.me.stick.yaw < -.3 ? 'That is the left pedal. The other one.' : '' },
      { say: 'Look behind you. Do it often: that is where they come from.', keys: ['back'], when: r => r.control !== 'touch', hold: .6, test: r => !!r.eyes.glance },
    ],
    report: r => ({ good: r.tries === 0, rows: [], line: r.control === 'keys' ? 'In flight, H shows all the keys and P pauses.' : 'In flight, the pause screen shows every control.' }),
  },
  {
    id: 'takeoff', title: 'Taking off', about: 'From the grass to 150 metres.', field: 'parked',
    steps: [
      { say: 'Full throttle. She will start to roll.', keys: ['full', 'more'], test: r => r.me.throttle > .95, bar: r => r.me.throttle, enter: r => { r.swing = 0; r.psi0 = r.me.psi; } },
      { say: 'Keep her straight with small taps. The tail comes up by itself. Wait for 90 km/h.', keys: ['left', 'right'], test: r => r.me.speed > 25 || !r.me.rolling, bar: r => r.me.speed / 25, tick: r => { if (r.me.rolling) r.swing = Math.max(r.swing, Math.abs(wrap(r.me.psi - r.psi0))); },
        coach: r => { const d = wrap(r.me.psi - r.psi0); return r.me.throttle < .9 ? 'Full throttle, or you will not get off.' : d > .14 ? 'Swinging right. A tap of left.' : d < -.14 ? 'Swinging left. A tap of right.' : r.me.stick.pitch > .3 ? 'Not yet. Let her gather speed first.' : ''; } },
      { say: 'Now ease the stick back, and she flies.', keys: ['down'], test: r => !r.me.rolling && r.up > 6, coach: r => r.me.rolling && r.stepT > 2 && r.me.stick.pitch < .2 ? 'Pull now. She is ready.' : '' },
      { say: 'Climb to 150 metres. Nose just above the horizon, no higher.', keys: ['up', 'down'], test: r => Math.min(1, r.up / 150) === 1 || Math.max(0, r.up / 150), coach: r => r.me.rolling ? 'Back on the grass. Pull again.' : strained(r) || (r.me.speed < 26 ? 'Too slow. Nose down a little, let her gather speed.' : r.me.th * DEG > 14 ? 'Too steep. She will run out of speed.' : Math.abs(bank(r)) > 14 ? level(r) : r.me.v[2] > .5 ? 'You are sinking. Nose up.' : '') },
      { say: 'Level off and hold it there.', keys: ['up'], hold: 3, test: flat, coach: level },
    ],
    report: r => ({ good: r.swing * DEG < 10 && r.tries === 0, rows: [['Swing on the ground', `${Math.round(r.swing * DEG)} degrees`], ['Left the grass at', `${Math.round(r.liftoff * 3.6)} km/h`]], line: r.swing * DEG < 10 ? 'Straight as a ruler.' : 'Smaller, earlier taps will keep her straighter.' }),
  },
  {
    id: 'turns', title: 'Turning', about: 'A full circle each way without losing height. Every fight is made of this.', from: 900, steps: [...circle(1), ...circle(-1)],
    report: r => ({ good: r.wander < 40, rows: [['Furthest from your height', `${Math.round(r.wander)} m`], ['Quickest circle', `${r.quick.toFixed(0)} seconds`]], line: r.wander < 40 ? 'Your height hardly moved.' : 'Try to stay within 40 metres of your height.' }),
  },
  {
    id: 'landing', title: 'Landing', about: 'Down to the grass, and still in one piece.', field: 'approach',
    steps: [
      { say: 'The airfield is ahead, under the marker. Throttle back to a third and let her sink.', keys: ['third', 'less'], test: r => r.me.throttle < .42, coach: r => r.astray() },
      { again: 0, say: 'Glide down at 100 to 130 km/h. The nose sets the speed, the throttle sets how fast you sink.', keys: ['up', 'down', 'more', 'less'], test: r => r.up < 18 && r.along > -900, bar: r => 1 - (r.up - 18) / 160,
        coach: r => { const want = clamp((-r.along - 60) * .09, 8, 260); return r.astray() || (kmh(r) < 92 ? 'Too slow. Nose down.' : kmh(r) > 150 ? 'Too fast. Nose up a little, throttle back.' : r.up < want - 40 ? 'You will land short. More throttle.' : r.up > want + 40 ? 'You are high. Throttle right back.' : ''); } },
      { again: 0, say: 'Shut the throttle. Hold her just above the grass, and keep easing back as she sinks.', keys: ['less', 'down'], test: r => r.me.rolling, coach: r => r.me.throttle > .12 ? 'Throttle shut.' : r.me.v[2] > 3.2 ? 'Sinking fast. Pull.' : r.me.v[2] < -.8 && r.up < 25 ? 'She is climbing again. Pull less.' : Math.abs(bank(r)) > 9 ? level(r) : r.up > 7 && r.me.v[2] < 1 ? 'A little lower first.' : '' },
      { say: 'Down. Keep straight until she stops.', keys: ['less', 'left', 'right'], test: r => r.me.rolling && r.me.speed < 1.5, bar: r => 1 - r.me.speed / 25, coach: r => r.me.throttle > .05 ? 'Throttle shut, or she will never stop.' : '' },
    ],
    report: r => ({ good: r.sink < 1.8 && r.tries === 0, rows: [['Touched down at', `${Math.round(r.fast * 3.6)} km/h, sinking ${r.sink.toFixed(1)} m a second`], ['Bounces', String(r.bounces)]], line: r.sink < 1.8 ? 'You hardly felt it.' : 'A little more back stick at the end, and you would hardly have felt it.' }),
    then: { sixty: ['On his first solo Bishop did everything he had been told to do at two feet, at forty. “So I made a perfect landing, only forty feet too high.”', 'bishop'], jasta: ['Richthofen wrecked his machine landing from his first solo, on 10 October 1915. “Two days later I went with passion at the flying and suddenly I could handle the apparatus.”', 'richthofen'] },
  },
  {
    id: 'stall', title: 'The stall', about: 'What happens when the wings run out of air, and how to get them back.', from: 1500,
    steps: [
      { say: 'Shut the throttle.', keys: ['less'], test: r => r.me.throttle < .06, bar: r => 1 - r.me.throttle },
      { say: 'Hold the nose up as she slows. Keep pulling until she shakes.', keys: ['down'], hold: .5, test: r => r.me.buffet > .3, bar: r => (42 - r.me.speed) / 19, coach: r => throttled(r, .1) || (r.me.speed < 30 && r.me.stick.pitch < .3 ? 'Pull right back.' : '') },
      { again: 1, say: 'That shaking is the warning. Push the nose down, full throttle, and she flies again.', keys: ['up', 'full'], enter: r => { r.h0 = r.me.alt; }, hold: .5, test: r => r.me.speed > 33 && r.me.buffet < .05 && r.me.throttle > .9, bar: r => (r.me.speed - 20) / 13, coach: r => r.me.throttle < .9 ? 'Full throttle.' : r.me.stick.pitch > .2 ? 'Let go of the stick. Pulling keeps her stalled.' : '' },
      { say: 'Level off, and we do it for real.', keys: ['up', 'down'], hold: 1.5, test: flat, coach: r => strained(r) || level(r), exit: r => { r.lost = Math.round(r.h0 - r.me.alt); } },
      { say: 'Now with your own hands: Full control. Shut the throttle and pull right back until the nose drops.', keys: ['less', 'down'], assist: false, test: r => r.me.gone > .55, bar: r => (42 - r.me.speed) / 19, coach: r => throttled(r, .1) || (r.me.speed < 28 && r.me.stick.pitch < .5 ? 'Pull right back and hold it.' : '') },
      { again: 4, say: 'Stalled! Nose down, full throttle. When she has speed, pull out gently, a little at a time.', keys: ['up', 'full', 'down'], enter: r => { r.h1 = r.me.alt; }, hold: 1, test: r => r.me.gone < .05 && r.me.speed > 33 && r.me.v[2] < 4 && Math.abs(bank(r)) < 30 && !r.me.spin,
        coach: r => r.me.spin ? `A wing has gone: she is spinning ${r.me.spin > 0 ? 'right' : 'left'}. ${r.me.spin > 0 ? 'Left' : 'Right'} pedal, and nose down.` : strained(r) || (r.me.gone > .3 && r.me.stick.pitch > -.1 ? 'Push. Pulling keeps her stalled.' : r.me.throttle < .9 ? 'Full throttle.' : Math.abs(bank(r)) > 30 ? level(r) : r.me.speed > 38 && r.me.v[2] > 4 ? 'Now you have speed. Ease her out.' : ''), exit: r => { r.lost2 = Math.round(r.h1 - r.me.alt); } },
    ],
    report: r => ({ good: r.lost2 < 120, rows: [['Height lost, Assisted', `${Math.max(0, r.lost)} m`], ['Height lost, Full control', `${Math.max(0, r.lost2)} m`]], line: r.lost2 < 120 ? 'Quickly caught.' : 'Push sooner, and you will lose less than 120 metres.' }),
  },
  {
    id: 'spin', title: 'The spin', about: 'One wing stalls first and she corkscrews down. Get out of it twice.', from: 2300, pedals: true,
    steps: [
      { say: 'Shut the throttle, and hold the nose up until she is slow.', keys: ['less', 'down'], test: r => r.me.throttle < .06 && r.me.speed < 28, bar: r => (42 - r.me.speed) / 14, coach: r => throttled(r, .05) },
      { say: 'Stick right back and full right pedal, together. Hold both.', keys: ['down', '+', 'pedalR'], hold: 1.2, test: r => !!r.me.spin, coach: r => r.me.stick.pitch < .85 ? 'Stick right back too.' : Math.abs(r.me.stick.yaw) < .8 ? 'And the pedal, all the way.' : r.me.speed > 36 ? 'Too fast to spin. Keep pulling.' : '' },
      { again: 0, say: 'You are spinning. In Assisted, just let go of everything.', keys: ['free'], enter: r => { r.h0 = r.me.alt; }, hold: .8, test: r => !r.me.spin && Math.abs(bank(r)) < 20 && r.me.th > -.2 && r.me.buffet < .3, coach: r => Math.abs(r.me.stick.pitch) + Math.abs(r.me.stick.yaw) + Math.abs(r.me.stick.roll) > .3 ? 'Hands off, feet off. Let her do it.' : '', exit: r => { r.lost = Math.round(r.h0 - r.me.alt); } },
      { say: 'Out, and level. Now stop one yourself. Full control: throttle shut, slow her down.', keys: ['less', 'down'], assist: false, test: r => r.me.throttle < .06 && r.me.speed < 27, bar: r => (42 - r.me.speed) / 15, coach: r => throttled(r, .05) || (Math.abs(bank(r)) > 35 ? level(r) : '') },
      { say: 'Stick right back, full left pedal, and hold them.', keys: ['down', '+', 'pedalL'], hold: 1.5, test: r => !!r.me.spin, coach: r => r.me.stick.pitch < .85 ? 'Stick right back too.' : Math.abs(r.me.stick.yaw) < .8 ? 'And the pedal, all the way.' : '' },
      { again: 3, say: r => `Spinning ${r.way > 0 ? 'right' : 'left'}. Full ${r.way > 0 ? 'left' : 'right'} pedal, against it. Then push the nose down.`, keys: r => [r.way > 0 ? 'pedalL' : 'pedalR', '+', 'up'], enter: r => { r.h1 = r.me.alt; r.way = r.me.spin || -1; r.t0 = r.b.t; }, tick: r => { if (r.me.spin) r.way = r.me.spin; }, hold: .25, test: r => !r.me.spin && r.me.gone < .3,
        coach: r => r.me.stick.yaw * r.way > .3 ? 'The other pedal! That one feeds the spin.' : r.me.stick.pitch > .1 ? 'Stick forward. Pulling keeps her in it.' : r.me.stick.yaw * r.way > -.5 ? `${r.way > 0 ? 'Left' : 'Right'} pedal, hard.` : r.me.stick.pitch > -.4 ? 'And push the nose down.' : 'Hold it. She will stop.', exit: r => { r.stop = r.b.t - r.t0; } },
      { again: 3, say: r => `It has stopped. Feet off, and pull out gently${r.control === 'keys' ? ', with short taps' : ''}. Then full throttle.`, keys: ['down'], hold: 1, test: r => !r.me.spin && r.me.v[2] < 3 && Math.abs(bank(r)) < 25 && r.me.buffet < .2 && r.me.speed > 30,
        coach: r => r.me.spin ? `She is off again. ${r.me.spin > 0 ? 'Left' : 'Right'} pedal, nose down.` : strained(r) || (r.me.buffet > .4 ? 'Pull less, she is about to stall again.' : Math.abs(r.me.stick.yaw) > .3 ? 'Feet off the pedals.' : Math.abs(bank(r)) > 25 ? level(r) : r.me.speed > 60 ? 'Pull now. She is getting fast.' : r.me.v[2] < 5 && r.me.speed < 32 ? 'Full throttle.' : ''), exit: r => { r.lost2 = Math.round(r.h1 - r.me.alt); } },
    ],
    report: r => ({ good: r.lost2 < 300, rows: [['Hands off, Assisted', `${Math.max(0, r.lost)} m lower`], ['By yourself, Full control', `stopped in ${r.stop.toFixed(1)} seconds, ${Math.max(0, r.lost2)} m lower`]], line: r.lost2 < 300 ? 'Now a spin is something you do, not something that happens to you.' : 'Be quicker with the opposite pedal and you will lose less than 300 metres.' }),
    then: { sixty: ['The British began to teach the way out of a spin around 1917, and the school at Gosport routinely taught it to instructors.', 'spins'], jasta: ['The Germans never formally taught it. British pupils began to learn the way out of a spin around 1917.', 'spins'] },
  },
  {
    id: 'guns', title: 'Shooting', about: 'Close in from behind, and make short bursts count.', from: 1000, target: { ahead: 420, right: 60, up: 10 },
    steps: [
      { say: 'There is your target, flying straight. Keep your eyes on him for a moment, then let go to look ahead.', keys: ['look'], hold: .5, test: r => r.eyes.look },
      { say: 'Get in behind him, closer than 150 metres.', keys: ['left', 'right', 'up', 'down'], hold: .6, test: r => r.R < 150 && r.angle < 40 && r.off < 50, bar: r => 1 - (r.R - 150) / 350, coach: r => r.where() || (r.closing > 25 && r.R < 260 ? 'You are closing fast. Throttle back.' : '') },
      { say: 'Put the sight on him and fire short bursts. Six hits.', keys: ['fire'], enter: r => { r.hits = 0; r.near = 160; }, test: r => hits(r, 6), coach: r => r.gunnery() },
      { say: 'Your gun has jammed. They do. Work the handle.', keys: ['jam'], enter: r => { r.me.jam = 1; r.b.jammed = true; }, test: r => !r.me.jam },
      { say: 'Now closer still: inside 100 metres, where you cannot miss. Ten hits.', keys: ['fire'], enter: r => { r.hits = 0; r.near = 105; }, test: r => hits(r, 10), coach: r => r.gunnery() },
    ],
    report: r => ({ good: r.rate > .2, rows: r.score(), line: r.rate > .2 ? 'That would have been the end of him.' : 'Get closer and fire less. One round in five should hit.' }),
    then: { sixty: ['Bishop practised on a square target on the ground at his airfield: “to the accuracy I acquired in this way I feel I owe most of my successes.”', 'bishop'], jasta: ['Richthofen asked Boelcke how he did it. “Well it is quite simple. I fly close to my man, aim well and then of course he falls down.”', 'richthofen'] },
  },
  {
    id: 'deflection', title: 'Leading the target', about: 'He is turning. Aim at where he will be, not where he is.', from: 1100, target: { ahead: 330, right: 190, up: 25, heading: -.9, bank: -22 },
    steps: [
      { say: 'He is turning in a wide circle. The marker shows where he will be when your bullets arrive. Put the sight on the marker, not on him. Five hits.', keys: ['fire'], enter: r => { r.hits = 0; r.near = 230; r.slant = 12; r.lead = true; }, test: r => hits(r, 5), coach: r => r.gunnery() },
      { say: 'Again, without the marker. The more you see of his side, the further ahead you aim. Five hits.', keys: ['fire'], enter: r => { r.hits = 0; r.near = 200; r.slant = 12; r.lead = false; }, test: r => hits(r, 5), coach: r => r.gunnery() },
      { say: 'He turns the other way, and tighter. Follow him round and lead him. Five hits.', keys: ['fire'], enter: r => { r.hits = 0; r.near = 200; r.slant = 12; r.lead = false; r.foe.want = 30; }, test: r => hits(r, 5), coach: r => r.gunnery() },
    ],
    report: r => ({ good: r.rate > .12, rows: r.score(), line: r.rate > .12 ? 'That is the hard one, and you have it.' : 'Shorter bursts, from closer. One round in eight is good shooting at a turning target.' }),
  },
  {
    id: 'fight', title: 'A first fight', about: 'He is new to this too, but his guns are loaded.', from: 1300, fight: true,
    steps: [
      { say: 'He is out there ahead, and he has seen you. Find him.', keys: ['look'], hold: .5, test: r => r.eyes.look || r.R < 400 },
      { say: 'Get behind him and bring him down. Turn with him, do not chase straight on.', keys: ['look', 'down', 'fire'], enter: r => { r.near = 200; r.slant = 0; }, test: r => r.foe.out, bar: r => null,
        coach: r => strained(r) || (r.up < 200 ? 'You are low. Forget him and climb.' : r.hunted() && r.foe.brain.foe ? 'He is behind you! Bank and pull, and keep turning.' : !r.foe.brain.foe && r.R < 600 && r.R > 200 && r.off < 60 ? 'He has lost sight of you. Get in behind him now.' : r.me.speed < 26 ? 'Too slow. Nose down, get your speed back.' : r.where() || (r.R < 45 ? 'Too close. Ease off.' : r.R < 200 && r.off < 30 && !r.me.trigger ? 'Now. A short burst.' : r.gunnery())) },
    ],
    report: r => ({ good: r.me.hp.pilot === 1, rows: r.score(), line: r.me.hp.pilot < 1 ? 'You brought him down, and he hit you too. Look behind more often.' : 'That is what it was all for. The squadron is waiting for you.' }),
  },
];

export { BOOKS };
export class School {
  // side: 'sixty' or 'jasta', which decides what you fly and where. control: keys, mouse, stick or touch
  constructor(id, side = 'sixty', control = 'keys', rand = Math.random) {
    const L = this.lesson = LESSONS.find(l => l.id === id), british = !/^(jasta|fa62)$/.test(side), S = british ? 'A' : 'C'; side = british ? 'sixty' : 'jasta'; this.side = side; this.control = control; this.def = { hour: 'morning', cloud: .3 };
    const b = this.b = new Battle(rand); b.flak = () => {}; air.wind = [0, 0]; this.type = british ? 'nieuport' : 'albatros_d3'; const f = british ? FIELDS.filescamp : FIELDS.brayelle; this.base = f; this.way = british ? Math.PI / 2 : -Math.PI / 2; this.out = Math.sin(this.way);
    if (L.field) this.home = f;
    this.me = b.add({ type: this.type, side: S, player: true, pilot: 'You', at: [f[0], f[1], ground(...f) + 900], heading: this.way, kmh: 150 }); this.me.lesson = L.id === 'stall' || L.id === 'spin'; this.aloft();
    if (L.target) this.add(british ? 'be2c' : 'dfw', british ? 'C' : 'A');
    if (L.fight) { const m = this.me, c = Math.cos(m.psi), s = Math.sin(m.psi); this.foe = b.add({ type: british ? 'albatros_d3' : 'nieuport', side: british ? 'C' : 'A', skill: .08, at: [m.pos[0] + c * 900 - s * 250, m.pos[1] + s * 900 + c * 250, m.alt - 60], heading: m.psi + 1.9, sees: 9e3, kmh: 145 }); this.foe.gLimit = 1.75; b.choose = () => this.me.out || b.t % 28 > 13 ? null : this.me; const c1 = this.me.pos; this.foe.brain.route = [0, 1, 2, 3].map(k => [c1[0] + 1500 * Math.cos(k * 1.57), c1[1] + 1500 * Math.sin(k * 1.57), m.alt]); }       // he pulls gently, and every so often he loses sight of you and flies on
    this.eyes = {}; this.i = -1; this.spent = []; this.stepT = 0; this.held = 0; this.tries = 0; this.turned = 0; this.hits = 0; this.fired0 = this.me.hitsMade; this.shots = 0; this.landed = 0; this.ranges = []; this.misses = []; this.lastHit = -9; this.near = 200; this.slant = 0; this.R = 1e4; this.angle = 0; this.off = 180; this.closing = 0; this.far = 0; this.burst = 0; this.bounces = 0; this.sink = 0; this.fast = 0; this.liftoff = 0; this.tip = ''; this.tipT = 0; this.praise = 0; this.measure(0); this.steps = L.steps.filter(s => !s.when || s.when(this)); this.next();
  }
  get step1() { return this.steps[this.i]; }
  get text() { const s = this.step1; return s ? typeof s.say === 'function' ? s.say(this) : s.say : ''; }
  get keys() { const s = this.step1; return s ? typeof s.keys === 'function' ? s.keys(this) : s.keys || [] : []; }
  // 1 for the first 20 seconds of a step, tries included, and 3 after a minute
  get slack() { return 1 + clamp(((this.spent?.[this.i] || 0) - 20) / 20, 0, 2); }
  get progress() { const s = this.step1; if (!s) return 1; if (this.praise) return 1; if (s.hold && this.held) return clamp(this.held * this.slack / s.hold, 0, 1); const v = s.bar ? s.bar(this) : +s.test(this); return v === null ? null : clamp(v || 0, 0, .99); }
  get target() { return this.home && [this.home[0] + 100, this.home[1], -ground(...this.home) - 12]; }
  get order() { return this.lesson.field === 'approach' && !this.me.rolling ? 'Your airfield' : ''; }
  get foesLeft() { return []; }
  // Where the bullets and he will meet, for the lesson that shows it
  get marks() { const f = this.foe, m = this.me; if (!this.lead || !f || this.R > 700) return []; const t = this.R / 745 * (1 + .3 * this.R / 745); return [{ pos: f.pos.map((k, i) => k + (f.v[i] - m.v[i]) * t), text: this.R < 330 ? 'aim here' : '' }]; }

  // Level in the air at the lesson's height, or on the airfield, or on the way in to it
  aloft() {
    const L = this.lesson, a = this.me, [n, e] = this.base, s = this.out; let at = [n - 700, e - 300 * s], h = L.from, v = 42;
    if (L.field === 'parked') { at = [n + 125, e - 250 * s]; h = 2; v = 0; } if (L.field === 'approach') { at = [n + 100, e - 2000 * s]; h = 175; v = 38; } if (L.fight) at = [n, e + 1500 * s];
    if (this.age && !L.field) at = [a.pos[0], a.pos[1]];
    a.pos = [...at, -(L.field === 'parked' ? ground(...at) + 2 : Math.max(ground(...at), ground(...this.base)) + h)]; a.q = euler(0, v ? .03 : .2, this.way); a.v = [0, s * v, 0]; a.w = [0, 0, 0]; a.attitude(); a.speed = v; a.throttle = v ? L.field ? .8 : 1 : 0; a.rpm = v ? 1150 : 450; a.rolling = !v; a.spin = 0; a.falling = false; a.alpha = a.gone = a.buffet = 0; a.p0 = null; a.settle();
  }
  add(type, side) { const b = this.b, a = this.foe = b.add({ type, side, pilot: 'Target', at: [0, 0, 900], job: 'target', kmh: 118 }); b.brains = b.brains.filter(q => q.ac !== a); a.gt = Infinity; a.tame = true; a.want = this.lesson.target.bank || 0; this.send(); }
  // Puts the target ahead of you
  send() { const t = this.lesson.target, m = this.me, a = this.foe, c = Math.cos(m.psi), s = Math.sin(m.psi), side = a.want > 0 ? -1 : 1, right = t.right * side, psi = m.psi + (t.heading || 0) * side; a.pos = [m.pos[0] + c * t.ahead - s * right, m.pos[1] + s * t.ahead + c * right, m.pos[2] - t.up]; a.q = euler(a.want / DEG, .03, psi); a.v = [Math.cos(psi) * 33, Math.sin(psi) * 33, 0]; a.w = [0, 0, 0]; a.attitude(); a.settle(); a.p0 = null; this.high = a.alt; this.far = 0; }
  // He flies his circle by hand; a target cannot be hurt, whatever you put into him
  lead1() { const a = this.foe, s = a.stick; s.roll = clamp((a.want / DEG - a.phi) * 1.6); s.pitch = clamp((this.high - a.alt) * .02 + a.v[2] * .12); a.throttle = clamp(.6 + (33 - a.speed) * .08, .15, 1); for (const k in a.hp) a.hp[k] = 1; a.fire = 0; a.lean = 0; a.dry = false; a.petrol = 1; if (!a.broken) a.cause = ''; }

  next() { this.step1?.exit?.(this); this.begin(); }
  begin() { this.i++; this.stepT = this.held = 0; this.praise = 0; this.tip = ''; this.tipT = 0; const s = this.step1; if (!s) return this.pass(); const own = s.assist !== undefined ? s.assist : null; if (own !== null && this.me.assist !== own) { this.me.assist = own; this.me.settle(); } s.enter?.(this); }
  skip() { if (this.result) return; this.skipped = true; this.next(); }
  pass() { let q = { rows: [], line: '', good: false }; try { q = this.lesson.report(this); } catch { /* a skipped step left nothing to measure */ } this.result = this.skipped ? { passed: false, skipped: true, good: false, rows: [], line: 'Some steps were skipped, so this one is not in your log book yet.' } : { passed: true, ...q }; this.wait = 0; }
  fail(line) { this.result ||= { passed: false, good: false, rows: [], line }; this.wait ??= 0; }

  measure(dt) {
    const m = this.me, f = this.foe; this.up = m.alt - ground(m.pos[0], m.pos[1]) - (m.gear?.sit || 1.5); this.along = (m.pos[1] - this.base[1]) * this.out; this.aside = -(m.pos[0] - this.base[0] - 100) * this.out;
    if (dt) this.turned += wrap(m.psi - (this.psiWas ?? m.psi)); this.psiWas = m.psi;
    if (!f) return; const l = m.local(f.pos), R = Math.hypot(...l) || 1, was = this.R; this.R = R; if (dt) this.closing += (clamp((was - R) / dt, -200, 200) - this.closing) * Math.min(1, dt * 4); this.at = l; this.off = Math.acos(clamp(l[0] / R)) * DEG;
    const v = Math.hypot(...f.v) || 1, d = f.pos.map((k, i) => (k - m.pos[i]) / R); this.angle = Math.acos(clamp(d.reduce((s, k, i) => s + k * f.v[i] / v, 0))) * DEG;     // 0: you are straight behind him; 90: he crosses
  }
  // Follows every round to where it passes him, so the instructor can say which way it missed
  watch() {
    const m = this.me, f = this.foe; if (!f) return; const t = this.b.t;
    for (const q of this.b.guns.list) {
      if (q.by !== m || q.gone) continue; if (!q.from) { this.shots++; this.burst = t - (this.shotAt ?? -9) < .4 ? this.burst + t - this.shotAt : 0; this.shotAt = t; q.from = true; }
      const d = q.p.map((k, i) => k - f.pos[i]), R = Math.hypot(...d); if (q.R !== undefined && R > q.R) { q.gone = true; const e = d.map((k, i) => k - q.d[i]), w = -(q.d[0] * e[0] + q.d[1] * e[1] + q.d[2] * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1), o = q.d.map((k, i) => k + e[i] * clamp(w, 0, 1)); if (Math.hypot(...o) < 70) { const v = Math.hypot(...f.v) || 1, b = m.local(o.map((k, i) => k + m.pos[i])); this.misses.push({ t, ahead: o.reduce((s, k, i) => s + k * f.v[i] / v, 0), right: b[1], up: -b[2] }); if (this.misses.length > 40) this.misses.shift(); } } q.R = R; q.d = d;
    }
    const n = m.hitsMade - this.landed; if (n > 0) { this.landed = m.hitsMade; this.lastHit = t; this.ranges.push(...Array(n).fill(this.R)); if (this.R <= this.near * (.75 + .25 * this.slack) + 5 && this.angle >= this.slant / this.slack) this.hits += n; else this.why = this.R > this.near + 5 ? `Hit, but from ${Math.round(this.R / 10) * 10} metres. Closer than ${this.near} counts.` : 'Hit, but from dead behind. Drop back until you see more of his side.'; this.whyT = t; }
  }
  // ---------- what the instructor sees ----------
  astray() { const m = this.me, a = -this.along; if (m.rolling || a < 150) return Math.abs(bank(this)) > 20 && !m.rolling ? level(this) : ''; const d = wrap(Math.atan2(-this.aside, a) - wrap(m.psi - this.way)); return Math.abs(bank(this)) > 30 ? level(this) : d > .16 ? 'The field is to your right.' : d < -.16 ? 'The field is to your left.' : ''; }
  where() { const [x, y, z] = this.at, side = y > 0 ? 'right' : 'left'; if (this.off < 25) return ''; if (x < 0) return `He is behind you, to the ${side}. Bank ${side} and pull.`; return Math.abs(y) > Math.abs(z) * .6 ? `He is to your ${side}. Bank ${side} and pull.` : z > 0 ? 'He is below you. Nose down.' : 'He is above you. Pull.'; }
  hunted() { const l = this.foe.local(this.me.pos); return !this.foe.out && this.R < 320 && l[0] > 0 && Math.hypot(l[1], l[2]) < l[0] * .5 && this.at[0] < 0; }
  gunnery() {
    const t = this.b.t, m = this.me; if (m.jam) return this.control === 'keys' ? 'A jam. Press J.' : 'A jam. Clear it.'; if (this.why && this.whyT > t - 2) return this.why; const w = this.where(); if (w) return w; if (this.R < 38) return 'Too close! You will hit him.'; if (this.closing > 22 && this.R < 190 && this.angle < 50) return 'You are closing fast. Throttle back.';
    if (m.trigger && this.burst > 2.2) return 'Short bursts. Long ones jam the gun.'; if (this.angle < this.slant - 2 && this.off < 25) return `You are right behind him. Drop back to about ${this.near / 2} metres and lead him.`; if (this.R > this.near) return m.trigger ? `Too far: ${Math.round(this.R / 10) * 10} metres. Hold your fire and close in.` : 'Closer.';
    const l = this.misses.filter(q => q.t > t - 1.6); if (l.length < 4 || this.lastHit > t - .8) return ''; const mean = k => l.reduce((s, q) => s + q[k], 0) / l.length, right = mean('right'), up = mean('up'), ahead = mean('ahead'), n = v => { const d = Math.max(1, Math.round(Math.abs(v))); return `${d} metre${d > 1 ? 's' : ''}`; };
    if (Math.abs(up) > Math.abs(right)) return up > 0 ? `Your shots pass ${n(up)} over him. Aim lower.` : `Your shots pass ${n(up)} under him. Aim higher.`;
    if (this.angle > 14 && Math.abs(ahead) > .8) return ahead < 0 ? `Your shots pass ${n(right)} behind him. Aim further ahead.` : `Your shots pass ${n(right)} in front of him. Aim closer to him.`; return `Your shots pass ${n(right)} to the ${right > 0 ? 'right' : 'left'}.`;
  }
  get rate() { return this.landed / Math.max(1, this.shots); }
  score() { const r = this.ranges; return [['Rounds and hits', `${this.shots} fired, ${this.landed} hit (${Math.round(this.rate * 100)}%)`], ['Average range of a hit', r.length ? `${Math.round(r.reduce((s, k) => s + k, 0) / r.length)} m` : '-']]; }
  // Back to the lesson's height when things have gone too far, saying why. A step that begins in the middle of a stall or a spin starts again from the way into it
  rescue(why) {
    this.tries++; this.aloft(); this.psiWas = this.me.psi; this.turned = 0; if (this.foe?.tame) this.send();
    this.i = (this.step1.again ?? this.i) - 1; this.begin(); this.tip = why; this.tipT = -3;
  }

  step(dt) {
    const m = this.me, was = m.rolling, sink = m.v[2], fast = m.speed; if (this.foe?.tame) this.lead1(); this.b.step(dt); this.age = true; this.measure(dt); this.watch(); this.stepT += dt; if (this.i >= 0) this.spent[this.i] = (this.spent[this.i] || 0) + dt; m.wide = this.slack; m.reach = this.slack > 1.4 ? [600, .6] : null; if (this.lesson.fight) m.punch = this.slack;
    if (was && !m.rolling) this.liftoff ||= m.speed; if (this.lesson.field === 'approach' && !this.down && (m.rolling || m.v[2] < sink - .8 && this.up < 1)) { this.down = true; this.sink = Math.max(0, sink); this.fast = fast; } if (this.lesson.field && this.b.events.some(e => e.kind === 'bounce' && !e.counted && (e.counted = true))) this.bounces++;
    if (!m.rounds && !m.drums && !this.lesson.fight) { m.rounds = m.t.rounds; m.drums = m.t.drums || 0; }
    if (m.out && !this.result) this.fail(m.broken ? `${m.cause}. ${m.cause.startsWith('Collided') ? 'Keep 40 metres between you.' : 'Pull and dive more gently when she creaks.'}` : `${m.cause}.`);
    if (this.result) { this.wait += dt; if (this.wait > (this.result.passed ? this.lesson.fight ? 4 : 2.2 : m.crashed ? 2.5 : 5)) this.done = true; return; }
    // nobody hits the ground at school if it can be helped
    const L = this.lesson; if (L.from && !L.fight && this.up < Math.min(260, L.from * .3) + Math.max(0, m.v[2]) * 3) return this.rescue('Too low. I have put you back up. Try that again.');
    if (L.field === 'approach' && !m.rolling && this.along > 700) return this.rescue('Too long. Round we go, and in again.'); if (L.field === 'approach' && !m.rolling && Math.abs(this.aside) > 1400) return this.rescue('That is not the way to the field. In again.');
    // going round and round each other without a hit for the best part of a minute teaches nobody anything: he is sent in afresh
    if (this.foe?.tame) { const n = `${this.i} ${m.hitsMade}`; this.idle = n === this.counted ? (this.idle || 0) + dt : 0; this.counted = n; if (this.idle > 50) { this.idle = 0; this.send(); this.tip = 'You are chasing each other round. Here he comes again, ahead of you.'; this.tipT = -3; } }
    if (this.foe?.tame) { this.far = this.R > 900 || this.R > 420 && this.off > 80 ? this.far + dt : 0; if (this.far > 9) { this.send(); this.tip = 'You lost him. Here he comes again, ahead of you.'; this.tipT = -3; } }
    const s = this.step1; s.tick?.(this); if (this.praise) { if ((this.praise -= dt) <= 0) this.next(); return; }
    const ok = s.test(this) === true; this.held = ok ? this.held + dt : Math.max(0, this.held - dt * 2); if (ok && this.held >= (s.hold || 0) / this.slack) { this.praise = this.i < this.steps.length - 1 && !s.quick ? .7 : .01; this.tip = ''; return; }
    // advice stays long enough to read, and does not flicker
    this.tipT += dt; if (this.tipT > (this.tip ? 1.6 : .35)) { const say = s.coach?.(this) || ''; if (say !== this.tip) { this.tip = say; this.tipT = 0; } }
  }
}
