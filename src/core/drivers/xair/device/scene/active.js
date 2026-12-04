// Requirements
import { sceneOsc } from './options.js';


// Internal
const osc = sceneId => `${sceneOsc(sceneId)}/name`;

const translate = v => typeof v === 'string' && v.trim() !== '';


// Exported
export const active = ({ read, get }) => ({
    has: (sceneId, c) => { c(true); },
    read: sceneId => read(osc(sceneId), translate),
    get: (sceneId, c) => get(osc(sceneId), v => c(translate(v))),
});
