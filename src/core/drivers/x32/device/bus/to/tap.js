// Requirements
import { route } from './options.js';


// Constants
// The desk's six taps, in its own order.
const tapOptions = [
    { id: 0, name: 'Input' },
    { id: 1, name: 'Pre equalizer' },
    { id: 2, name: 'Post equalizer' },
    { id: 3, name: 'Pre level' },
    { id: 4, name: 'Post level' },
    { id: 5, name: 'Same level' },
];

// A bus feeding a matrix cannot be taken at the source's own level: the last tap belongs
// to sends into a secondary bus, out of a channel, an aux input or an Effect bus.
const tapOptionsToMatrix = tapOptions.slice(0, 5);

const SAME_LEVEL_ID = 5;

const DEFAULT_ID = 3;


// Internal
const tapRoute = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r || r.kind !== 'numbered' || !r.pairHead) return null;
    return r;
};


const osc = (busIdFrom, busIdTo) => {
    const r = tapRoute(busIdFrom, busIdTo);
    return r && `${r.osc}/type`;
};


const optionsFor = (busIdFrom, busIdTo) => {
    const r = tapRoute(busIdFrom, busIdTo);
    if (!r) return [];
    return r.grouped ? tapOptions : tapOptionsToMatrix;
};


// Exported
export { tapOptions, tapOptionsToMatrix };


// Whether this send is taken at the source's own level rather than at a level of its own.
// The desk calls that tap GRP and says no more about it. Not confirmed on a desk.
export const tapIsSameLevel = (read, busIdFrom, busIdTo) => {
    const r = tapRoute(busIdFrom, busIdTo);
    if (!r || !r.grouped) return false;
    return read(osc(busIdFrom, busIdTo)) === SAME_LEVEL_ID;
};


export const tapGet = (get, busIdFrom, busIdTo, c) => get(osc(busIdFrom, busIdTo), c);


export const tap = ({ read, get, set }) => ({
    has: (busIdFrom, busIdTo, c) => { c(osc(busIdFrom, busIdTo) !== null); },
    read: (busIdFrom, busIdTo) => read(osc(busIdFrom, busIdTo)),
    get: (busIdFrom, busIdTo, c) => get(osc(busIdFrom, busIdTo), c),
    set: (busIdFrom, busIdTo, v) => set(osc(busIdFrom, busIdTo), v),
    options: optionsFor,
    defaultOption: (busIdFrom, busIdTo) => optionsFor(busIdFrom, busIdTo)
        .find(o => o.id === DEFAULT_ID),
});
