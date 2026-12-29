// Verdun in the terms country.js asks for. Loaded only when that front is flown. No sea and no ponds here
import { GROUND } from './ground.js';
import { unpack } from '../packed.js';
export { PLACES } from './places.js';
export { RIVERS, ROADS, RAILS } from './lines.js';
export * from './front.js';

export const PONDS = [];
export const SIZE = 60000,
  CELL = 125,
  ORIGIN = [49.19, 5.4]; // and the map is turned about this point: TURN in region.js
export const DRY = true, // nothing of the sea and the floods is worked out or drawn
  SLANT = true, // trenches are laid square to the line, which bends a good deal: see lean() in country.js
  CHALK = true; // the hills on both sides of the Meuse are pale limestone. In the Woëvre plain it is clay, which the game does not know
export const heights = () => unpack(GROUND, SIZE / CELL + 1);
export const shore = () => 1e9,
  flooding = () => [],
  depth = () => -1e9,
  dune = () => 0,
  SEA = 0,
  POLDER = 0;
