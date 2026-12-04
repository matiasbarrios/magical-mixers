// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';


// Constants
const ADDRESS = '/config/talk/enable';


// Exported
export const enabled = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    read: () => read(ADDRESS, binaryToBoolean),
    get: c => get(ADDRESS, c, binaryToBoolean),
    set: v => set(ADDRESS, v, booleanToBinary),
});
