// Requirements
import { scaleLog } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { busOsc, busIsOfType } from './options.js';


// Constants
const FREQUENCY_MINIMUM = 20;

const FREQUENCY_MAXIMUM = 400;


// Internal
const frequencyToDecimal = scaleLog()
    .domain([FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM])
    .range([0, ONE]);

const decimalToFrequency = frequencyToDecimal.invert;

const osc = busId => `${busOsc(busId)}/preamp/`;

// A low cut ahead of the equalizer, on the channel only. The aux input's preamp carries a
// trim and an invert and nothing else.
//
// The screens reach it as the first band of the channel's equalizer, where its type is the
// slope. See equalizer.js.
const lowCutHas = busId => busIsOfType(busId, 'channel');

const has = (busId, c) => { c(lowCutHas(busId)); };


// Exported
export {
    lowCutHas,
    FREQUENCY_MINIMUM as lowCutFrequencyMinimum,
    FREQUENCY_MAXIMUM as lowCutFrequencyMaximum,
    frequencyToDecimal as lowCutFrequencyToDecimal,
};


export const lowCut = ({ read, get, set }) => ({
    has,
    on: {
        has,
        read: busId => read(`${osc(busId)}hpon`, binaryToBoolean),
        get: (busId, c) => get(`${osc(busId)}hpon`, c, binaryToBoolean),
        set: (busId, v) => set(`${osc(busId)}hpon`, v, booleanToBinary),
    },
    frequency: {
        has,
        read: busId => read(`${osc(busId)}hpf`, decimalToFrequency),
        get: (busId, c) => get(`${osc(busId)}hpf`, c, decimalToFrequency),
        set: (busId, v) => set(`${osc(busId)}hpf`, v, frequencyToDecimal),
        minimum: FREQUENCY_MINIMUM,
        maximum: FREQUENCY_MAXIMUM,
    },
});
