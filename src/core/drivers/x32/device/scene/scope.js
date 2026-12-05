// Requirements
import { bitWrite } from '../bits.js';
import { sceneOsc } from './options.js';


// Constants
// The eight areas a scene can leave alone. The desk keeps them from bit 1 to bit 8 and
// leaves bit 0 clear, so a bit is not its id here.
const options = [
    { id: 0, bit: 1, category: 'talkback', subcategory: '' },
    { id: 1, bit: 2, category: 'fx', subcategory: '' },
    { id: 2, bit: 3, category: 'bus', subcategory: 'secondary' },
    { id: 3, bit: 4, category: 'bus', subcategory: 'processing' },
    { id: 4, bit: 5, category: 'configuration', subcategory: '' },
    { id: 5, bit: 6, category: 'input', subcategory: 'gain' },
    { id: 6, bit: 7, category: 'output', subcategory: 'patchbay' },
    { id: 7, bit: 8, category: 'patchbay', subcategory: '' },
];


// Internal
const osc = sceneId => `${sceneOsc(sceneId)}/safes`;


const bitGet = scopeId => options.find(o => o.id === Number(scopeId))?.bit;


// The desk stores what a scene must NOT touch; the app asks what it does. Reading one as
// the other is the same inversion the mute switch has, and the same place to get it wrong.
const inScope = scopeId => (value) => {
    const n = Number(value);
    const bit = bitGet(scopeId);
    if (!Number.isFinite(n) || bit === undefined) return undefined;
    return ((n >> bit) & 1) === 0;
};


// In scope means the safe is off
const safesWith = (scopeId, readCurrent) => value => bitWrite(bitGet(scopeId), readCurrent)(!value);


// Exported
export { options as scopeOptions };


export const scope = ({
    read, readFresh, get, set,
}) => ({
    has: (sceneId, c) => { c(sceneOsc(sceneId) !== null); },
    on: {
        has: (sceneId, scopeId, c) => {
            c(sceneOsc(sceneId) !== null && !!options.find(o => o.id === Number(scopeId)));
        },
        read: (sceneId, scopeId) => inScope(scopeId)(read(osc(sceneId))),
        get: (sceneId, scopeId, c) => get(osc(sceneId), v => c(inScope(scopeId)(v))),
        set: (sceneId, scopeId, v) => {
            const address = osc(sceneId);
            set(address, v, safesWith(scopeId, () => readFresh(address)));
        },
    },
    options: sceneId => (sceneOsc(sceneId) === null ? [] : options),
});
