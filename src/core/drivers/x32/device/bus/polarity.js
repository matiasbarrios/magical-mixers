// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { busOsc, busIsOfType } from './options.js';


// Internal
// The desk inverts at the head of the channel, the aux input and the matrix. A matrix has it
// so a crossover can turn the woofer side around; the mix buses and the mains have none.
//
// The protocol sheet prints the matrix one as config/preamp/invert. The node list and the
// emulator put preamp beside config, as on every other bus, so this follows them.
const polarityHas = busId => busIsOfType(busId, 'channel', 'auxin', 'matrix');

const osc = busId => `${busOsc(busId)}/preamp/invert`;


// Exported
export const polarity = ({ read, get, set }) => ({
    has: (busId, c) => { c(polarityHas(busId)); },
    read: busId => read(osc(busId), binaryToBoolean),
    get: (busId, c) => get(osc(busId), c, binaryToBoolean),
    set: (busId, v) => set(osc(busId), v, booleanToBinary),
});
