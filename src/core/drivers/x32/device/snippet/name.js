// Requirements
import { DATASET, snippetOsc } from './options.js';


// Internal
const osc = snippetId => `${snippetOsc(snippetId)}/name`;


// Exported
export const name = ({ read, get, send }) => ({
    has: (snippetId, c) => { c(snippetOsc(snippetId) !== null); },
    read: snippetId => read(osc(snippetId)),
    get: (snippetId, c) => get(osc(snippetId), c),
    set: (snippetId, v) => send('/rename', DATASET, Number(snippetId), v ?? ''),
});
