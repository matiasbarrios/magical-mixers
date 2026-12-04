// Requirements
import { scaleLinear, scaleLog } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import {
    busIsOfType, busMeterGet, busOsc, sidechainSourceOptions, sidechainTypeOptions,
} from './options.js';


// Constants
const modeOptions = [
    { id: 0, name: 'Compressor' },
    { id: 1, name: 'Expander' },
];

const ratioOptions = [
    { id: 0, name: '1.1:1' },
    { id: 1, name: '1.3:1' },
    { id: 2, name: '1.5:1' },
    { id: 3, name: '2:1' },
    { id: 4, name: '2.5:1' },
    { id: 5, name: '3:1' },
    { id: 6, name: '4:1' },
    { id: 7, name: '5:1' },
    { id: 8, name: '7:1' },
    { id: 9, name: '10:1' },
    { id: 10, name: '20:1' },
    { id: 11, name: '100:1' },
];

const positionOptions = [
    { id: 0, name: 'Pre EQ' },
    { id: 1, name: 'Post EQ' },
];

const envelopeOptions = [
    { id: 0, name: 'Linear' },
    { id: 1, name: 'Logarithmic' },
];

const determinationOptions = [
    { id: 0, name: 'Peak' },
    { id: 1, name: 'RMS' },
];

const THRESHOLD_MINIMUM = -60;

const THRESHOLD_MAXIMUM = 0;

const KNEE_MINIMUM = 0;

const KNEE_MAXIMUM = 5;

const KNEE_STEP = 1;

const GAIN_MINIMUM = 0;

const GAIN_MAXIMUM = 24;

const MIX_MINIMUM = 0;

const MIX_MAXIMUM = 100;

const ATTACK_MINIMUM = 0;

const ATTACK_MAXIMUM = 120;

const HOLD_MINIMUM = 0.02;

const HOLD_MAXIMUM = 2000;

const RELEASE_MINIMUM = 5;

const RELEASE_MAXIMUM = 4000;

const FREQUENCY_MINIMUM = 20;

const FREQUENCY_MAXIMUM = 20000;


// Internal
const osc = busId => `${busOsc(busId)}/dyn/`;

const compressorHas = busId => busIsOfType(
    busId, 'channel', 'secondary', 'main', 'matrix'
);

const linear = (minimum, maximum) => scaleLinear().domain([minimum, maximum]).range([0, ONE]);

const logarithmic = (minimum, maximum) => scaleLog().domain([minimum, maximum]).range([0, ONE]);

const thresholdToDecimal = linear(THRESHOLD_MINIMUM, THRESHOLD_MAXIMUM);

const kneeToDecimal = linear(KNEE_MINIMUM, KNEE_MAXIMUM);

const gainToDecimal = linear(GAIN_MINIMUM, GAIN_MAXIMUM);

const mixToDecimal = linear(MIX_MINIMUM, MIX_MAXIMUM);

const attackToDecimal = linear(ATTACK_MINIMUM, ATTACK_MAXIMUM);

const holdToDecimal = logarithmic(HOLD_MINIMUM, HOLD_MAXIMUM);

const releaseToDecimal = logarithmic(RELEASE_MINIMUM, RELEASE_MAXIMUM);

const frequencyToDecimal = logarithmic(FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM);

const has = (busId, c) => { c(compressorHas(busId)); };

const parameter = (
    read, get, set, suffix, toDomain, toWire
) => ({
    has,
    read: busId => (toDomain
        ? read(`${osc(busId)}${suffix}`, toDomain)
        : read(`${osc(busId)}${suffix}`)),
    get: (busId, c) => get(`${osc(busId)}${suffix}`, c, toDomain),
    set: (busId, v) => set(`${osc(busId)}${suffix}`, v, toWire),
});

const ranged = (
    read, get, set, suffix, scale, minimum, maximum, extra
) => ({
    ...parameter(
        read, get, set, suffix, scale.invert, scale
    ),
    minimum,
    maximum,
    ...extra,
});

const chosen = (
    read, get, set, suffix, choices, defaultIndex
) => ({
    ...parameter(read, get, set, suffix),
    options: () => choices,
    defaultOption: () => choices[defaultIndex],
});


// Exported
export const compressor = ({
    read, get, set, subscribe,
}) => ({
    has,
    on: parameter(
        read, get, set, 'on', binaryToBoolean, booleanToBinary
    ),
    mode: chosen(
        read, get, set, 'mode', modeOptions, 0
    ),
    position: chosen(
        read, get, set, 'pos', positionOptions, 0
    ),
    ratio: chosen(
        read, get, set, 'ratio', ratioOptions, 3
    ),
    envelope: chosen(
        read, get, set, 'env', envelopeOptions, 0
    ),
    determination: chosen(
        read, get, set, 'det', determinationOptions, 0
    ),
    automatic: parameter(
        read, get, set, 'auto', binaryToBoolean, booleanToBinary
    ),
    threshold: ranged(
        read, get, set, 'thr', thresholdToDecimal, THRESHOLD_MINIMUM, THRESHOLD_MAXIMUM
    ),
    knee: ranged(
        read, get, set, 'knee', kneeToDecimal, KNEE_MINIMUM, KNEE_MAXIMUM, { step: KNEE_STEP }
    ),
    gain: ranged(
        read, get, set, 'mgain', gainToDecimal, GAIN_MINIMUM, GAIN_MAXIMUM
    ),
    mix: ranged(
        read, get, set, 'mix', mixToDecimal, MIX_MINIMUM, MIX_MAXIMUM
    ),
    attack: ranged(
        read, get, set, 'attack', attackToDecimal, ATTACK_MINIMUM, ATTACK_MAXIMUM
    ),
    hold: ranged(
        read, get, set, 'hold', holdToDecimal, HOLD_MINIMUM, HOLD_MAXIMUM
    ),
    release: ranged(
        read, get, set, 'release', releaseToDecimal, RELEASE_MINIMUM, RELEASE_MAXIMUM
    ),
    gainReduction: {
        has,
        get: (busId, c) => busMeterGet(subscribe, busId, m => m.compressor, c),
    },
    // No bank carries the level of the key signal
    key: {
        has: (busId, c) => { c(false); },
        get: () => () => {},
    },
    sidechain: {
        has,
        on: parameter(
            read, get, set, 'filter/on', binaryToBoolean, booleanToBinary
        ),
        source: chosen(
            read, get, set, 'keysrc', sidechainSourceOptions, 0
        ),
        type: chosen(
            read, get, set, 'filter/type', sidechainTypeOptions, 4
        ),
        frequency: ranged(
            read, get, set, 'filter/f', frequencyToDecimal, FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM
        ),
    },
});
