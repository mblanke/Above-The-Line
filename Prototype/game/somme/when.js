// Which front line each Somme flight is flown over. It stands by itself because region.js needs it first
export const LINES = ['july16', 'sept16', 'nov16', '1918'];
export const WHEN = { firstday: 'july16', ball: 'sept16', hawker: 'nov16', last: '1918', bridges: '1918', free: 'july16', free1918: '1918' };

// The missions of 24 Squadron (hawker.js) and of the Flying Circus (circus.js) that happened on this map: [line, latitude where the fight is laid]
export const MOVES = {
  sq24: {},
  circus: {},
};
// Where a mission is flown: the address of its front. Empty over Arras
export const sommeFor = (campaign, mission) => {
  const m = MOVES[campaign]?.[mission];
  return m ? 'somme-' + m[0] : '';
};
