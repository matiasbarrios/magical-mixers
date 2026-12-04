// Requirements
import { scaleLinear } from '../../../../../helpers/scale.js';
import { ONE } from '../../shared.js';
import { headampHas, inputHeadampOsc } from '../options.js';
import { post } from './post.js';


// Constants
// Assumed from the X Air preamps, not confirmed for this family.
const GAIN_MINIMUM = -12;

const GAIN_MAXIMUM = 60;


// Internal
const gainToDecimal = scaleLinear().domain([GAIN_MINIMUM, GAIN_MAXIMUM]).range([0, ONE]);

const decimalToGain = gainToDecimal.invert;

const osc = inputId => `${inputHeadampOsc(inputId)}/gain`;


// Exported
export { GAIN_MINIMUM, GAIN_MAXIMUM, gainToDecimal, decimalToGain };


export const gain = ({
    read, get, set, subscribe,
}) => ({
    has: headampHas(read, get),
    read: inputId => read(osc(inputId), decimalToGain),
    get: (inputId, c) => get(osc(inputId), c, decimalToGain),
    set: (inputId, v) => set(osc(inputId), v, gainToDecimal),
    // The schema declares these per input, since a desk can hold different ranges
    minimum: () => GAIN_MINIMUM,
    maximum: () => GAIN_MAXIMUM,
    defaultValue: 0,
    post: post({ read, get, subscribe }),
});
