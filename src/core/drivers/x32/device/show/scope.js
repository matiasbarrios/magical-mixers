// Requirements
import { bitWrite } from '../bits.js';
import { scopeGet, scopeOptions } from './options.js';


// Constants
// The show holds one set of these, not one per scene: they are the showfile's answer to
// what a scene recall is allowed to change, and the desk applies them to every recall.
const SHOW_ADDRESS = '/-show/showfile/show';


// Internal
const osc = field => `${SHOW_ADDRESS}/${field}`;


// The desk stores what a recall must NOT touch; the app asks what it does. The same
// inversion as a scene's safes, so the tests read it both ways.
const inScope = bit => (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return undefined;
    return ((n >> bit) & 1) === 0;
};


// In scope means the safe is off
const safesWith = (bit, readCurrent) => value => bitWrite(bit, readCurrent)(!value);


// Exported
export const scope = ({
    read, readFresh, get, set,
}) => ({
    has: (c) => { c(true); },
    on: {
        has: (scopeId, c) => { c(!!scopeGet(scopeId)); },
        read: (scopeId) => {
            const entry = scopeGet(scopeId);
            if (!entry) return undefined;
            return inScope(entry.bit)(read(osc(entry.field)));
        },
        get: (scopeId, c) => {
            const entry = scopeGet(scopeId);
            if (!entry) return undefined;
            return get(osc(entry.field), v => c(inScope(entry.bit)(v)));
        },
        set: (scopeId, v) => {
            const entry = scopeGet(scopeId);
            if (!entry) return;
            const address = osc(entry.field);
            set(address, v, safesWith(entry.bit, () => readFresh(address)));
        },
    },
    options: scopeOptions,
});
