// Requirements
import { dcaExists, options as dcaOptions } from '../dca/options.js';
import { bitRead, bitWrite } from '../bits.js';
import { busIsOfType, busOsc } from './options.js';


// Internal
const osc = busId => `${busOsc(busId)}/grp/dca`;


// The monitor is the solo path and has no map. Both mains do, and so do the Effect
// buses.
const dcaHas = busId => !!busOsc(busId) && !busIsOfType(busId, 'monitor');


// Exported
export const dca = ({
    read, readFresh, get, set,
}) => ({
    has: (busId, c) => { c(dcaHas(busId)); },
    on: {
        has: (busId, dcaId, c) => { c(dcaHas(busId) && dcaExists(dcaId)); },
        read: (busId, dcaId) => bitRead(dcaId, false)(read(osc(busId))),
        get: (busId, dcaId, c) => get(osc(busId), v => c(bitRead(dcaId, false)(v))),
        set: (busId, dcaId, v) => set(osc(busId), v, bitWrite(dcaId, () => readFresh(osc(busId)))),
    },
    options: _busId => dcaOptions,
});
