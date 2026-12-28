// Which front line each Somme flight is flown over. It stands by itself because region.js needs it first
export const LINES = ['july16', 'aug16', 'sept16', 'nov16', '1918', '1918aug'];
export const WHEN = { ball: 'aug16', hawker: 'nov16', last: '1918', bridges: '1918aug', free: 'july16' };

// The missions of 24 Squadron (hawker.js) and of the Flying Circus (circus.js) that happened on this map: [line, then where its points lie, latitude and longitude].
// The places are those the missions name, by eye. Where one lay so deep that you would fly for ten minutes to reach it, the flight goes only as far as DEEP (moves.js)
export const MOVES = {
  sq24: {
    westwind: ['july16', [50.022, 2.668]],
    grandcourt: ['july16', [50.045, 2.665]],
    fourth: ['july16', [50.088, 2.722], [50.096, 2.738]],
    bapaume: ['july16', [50.1, 2.84]],
    pozieres: ['july16', [50.03, 2.728]],
    miraumont: ['july16', [50.095, 2.74]],
    firstday: ['july16', [50.088, 2.755]],
    whale: ['aug16', [50.048, 2.821]],
    allaines: ['aug16', [49.985, 2.905]],
    nurse: ['aug16', [50.052, 2.79], [50.06, 2.8]],
    byrne: ['aug16', [50.07, 2.876]],
    tanks: ['aug16', [50.042, 2.885]],
    velu: ['sept16', [50.045, 2.955]],
    boelcke: ['sept16', [50.066, 2.8]],
    crawford: ['nov16', [50.07, 2.86]],
    kirmaier: ['nov16', [50.042, 2.905]],
    major: ['nov16', [50.07, 2.865]],
  },
  circus: {
    combles: ['nov16', [50.01, 2.965]],
    burning: ['1918', [50.04, 2.672]],
    contalmaison: ['1918', [50.02, 2.655]],
    udet: ['1918', [49.99, 2.628]],
    hundred: ['1918', [49.955, 2.616]],
    morcourt: ['1918', [49.89, 2.6]],
    lamotte: ['1918', [49.873, 2.565]],
    hangard: ['1918', [49.82, 2.551]],
    eighty: ['1918', [49.888, 2.586]],
    april21: ['1918', [49.932, 2.612]],
    after: ['1918', [49.785, 2.515]],
    weiss: ['1918', [49.9, 2.592]],
    chipilly: ['1918', [49.912, 2.612]],
    wolff: ['1918', [49.872, 2.578]],
    chaulnes: ['1918aug', [49.825, 2.803]],
  },
};
// Where a mission is flown: the address of its front. Empty over Arras
export const sommeFor = (campaign, mission) => {
  const m = MOVES[campaign]?.[mission];
  return m ? 'somme-' + m[0] : '';
};
