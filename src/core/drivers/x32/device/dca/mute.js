// Requirements
import { notBinaryToBoolean, notBooleanToBinary } from '../../../../helpers/values.js';
import { dcaExists, dcaOsc } from './options.js';


// Internal
// The desk stores "on". An unmuted DCA reads 1, so the mute the app asks for inverts it,
// the same way a channel's mute inverts mix/on.
const osc = dcaId => `${dcaOsc(dcaId)}/on`;


// Exported
export const mute = ({ read, get, set }) => ({
    has: (dcaId, c) => { c(dcaExists(dcaId)); },
    read: dcaId => read(osc(dcaId), notBinaryToBoolean),
    get: (dcaId, c) => get(osc(dcaId), c, notBinaryToBoolean),
    set: (dcaId, v) => set(osc(dcaId), v, notBooleanToBinary),
});
