// Requirements
import { scaleLinear } from '../../../../helpers/scale.js';
import { ONE } from '../shared.js';
import { noneOption, options } from '../automix/options.js';
import { BANK_16_GAINS, gainsRead, meterGet } from '../meters.js';
import { busIsOfType, busOsc } from './options.js';


// Constants
const WEIGHT_MINIMUM = -12;

const WEIGHT_MAXIMUM = 12;

// Every channel has the address, but the desk only acts on it in the first eight: the
// protocol reference says so for both group and weight. Channel ids start at 0.
const CHANNELS_WITH_AUTOMIX = 8;

const GAINS_BANK = 16;


// Internal
const osc = busId => `${busOsc(busId)}/automix/`;

const weightToDecimal = scaleLinear().domain([WEIGHT_MINIMUM, WEIGHT_MAXIMUM]).range([0, ONE]);

const decimalToWeight = weightToDecimal.invert;

const automixHas = busId => busIsOfType(busId, 'channel') && Number(busId) < CHANNELS_WITH_AUTOMIX;


// Exported
export const automix = ({
    read, get, set, subscribe,
}) => ({
    has: (busId, c) => { c(automixHas(busId)); },
    id: {
        has: (busId, c) => { c(automixHas(busId)); },
        read: busId => read(`${osc(busId)}group`),
        get: (busId, c) => get(`${osc(busId)}group`, c),
        set: (busId, v) => set(`${osc(busId)}group`, v),
        options: _busId => options,
        defaultOption: _busId => noneOption,
    },
    weight: {
        has: (busId, c) => { c(automixHas(busId)); },
        read: busId => read(`${osc(busId)}weight`, decimalToWeight),
        get: (busId, c) => get(`${osc(busId)}weight`, c, decimalToWeight),
        set: (busId, v) => set(`${osc(busId)}weight`, v, weightToDecimal),
        minimum: WEIGHT_MINIMUM,
        maximum: WEIGHT_MAXIMUM,
        defaultValue: 0,
    },
    // The last eight values of bank 16, one per channel that automix reaches
    gainReduction: {
        has: (busId, c) => { c(automixHas(busId)); },
        get: (busId, c) => {
            const pick = v => v[BANK_16_GAINS + Number(busId)];
            return meterGet(subscribe, GAINS_BANK, pick, { onResponse: gainsRead })(c);
        },
    },
});
