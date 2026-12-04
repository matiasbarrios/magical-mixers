// Requirements
import { scaleLinear, scaleLog } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import {
    busIsOfType, busMeterGet, busOsc, sidechainSourceOptions, sidechainTypeOptions,
} from './options.js';


// Constants
const modeOptions = [
    { id: 0, name: 'Exp 2:1' },
    { id: 1, name: 'Exp 3:1' },
    { id: 2, name: 'Exp 4:1' },
    { id: 3, name: 'Gate' },
    { id: 4, name: 'Ducker' },
];

const THRESHOLD_MINIMUM = -80;

const THRESHOLD_MAXIMUM = 0;

const RANGE_MINIMUM = 3;

const RANGE_MAXIMUM = 60;

const ATTACK_MINIMUM = 0;

const ATTACK_MAXIMUM = 120;

const HOLD_MINIMUM = 0.02;

const HOLD_MAXIMUM = 2000;

const RELEASE_MINIMUM = 5;

const RELEASE_MAXIMUM = 4000;

const FREQUENCY_MINIMUM = 20;

const FREQUENCY_MAXIMUM = 20000;

// Internal
const osc = busId => `${busOsc(busId)}/gate/`;

const gateHas = busId => busIsOfType(busId, 'channel');

const thresholdToDecimal = scaleLinear()
    .domain([THRESHOLD_MINIMUM, THRESHOLD_MAXIMUM]).range([0, ONE]);

const decimalToThreshold = thresholdToDecimal.invert;

const rangeToDecimal = scaleLinear()
    .domain([RANGE_MINIMUM, RANGE_MAXIMUM]).range([0, ONE]);

const decimalToRange = rangeToDecimal.invert;

const attackToDecimal = scaleLinear()
    .domain([ATTACK_MINIMUM, ATTACK_MAXIMUM]).range([0, ONE]);

const decimalToAttack = attackToDecimal.invert;

const holdToDecimal = scaleLog()
    .domain([HOLD_MINIMUM, HOLD_MAXIMUM]).range([0, ONE]);

const decimalToHold = holdToDecimal.invert;

const releaseToDecimal = scaleLog()
    .domain([RELEASE_MINIMUM, RELEASE_MAXIMUM]).range([0, ONE]);

const decimalToRelease = releaseToDecimal.invert;

const frequencyToDecimal = scaleLog()
    .domain([FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM]).range([0, ONE]);

const decimalToFrequency = frequencyToDecimal.invert;

const has = (busId, c) => { c(gateHas(busId)); };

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


// Exported
export const gate = ({
    read, get, set, subscribe,
}) => ({
    has,
    on: parameter(
        read, get, set, 'on', binaryToBoolean, booleanToBinary
    ),
    mode: {
        ...parameter(read, get, set, 'mode'),
        options: () => modeOptions,
        defaultOption: () => modeOptions[3],
    },
    threshold: {
        ...parameter(
            read, get, set, 'thr', decimalToThreshold, thresholdToDecimal
        ),
        minimum: THRESHOLD_MINIMUM,
        maximum: THRESHOLD_MAXIMUM,
    },
    range: {
        ...parameter(
            read, get, set, 'range', decimalToRange, rangeToDecimal
        ),
        minimum: RANGE_MINIMUM,
        maximum: RANGE_MAXIMUM,
    },
    attack: {
        ...parameter(
            read, get, set, 'attack', decimalToAttack, attackToDecimal
        ),
        minimum: ATTACK_MINIMUM,
        maximum: ATTACK_MAXIMUM,
    },
    hold: {
        ...parameter(
            read, get, set, 'hold', decimalToHold, holdToDecimal
        ),
        minimum: HOLD_MINIMUM,
        maximum: HOLD_MAXIMUM,
    },
    release: {
        ...parameter(
            read, get, set, 'release', decimalToRelease, releaseToDecimal
        ),
        minimum: RELEASE_MINIMUM,
        maximum: RELEASE_MAXIMUM,
    },
    gainReduction: {
        has,
        get: (busId, c) => busMeterGet(subscribe, busId, m => m.gate, c),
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
        source: {
            ...parameter(read, get, set, 'keysrc'),
            options: () => sidechainSourceOptions,
            defaultOption: () => sidechainSourceOptions[0],
        },
        type: {
            ...parameter(read, get, set, 'filter/type'),
            options: () => sidechainTypeOptions,
            defaultOption: () => sidechainTypeOptions[4],
        },
        frequency: {
            ...parameter(
                read, get, set, 'filter/f', decimalToFrequency, frequencyToDecimal
            ),
            minimum: FREQUENCY_MINIMUM,
            maximum: FREQUENCY_MAXIMUM,
        },
    },
});
