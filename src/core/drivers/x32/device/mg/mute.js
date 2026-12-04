// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { mgExists, mgGet } from './options.js';


// Internal
const osc = mgId => `/config/mute/${mgGet(mgId).number}`;


// Exported
// The group button. Turning it on mutes every bus assigned to the group; the desk does
// that itself, so this only writes the button.
export const mute = ({ read, get, set }) => ({
    has: (mgId, c) => { c(mgExists(mgId)); },
    read: mgId => read(osc(mgId), binaryToBoolean),
    get: (mgId, c) => get(osc(mgId), c, binaryToBoolean),
    set: (mgId, v) => set(osc(mgId), v, booleanToBinary),
});
