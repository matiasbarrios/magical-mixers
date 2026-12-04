// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../../helpers/values.js';
import { route } from './options.js';


// Internal
// Every send on this family carries a switch of its own, so nothing here has to infer
// whether a send is in the mix from its level.
const osc = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return null;
    if (r.kind === 'monitor') return r.osc;
    if (r.kind === 'main') return `${r.osc}/st`;
    if (r.kind === 'mono') return `${r.osc}/mono`;
    return `${r.osc}/on`;
};


// Exported
export const on = ({ read, get, set }) => ({
    has: (busIdFrom, busIdTo, c) => { c(osc(busIdFrom, busIdTo) !== null); },
    read: (busIdFrom, busIdTo) => read(osc(busIdFrom, busIdTo), binaryToBoolean),
    get: (busIdFrom, busIdTo, c) => get(osc(busIdFrom, busIdTo), c, binaryToBoolean),
    set: (busIdFrom, busIdTo, v) => set(osc(busIdFrom, busIdTo), v, booleanToBinary),
});
