// Requirements
import { options as mgOptions, mgExists } from '../mg/options.js';
import { bitRead, bitWrite } from '../bits.js';
import { busIsOfType, busOsc } from './options.js';


// Internal
const osc = busId => `${busOsc(busId)}/grp/mute`;


// The monitor is the solo path and has no map. Both mains do, and so do the Effect
// buses.
const mgHas = busId => !!busOsc(busId) && !busIsOfType(busId, 'monitor');


// Exported
export const mg = ({
    read, readFresh, get, set,
}) => ({
    has: (busId, c) => { c(mgHas(busId)); },
    on: {
        has: (busId, mgId, c) => { c(mgHas(busId) && mgExists(mgId)); },
        read: (busId, mgId) => bitRead(mgId, false)(read(osc(busId))),
        get: (busId, mgId, c) => get(osc(busId), v => c(bitRead(mgId, false)(v))),
        set: (busId, mgId, v) => set(osc(busId), v, bitWrite(mgId, () => readFresh(osc(busId)))),
    },
    options: _busId => mgOptions,
});
