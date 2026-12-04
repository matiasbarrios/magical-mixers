// Requirements
import { options as busOptions } from '../bus/options.js';


// Constants
const FX_COUNT = 8;

// Only FX 1 to 4 return into Effect buses, a left and a right half each. FX 5 to 8 can
// only be inserted.
const RETURNING_COUNT = 4;

const effectBusIds = busOptions.filter(o => o.type === 'effect').map(o => o.id);


// Exported
export const options = Array.from({ length: FX_COUNT }, (unused, i) => ({
    id: i,
    name: `FX ${i + 1}`,
    number: `${i + 1}`,
    busIds: i < RETURNING_COUNT ? effectBusIds.slice(i * 2, (i * 2) + 2) : [],
}));


export const fxGet = (fxId) => {
    if (!options[fxId]) throw new Error('Unknown fx');
    return options[fxId];
};


export const fxIsReturning = fxId => !!options[fxId] && fxId < RETURNING_COUNT;


export const fxOsc = fxId => `/fx/${fxGet(fxId).number}/`;
