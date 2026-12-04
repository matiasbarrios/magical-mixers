// Requirements
import { binaryToBoolean } from '../../../../helpers/values.js';
import { sceneOsc } from './options.js';


// Internal
// A slot either holds a scene or is empty, and that is what this family means by active.
// It is not "the one the desk is on": nothing in the protocol says which that is, and the
// app tracks what it loaded itself.
const osc = sceneId => `${sceneOsc(sceneId)}/hasdata`;


// Exported
export const active = ({ read, get }) => ({
    has: (sceneId, c) => { c(sceneOsc(sceneId) !== null); },
    read: sceneId => binaryToBoolean(read(osc(sceneId))),
    get: (sceneId, c) => get(osc(sceneId), c, binaryToBoolean),
});
