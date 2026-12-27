// Paint schemes to start from. "source" says where a real one is described; what the source leaves out is ours, and "note" says so.
// real: 1 = described by the source, 0 = made up for the game.
const E = 'https://info.eduard.com/en/', NAVAL = { source: ['Bleaseworld, 10 Naval Squadron Camels', 'https://bleaseworld.blogspot.com/2009/08/10-naval-squadron-camels.html'], note: 'The source gives the stripes and the flight letter behind the cockpit. How far back the stripes run is ours.' };
const JG = 'Warfare History Network, "The Red Baron\'s Band of Brothers"', RED = '#a01c17', FOKKER = ['IPMS Stockholm, Fokker Dr.I Aces', 'https://www.ipmsstockholm.se/home/fokker-dr-i-aces'], ED3 = ['Eduard, markings for the Albatros D.III', E + '01-2024-1/markings-albatros-diii-1-48'], ED7 = ['Eduard, markings for the Fokker D.VII', E + '02-2024-1/markings-for-fokker-dviif-1-48'];
export const SCHEMES = {
  albatros_d3: [
    { name: 'Manfred von Richthofen, Jasta 11', real: 1, source: [JG], s: { nose: { c: RED }, body: { c: RED }, tail: { c: RED }, rudder: { c: RED }, wheels: { c: RED } } },
    { name: 'Lothar von Richthofen, Jasta 11', real: 1, source: ED3, s: { body: { c: '#b98444', p: 'band', c2: 'red', at: .4, w: .1 }, nose: { c: '#b98444' }, tail: { c: 'olive' }, rudder: { c: 'olive' } } , note: 'Bare wood with a red band behind the cockpit.' },
    { name: 'Kurt Wolff, Jasta 11', real: 1, source: [JG], s: { nose: { c: 'green' }, body: { c: RED }, rudder: { c: RED } } },
    { name: 'Rudolf Berthold, Jasta 18', real: 1, source: ED3, note: 'Red nose and blue fuselage. The blue tail is ours.', s: { nose: { c: 'red' }, body: { c: 'navy' }, tail: { c: 'navy' }, rudder: { c: 'navy' }, wheels: { c: 'red' }, long: .55 } },
    { name: 'Franz Ray, Jasta 28', real: 1, source: ED3, note: 'The rear half of the fuselage was blue-violet. The rest is ours.', s: { nose: { c: '#b98444' }, body: { c: '#b98444', p: 'half', c2: 'violet' }, tail: { c: 'violet' }, rudder: { c: 'violet' }, wheels: { c: 'grey' } } },
  ],
  albatros: [
    { name: 'Joachim von Hippel, Jasta 5', real: 1, source: ['San Diego Air and Space Museum', 'https://sandiegoairandspace.org/collection/item/albatros-d-va-reproduction'], note: 'The red edge round the green tail is left out.', s: { nose: { c: 'grey' }, body: { c: 'grey' }, tail: { c: 'green' }, rudder: { c: 'green' }, wheels: { c: 'green' }, badge: { k: 'bolt', c: 'red', c2: 'white', s: 1 } } },
    { name: '“Stropp”, Jasta 46', real: 1, source: ['Smithsonian, Albatros D.Va', 'https://www.si.edu/object/albatros-dva:nasm_A19500092000'], note: 'Nobody knows what the word meant. The museum\'s aircraft is a D.Va.', s: { body: { c: '#b98444' }, tail: { c: 'green', p: 'stripes', c2: 'yellow', n: 5 }, rudder: { c: '#b98444' }, text: { t: 'Stropp', f: 'black', c: 'black', at: .36 } } },
  ],
  dr1: [
    { name: 'Manfred von Richthofen, JG I', real: 1, source: ['As painted in this game\'s Famous fights'], s: { nose: { c: 'red' }, body: { c: 'red' }, tail: { c: 'red' }, rudder: { c: 'white' }, top: { c: 'red' }, under: { c: 'red' }, wheels: { c: 'red' }, struts: { c: 'red' } } },
    { name: 'Josef Jacobs, Jasta 7', real: 1, source: FOKKER, note: 'Black all over. His badge, a devil, is left out.', s: { nose: { c: 'black' }, body: { c: 'black' }, tail: { c: 'black' }, rudder: { c: 'black' }, top: { c: 'black' }, under: { c: 'black' }, wheels: { c: 'black' }, struts: { c: 'black' } } },
    { name: 'Lothar von Richthofen, Jasta 11', real: 1, source: FOKKER, note: 'Red cowling, struts and wheels, yellow tail.', s: { nose: { c: 'red' }, tail: { c: 'yellow' }, rudder: { c: 'yellow' }, wheels: { c: 'red' }, struts: { c: 'red' } } },
  ],
  d7: [
    { name: 'Jasta 15, summer 1918', real: 1, source: ['Franks, Bailey and Guest 1993, page 36, as quoted by Wikipedia', 'https://en.wikipedia.org/wiki/Jasta_15'], note: 'Royal blue, brown rudder, red nose back to the cockpit.', s: { nose: { c: 'red' }, body: { c: 'blue' }, tail: { c: 'blue' }, rudder: { c: 'brown' }, wheels: { c: 'blue' }, long: .9 } },
    { name: 'Karl Bolle, Jasta 2', real: 1, source: ED7, note: 'A broad yellow stripe with white and black lines. Its place, and the black and white tail, are ours.', s: { body: { c: 'olive', p: 'band', c2: 'yellow', c3: 'white', at: .3, w: .16 }, tail: { c: 'white', p: 'half', c2: 'black' }, rudder: { c: 'white' } } },
    { name: 'Ernst Udet, Jasta 4', real: 1, source: ED7, note: 'Red and white stripes on the upper wing; those on the lower wing are ours. The source calls the pattern uncertain; the red fuselage is from general knowledge, unsourced.', s: { nose: { c: 'red' }, body: { c: 'red' }, tail: { c: 'red' }, rudder: { c: 'white' }, top: { c: 'red', p: 'stripes', c2: 'white', n: 16 }, wheels: { c: 'red' }, text: { t: 'LO', f: 'block', c: 'white', at: .32 } } },
  ],
  camel: [
    ...[['A', 'black'], ['B', 'red'], ['C', 'blue']].map(([f, c]) => ({ name: `10 Naval Squadron, ${f} Flight`, real: 1, ...NAVAL, s: { nose: { c: 'white', p: 'stripes', c2: c, n: 10 }, wheels: { c }, long: .55, text: { t: f, f: 'block', c: 'white', at: .4, s: .8 } } })),
    { name: 'William Barker, 66 Squadron', real: 1, source: ['Large Scale Planes, William Barker\'s B6313', 'https://largescaleplanes.com/articles/article.php?aid=3147'], note: 'Black nose and tail, bands of white and black, and a red heart pierced by an arrow. The heart was on the fin; here it is behind the cockpit.', s: { nose: { c: 'black' }, body: { c: 'khaki', p: 'bars', c2: 'white', c3: 'black', n: 7, at: .55, w: .3 }, tail: { c: 'black' }, badge: { k: 'pierced', c: 'red', c2: 'white' } } },
  ],
};
const own = (name, s) => ({ name, real: 0, s });
export const INVENTED = [
  own('The chequerboard', { nose: { c: 'red' }, body: { c: 'white', p: 'checks', c2: 'black', n: 13 }, tail: { c: 'red' }, wheels: { c: 'red' } }),
  own('Harlequin', { nose: { c: 'black' }, body: { c: 'yellow', p: 'diamonds', c2: 'black', n: 9 }, tail: { c: 'yellow' }, rudder: { c: 'black' }, wheels: { c: 'yellow' } }),
  own('Barber\'s pole', { nose: { c: 'white' }, body: { c: 'white', p: 'spiral', c2: 'red', n: 8 }, tail: { c: 'white' }, wheels: { c: 'red' } }),
  own('Sunrise', { nose: { c: 'yellow' }, body: { c: 'navy' }, tail: { c: 'yellow' }, rudder: { c: 'navy' }, top: { c: 'navy', p: 'rays', c2: 'yellow', n: 11 }, wheels: { c: 'yellow' }, badge: { k: 'moon', c: 'yellow', c2: 'navy' } }),
  own('Lucky devil', { nose: { c: 'green' }, body: { c: 'black' }, tail: { c: 'green' }, rudder: { c: 'black' }, wheels: { c: 'green' }, badge: { k: 'clover', c: 'green', c2: 'white' } }),
  own('Winter', { nose: { c: 'sky' }, body: { c: 'white', p: 'band', c2: 'sky', c3: 'navy', at: .35 }, tail: { c: 'white' }, rudder: { c: 'sky' }, top: { c: 'white', p: 'tips', c2: 'sky' }, wheels: { c: 'sky' }, badge: { k: 'edelweiss', c: 'white', c2: 'navy' } }),
];
export const startsFor = type => [...(SCHEMES[type] || []), ...INVENTED];
