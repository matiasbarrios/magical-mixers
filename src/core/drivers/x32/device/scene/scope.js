// Requirements
import { sceneOsc } from './options.js';


// Constants
// The eight areas a scene can leave alone, in the desk's bit order. The desk calls them
// safes and counts its bits from one, so the first is bit zero here. The categories use
// this project's names.
const options = [
    { id: 0, category: 'talkback', subcategory: '' },
    { id: 1, category: 'fx', subcategory: '' },
    { id: 2, category: 'bus', subcategory: 'secondary' },
    { id: 3, category: 'bus', subcategory: 'processing' },
    { id: 4, category: 'configuration', subcategory: '' },
    { id: 5, category: 'input', subcategory: 'gain' },
    { id: 6, category: 'output', subcategory: 'patchbay' },
    { id: 7, category: 'patchbay', subcategory: '' },
];


// Internal
const osc = sceneId => `${sceneOsc(sceneId)}/safes`;


// The desk stores what a scene must NOT touch; the app asks what it does. Reading one as
// the other is the same inversion the mute switch has, and the same place to get it wrong.
const inScope = scopeId => (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return undefined;
    return ((n >> Number(scopeId)) & 1) === 0;
};


const safesWith = (scopeId, readCurrent) => (value) => {
    const current = Number(readCurrent());
    const n = Number.isFinite(current) ? current : 0;
    const bit = 1 << Number(scopeId);
    // In scope means the safe is off
    return value ? n & ~bit : n | bit;
};


// Exported
export { options as scopeOptions };


export const scope = ({ read, get, set }) => ({
    has: (sceneId, c) => { c(sceneOsc(sceneId) !== null); },
    on: {
        has: (sceneId, scopeId, c) => {
            c(sceneOsc(sceneId) !== null && !!options.find(o => o.id === Number(scopeId)));
        },
        read: (sceneId, scopeId) => inScope(scopeId)(read(osc(sceneId))),
        get: (sceneId, scopeId, c) => get(osc(sceneId), v => c(inScope(scopeId)(v))),
        set: (sceneId, scopeId, v) => {
            const address = osc(sceneId);
            set(address, v, safesWith(scopeId, () => read(address)));
        },
    },
    options: sceneId => (sceneOsc(sceneId) === null ? [] : options),
});
