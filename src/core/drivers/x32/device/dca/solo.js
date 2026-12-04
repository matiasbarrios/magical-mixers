// Requirements
import { binaryToBoolean, booleanToBinary, pad } from '../../../../helpers/values.js';
import { dcaSoloNumber } from '../bus/options.js';
import { dcaExists, dcaGet } from './options.js';


// Internal
const osc = (dcaId) => {
    const number = dcaSoloNumber(dcaGet(dcaId).number);
    if (number === null) return null;
    return `/-stat/solosw/${pad(number)}`;
};


// Exported
// DCAs sit at the end of the desk's flat solo list, 73 to 80. That count was fixed
// when the buses got their solo, so this only points at the switches.
export const solo = ({ read, get, set }) => ({
    has: (dcaId, c) => { c(dcaExists(dcaId) && osc(dcaId) !== null); },
    read: dcaId => read(osc(dcaId), binaryToBoolean),
    get: (dcaId, c) => get(osc(dcaId), c, binaryToBoolean),
    set: (dcaId, v) => set(osc(dcaId), v, booleanToBinary),
});
