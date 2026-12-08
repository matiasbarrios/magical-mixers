// Requirements
import { DATASET, sceneOsc } from './options.js';


// Internal
const osc = sceneId => `${sceneOsc(sceneId)}/name`;


// Exported
export const name = ({
    read, setLocal, get, send,
}) => ({
    has: (sceneId, c) => { c(sceneOsc(sceneId) !== null); },
    read: sceneId => read(osc(sceneId)),
    get: (sceneId, c) => get(osc(sceneId), c),
    // Renaming is a dataset command, not a write to the name: the desk keeps the name
    // inside the stored scene, so an empty slot has none to change.
    set: (sceneId, v) => {
        send('/rename', DATASET, Number(sceneId), v ?? '');
        if (read(`${sceneOsc(sceneId)}/hasdata`)) setLocal(osc(sceneId), v ?? '');
    },
});
