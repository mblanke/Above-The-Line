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
test('everything lies where it lay, in two pieces, without the blades, and each part keeps what it is made of', () => {
  const { body } = make(new Paper()), wing = body.children[0].children[0].material; wing.customProgramCacheKey = () => 'skin'; wing.onBeforeCompile = s => Object.assign(s.uniforms, { wear: { value: new THREE.Vector3(1, .5, 0) }, rib: { value: new THREE.Vector2(.4, .3) } }); wing.roughness = .8; body.children[1].children[0].material.color.setRGB(.25, .5, 1);
  const { made } = plain(body); assert.equal(made.length, 2); const g = made[0][0], { position: p, worn, ribs, color, uv } = g.attributes; g.computeBoundingBox(); assert.equal(p.count, 72);      // wing, engine and hub
  assert.ok(Math.abs(g.boundingBox.max.x - 2) < 1e-5); assert.ok(Math.abs(g.boundingBox.min.z + 2.5) < 1e-5); for (const v of uv.array) assert.ok(v >= 0 && v <= 1);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, `${a} ${b}`); near(worn.getY(0), .5); near(worn.getW(0), .8); near(ribs.getY(0), .3); near(worn.getY(30), 0); near(ribs.getY(30), 0); near(color.getX(0), 1); near(color.getX(30), .25); near(color.getY(30), .5);
});
test('a copy of the model does not copy it: three would write every corner of it out as text', () => {
  const { body } = make(new Paper()); body.userData.afar = plain(body); assert.ok(body.userData.afar.made); assert.equal(JSON.stringify(body.userData), '{}');
});
test('a coat that cannot be copied is always drawn in full', () => assert.equal(plain(make({ width: 4 }).body), null));
test('it changes over by size on the screen, not back and forth, and never when broken', () => {
  const { body, prop } = make(new Paper()), group = new THREE.Group(); group.add(body); const a = new Afar(plain(body), group, body, [prop], []), full = () => body.visible && !a.far.visible, small = () => !body.visible && a.far.visible;
  a.step(.05, false); assert.ok(full()); a.step(.16, false); assert.ok(small()); a.step(.14, false); assert.ok(small()); a.step(.13, false); assert.ok(full()); a.step(.5, true); assert.ok(full()); a.step(.5, false); assert.ok(small());
  // what is not drawn is left alone while a picture is drawn, and only then
  const part = body.children[0]; group.position.x = 5; Afar.drawing = true; group.updateMatrixWorld(); Afar.drawing = false; assert.equal(part.matrixWorld.elements[12], 0); group.updateMatrixWorld(true); assert.equal(part.matrixWorld.elements[12], 5);
});
