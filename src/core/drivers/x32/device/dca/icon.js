// Requirements
import { iconOptions, iconToDomain, iconToWire } from '../bus/icon.js';
import { dcaExists, dcaOsc } from './options.js';


// Internal
const osc = dcaId => `${dcaOsc(dcaId)}/config/icon`;


// Exported
// The same seventy-four pictures a bus uses. 0 and 1 on the wire are both the
// empty picture.
export const icon = ({ read, get, set }) => ({
    has: (dcaId, c) => { c(dcaExists(dcaId)); },
    read: dcaId => read(osc(dcaId), iconToDomain),
    get: (dcaId, c) => get(osc(dcaId), c, iconToDomain),
    set: (dcaId, v) => set(osc(dcaId), v, iconToWire),
    options: _dcaId => iconOptions,
    defaultOption: _dcaId => iconOptions[0],
});
