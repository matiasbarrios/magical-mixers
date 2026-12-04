// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { busOsc, busIsOfType } from './options.js';


// Constants
const unassignedOption = { id: 0, name: 'Off', fxId: null };

// The eight effect slots, left and right, then the six aux sends. The aux sends are not
// an FX, so they carry no fxId.
const selectionOptions = [
    unassignedOption,
    ...Array.from({ length: 8 }, (unused, i) => [
        { id: 1 + (i * 2), name: `FX ${i + 1} L`, fxId: i },
        { id: 2 + (i * 2), name: `FX ${i + 1} R`, fxId: i },
    ]).flat(),
    ...Array.from({ length: 6 }, (unused, i) => ({ id: 17 + i, name: `Aux ${i + 1}` })),
];


// Where the insert sits relative to the equalizer. The OSC sheet only prints PRE and
// POST; the user manual says that swap is pre-EQ or post-EQ. 0 is PRE.
const positionOptions = [
    { id: 0, name: 'Pre EQ' },
    { id: 1, name: 'Post EQ' },
];


// Internal
const osc = busId => `${busOsc(busId)}/insert/`;

const insertReach = ['channel', 'secondary', 'main', 'matrix'];

const insertHas = busId => busIsOfType(busId, ...insertReach);

const has = (busId, c) => { c(insertHas(busId)); };


// Exported
export { insertReach, selectionOptions, unassignedOption };


export const insert = ({ read, get, set }) => ({
    has,
    on: {
        has,
        read: busId => read(`${osc(busId)}on`, binaryToBoolean),
        get: (busId, c) => get(`${osc(busId)}on`, c, binaryToBoolean),
        set: (busId, v) => set(`${osc(busId)}on`, v, booleanToBinary),
    },
    position: {
        has,
        read: busId => read(`${osc(busId)}pos`),
        get: (busId, c) => get(`${osc(busId)}pos`, c),
        set: (busId, v) => set(`${osc(busId)}pos`, v),
        options: () => positionOptions,
        defaultOption: () => positionOptions[0],
    },
    fx: {
        has,
        read: busId => read(`${osc(busId)}sel`),
        get: (busId, c) => get(`${osc(busId)}sel`, c),
        set: (busId, v) => set(`${osc(busId)}sel`, v),
        options: () => selectionOptions,
        unassignedOption,
    },
});
