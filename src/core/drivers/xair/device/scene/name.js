// Requirements
import { sceneOsc } from './options.js';


// Internal
const osc = sceneId => `${sceneOsc(sceneId)}/name`;


// Exported
export const name = ({ read, get, set }) => ({
    has: (sceneId, c) => { c(true); },
    read: sceneId => read(osc(sceneId)),
    get: (sceneId, c) => get(osc(sceneId), c),
    // The address takes a write: `save` has always used it to name the scene it stores.
    set: (sceneId, v) => set(osc(sceneId), v),
});
