// Requirements
import {
    auxinAndEffectBuses, channels, consoleAreas, effects, mapOnto,
    matricesMainsAndGroups, parameterAreas, secondaryBuses,
} from '../bitmapLayout.js';


// Constants
const SNIPPET_COUNT = 100;


// Internal
// Bit for bit, in the desk's order. `field` says which of the four maps holds it. The
// runs themselves are shared with the show's safes, which cover the same ground.
const entries = [
    ...mapOnto('eventtyp', 0, parameterAreas),
    ...mapOnto('eventtyp', 13, effects),
    ...mapOnto('eventtyp', 21, consoleAreas),
    ...mapOnto('channels', 0, channels()),
    ...mapOnto('auxbuses', 0, auxinAndEffectBuses),
    ...mapOnto('auxbuses', 16, secondaryBuses),
    ...mapOnto('maingrps', 0, matricesMainsAndGroups),
];


// Exported
export const options = Array.from({ length: SNIPPET_COUNT }, (unused, i) => ({
    id: i,
    number: `${i}`,
}));


export const snippetGet = snippetId => options.find(o => o.id === Number(snippetId));


export const snippetOsc = (snippetId) => {
    const snippet = snippetGet(snippetId);
    if (!snippet) return null;
    return `/-show/showfile/snippet/${snippet.number.padStart(3, '0')}`;
};


export const scopeOptions = entries.map((e, i) => ({ id: i, ...e }));


export const scopeGet = scopeId => scopeOptions.find(o => o.id === Number(scopeId));


// The type every dataset command takes first
export const DATASET = 'snippet';
