// The Somme in the terms country.js asks for. Loaded only when that front is flown. There is no sea here, so what Flanders needs for one says "far away"
import { GROUND } from './ground.js';
import { PLACES } from './places.js';
import { razed } from './front.js';
import { unpack } from '../packed.js';
export { PLACES } from './places.js';
export { RIVERS, ROADS, RAILS } from './lines.js';
export * from './front.js';
razed(PLACES);

export const SIZE = 60000,
  CELL = 125,
  ORIGIN = [50, 2.66];
export const DRY = true, // nothing of the sea and the floods is worked out or drawn
  SLANT = true, // the line runs east as much as north: see lean() in country.js
  CHALK = true; // white earth where it is dug, as round Arras
export const heights = () => unpack(GROUND, SIZE / CELL + 1);
export const shore = () => 1e9,
  flooding = () => [],
  depth = () => -1e9,
  dune = () => 0,
  SEA = 0,
  POLDER = 0;
