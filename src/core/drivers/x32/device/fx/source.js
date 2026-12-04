// Requirements
import { options as busOptions } from '../bus/options.js';
import { fxIsReturning, fxOsc } from './options.js';


// Constants
const INSERT_SOURCE = 0;

const secondaryBuses = busOptions.filter(o => o.type === 'secondary');

const monoMain = busOptions.find(o => o.type === 'main' && !o.stereo);

// In the desk's own order: INS, MIX 1 to 16, then M/C. INS feeds the FX from the bus it
// is inserted on, which is how this desk puts an FX in insert mode.
const options = [
    { id: INSERT_SOURCE, type: 'insert', number: '' },
    ...secondaryBuses.map((bus, i) => ({
        id: 1 + i, type: 'bus', number: bus.number, busId: bus.id,
    })),
    {
        id: 1 + secondaryBuses.length, type: 'bus', number: monoMain.number, busId: monoMain.id,
    },
];


// Internal
const has = (fxId, c) => { c(fxIsReturning(fxId)); };


const side = ({ read, get, set }, letter) => {
    const osc = fxId => `${fxOsc(fxId)}source/${letter}`;
    return {
        has,
        read: fxId => (fxIsReturning(fxId) ? read(osc(fxId)) : undefined),
        get: (fxId, c) => {
            if (!fxIsReturning(fxId)) return () => {};
            return get(osc(fxId), c);
        },
        set: (fxId, v) => {
            if (fxIsReturning(fxId)) set(osc(fxId), v);
        },
        options: fxId => (fxIsReturning(fxId) ? options : []),
    };
};


export const source = ({ read, get, set }) => ({
    has,
    left: side({ read, get, set }, 'l'),
    right: side({ read, get, set }, 'r'),
});
