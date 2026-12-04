// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { automixExists, automixGet } from './options.js';


// Internal
const osc = automixId => `/config/amixenable/${automixGet(automixId).name}`;


// Exported
export const on = ({ read, get, set }) => ({
    has: (automixId, c) => { c(automixExists(automixId)); },
    read: automixId => read(osc(automixId), binaryToBoolean),
    get: (automixId, c) => get(osc(automixId), c, binaryToBoolean),
    set: (automixId, v) => set(osc(automixId), v, booleanToBinary),
});
