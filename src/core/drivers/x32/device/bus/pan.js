// Requirements
import {
    decimalToHundredRange, hundredRangeToDecimal,
} from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { busGet, busOsc } from './options.js';


// Constants
const PAN_MINIMUM = -100;

const PAN_MAXIMUM = 100;

const PAN_DEFAULT = 0;


// Internal
// A bus's own pan is where its two halves sit, so only the stereo main has one. What a
// channel calls its pan is where it lands in a destination, and that is a send.
const panHas = (busId) => {
    const bus = busGet(busId);
    return !!bus && bus.type === 'main' && bus.stereo === true;
};


const osc = busId => (panHas(busId) ? `${busOsc(busId)}/mix/pan` : null);


const toDecimal = v => hundredRangeToDecimal(v) * ONE;


// Exported
export const pan = ({ read, get, set }) => ({
    has: (busId, c) => { c(panHas(busId)); },
    read: busId => read(osc(busId), decimalToHundredRange),
    get: (busId, c) => get(osc(busId), c, decimalToHundredRange),
    set: (busId, v) => set(osc(busId), v, toDecimal),
    minimum: PAN_MINIMUM,
    maximum: PAN_MAXIMUM,
    defaultValue: PAN_DEFAULT,
});
