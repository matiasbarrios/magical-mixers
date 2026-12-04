// Requirements
import { busOsc, busIsOfType } from './options.js';


// Constants
const MAX_LENGTH = 12;


// Internal
const osc = busId => `${busOsc(busId)}/config/name`;


// Exported
export const name = ({ read, get, set }) => ({
    has: (busId, c) => { c(!!busOsc(busId) && !busIsOfType(busId, 'monitor')); },
    read: busId => read(osc(busId)),
    get: (busId, c) => get(osc(busId), c),
    set: (busId, v) => set(osc(busId), String(v ?? '').slice(0, MAX_LENGTH)),
    maxLength: MAX_LENGTH,
});
