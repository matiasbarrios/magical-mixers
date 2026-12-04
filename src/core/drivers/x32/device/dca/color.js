// Requirements
import { colorOptions } from '../bus/color.js';
import { dcaExists, dcaOsc } from './options.js';


// Internal
const osc = dcaId => `${dcaOsc(dcaId)}/config/color`;


// Exported
// The same sixteen colors a bus uses. `none` is what lets the screen keep a local
// color while the desk is on off.
export const color = ({ read, get, set }) => ({
    has: (dcaId, c) => { c(dcaExists(dcaId)); },
    read: dcaId => read(osc(dcaId)),
    get: (dcaId, c) => get(osc(dcaId), c),
    set: (dcaId, v) => set(osc(dcaId), v),
    options: _dcaId => colorOptions,
    defaultOption: _dcaId => colorOptions[0],
});
