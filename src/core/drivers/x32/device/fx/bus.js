// Requirements
import { options as busOptions } from '../bus/options.js';
import { fxGet, fxIsReturning } from './options.js';


// Internal
const busesOf = fxId => fxGet(fxId).busIds.map(busId => busOptions.find(o => o.id === busId));

const has = (fxId, c) => { c(fxIsReturning(fxId)); };


// Exported
// Which Effect buses an FX returns into is fixed by the desk, so there is nothing to set
export const bus = {
    has,
    read: fxId => (fxIsReturning(fxId) ? fxGet(fxId).busIds : undefined),
    get: (fxId, c) => {
        if (fxIsReturning(fxId)) c(fxGet(fxId).busIds);
        return () => {};
    },
    set: () => {},
    options: fxId => (fxIsReturning(fxId) ? busesOf(fxId) : []),
};
