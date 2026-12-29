// An aircraft seen from far off (afar.js): one surface out of many, in the right place, and the switch between the two
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
class Paper { constructor() { this.width = this.height = 8; } getContext() { return { drawImage() {}, fillRect() {} }; } }
globalThis.HTMLCanvasElement = Paper; globalThis.ImageBitmap = class {}; globalThis.HTMLImageElement = class {}; globalThis.document = { createElement: () => new Paper() };
const { Afar, plain } = await import('../game/afar.js');
const mesh = (g, name, o = {}) => new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial(o), { name })), node = (name, ...kids) => { const n = new THREE.Group(); n.name = name; n.add(...kids); return n; };
const make = image => {
  const body = new THREE.Group(), wing = node('wing_upper_R', mesh(new THREE.BoxGeometry(4, .1, 1), 'linen_wing', { map: new THREE.Texture(image) })), engine = node('engine_0', mesh(new THREE.BoxGeometry(1, 1, 1), 'steel_std')), prop = node('propeller_0', mesh(new THREE.BoxGeometry(2, .1, .1), 'wood_x'), mesh(new THREE.BoxGeometry(.2, .2, .2), 'steel_std'));
  engine.position.set(0, 0, -2); body.add(wing, engine, prop, node('wires', mesh(new THREE.BoxGeometry(1, 1, 1), 'wire_std', { transparent: true }))); return { body, prop };
};
test('everything lies where it lay, in three pieces, without the blades', () => {
  const { body } = make(new Paper()), { made } = plain(body); assert.equal(made.length, 3); const [cloth, rest] = made.map(m => m[0]); cloth.computeBoundingBox(); rest.computeBoundingBox();
  assert.ok(Math.abs(cloth.boundingBox.max.x - 2) < 1e-5); assert.ok(Math.abs(rest.boundingBox.min.z + 2.5) < 1e-5); assert.equal(rest.attributes.position.count, 48);      // engine and hub
  for (const v of cloth.attributes.uv.array) assert.ok(v >= 0 && v <= 1);
});
test('a coat that cannot be copied is always drawn in full', () => assert.equal(plain(make({ width: 4 }).body), null));
test('it changes over by size on the screen, not back and forth, and never when broken', () => {
  const { body, prop } = make(new Paper()), group = new THREE.Group(); group.add(body); const a = new Afar(plain(body), group, body, [prop], []), full = () => body.visible && !a.far.visible, small = () => !body.visible && a.far.visible;
  a.step(.05, false); assert.ok(full()); a.step(.16, false); assert.ok(small()); a.step(.14, false); assert.ok(small()); a.step(.13, false); assert.ok(full()); a.step(.5, true); assert.ok(full()); a.step(.5, false); assert.ok(small());
  // what is not drawn is left alone while a picture is drawn, and only then
  const part = body.children[0]; group.position.x = 5; Afar.drawing = true; group.updateMatrixWorld(); Afar.drawing = false; assert.equal(part.matrixWorld.elements[12], 0); group.updateMatrixWorld(true); assert.equal(part.matrixWorld.elements[12], 5);
});
