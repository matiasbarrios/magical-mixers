// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { headampHas, inputHeadampOsc } from './options.js';


// Internal
const osc = inputId => `${inputHeadampOsc(inputId)}/phantom`;


// Exported
export const phantom = ({ read, get, set }) => ({
    has: headampHas(read, get),
    read: inputId => read(osc(inputId), binaryToBoolean),
    get: (inputId, c) => get(osc(inputId), c, binaryToBoolean),
    set: (inputId, v) => set(osc(inputId), v, booleanToBinary),
});
