// The last flight taken off the file
import test from 'node:test'; import assert from 'node:assert/strict';
import { fresh, settle, SIXTY } from '../game/campaign.js'; import { entry, without, told } from '../game/strike.js';

const claim = { what: 'Albatros D.III', who: '', ok: true }, r = (o = {}) => ({ fate: 'home', ok: true, claims: [], lost: [], wards: null, ...o }), copy = s => JSON.parse(JSON.stringify(s));
test('the file is exactly as before the flight, whatever the flight did to it', () => {
  const s = fresh(); settle(s, r({ claims: [claim] }), SIXTY); let kept;
  for (const q of [r({ claims: [claim, claim, claim, claim, claim, claim] }), r({ fate: 'wounded', ok: false, lost: ['Hall'] }), r({ fate: 'killed', ok: false })]) { const before = JSON.stringify(s); settle(s, q, SIXTY); kept = copy(entry('atl_campaign', before, s, q)); assert.deepEqual(without('atl_campaign', copy(s), kept).war, JSON.parse(before)); }
  assert.equal(without('atl_jasta', copy(s), kept), null, 'another campaign'); settle(s, r(), SIXTY); assert.equal(without('atl_campaign', s, kept), null, 'another flight since');
});
test('a flight from before the game kept the file is worked back, or left alone', () => {
  // The shape of a real file: a good first flight, then shot down and wounded with one confirmed, and promoted for it
  const s = fresh(); settle(s, r({ claims: [claim] }), SIXTY); const before = copy(s); settle(s, r({ fate: 'wounded', ok: false, claims: [claim] }), SIXTY); assert.equal(s.grade, 1); assert.equal(s.wounds, 1);
  const q = without('atl_campaign', copy(s), null); assert.deepEqual(q.war, before); assert.match(told(q, '4 April'), /4 April: shot down, wounded, 1 confirmed/);
  s.medals.push('Military Cross'); assert.equal(without('atl_campaign', s, null), null); assert.equal(without('atl_campaign', fresh(), null), null); assert.equal(without('atl_campaign', null, null), null);
});
