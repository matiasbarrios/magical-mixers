// Requirements
import { binaryToBoolean } from '../../../../helpers/values.js';
import { snippetOsc } from './options.js';


// Internal
const osc = snippetId => `${snippetOsc(snippetId)}/hasdata`;


// Exported
export const active = ({ read, get }) => ({
    has: (snippetId, c) => { c(snippetOsc(snippetId) !== null); },
    read: snippetId => binaryToBoolean(read(osc(snippetId))),
    get: (snippetId, c) => get(osc(snippetId), c, binaryToBoolean),
});
