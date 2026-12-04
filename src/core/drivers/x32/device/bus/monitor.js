// Requirements
import { scaleLinear } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import {
    busGet, busIsOfType, busOsc, options,
} from './options.js';


// Constants
// The desk stores the three taps as PFL or AFL.
const tapOptions = [
    { id: 0, name: 'Pre level' },
    { id: 1, name: 'Post level' },
];

const TAP_POST_LEVEL_ID = 1;

// What the monitor plays while nothing is soloed. The first is silence, and the last two
// are aux in pairs.
const sourceIdOptions = [
    { id: 0, name: 'Bus reception only' },
    { id: 1, name: 'Bus reception + main' },
    { id: 2, name: 'Bus reception + main + mono' },
    { id: 3, name: 'Bus reception + main pre level' },
    { id: 4, name: 'Bus reception + main post level' },
    { id: 5, name: 'Bus reception + auxin 5/6' },
    { id: 6, name: 'Bus reception + auxin 7/8' },
];

const SOURCE_ID_NONE = 0;

const SOURCE_ID_DEFAULT = 1;

// The manual says ±20 dB; the protocol sheet, which is what the desk takes, says ±18
const TRIM_MINIMUM = -18;

const TRIM_MAXIMUM = 18;

const DIM_ATTENUATION_MINIMUM = -40;

const DIM_ATTENUATION_MAXIMUM = 0;

// In milliseconds
const DELAY_MINIMUM = 0.3;

const DELAY_MAXIMUM = 500;

// Which of the three taps governs a send into the monitor. The manual names one for the
// channels, one for the mix buses and one for the DCAs, and is silent on aux ins, Effect
// buses, matrices and mains, so their send has no tap.
const TAP_BY_SOURCE_TYPE = {
    channel: 'chmode',
    secondary: 'busmode',
};


// Internal
const monitorHas = busId => busIsOfType(busId, 'monitor');


const address = (busId, path) => `${busOsc(busId)}/${path}`;


const linear = (minimum, maximum) => {
    const scale = scaleLinear().domain([minimum, maximum]).range([0, ONE]);
    return { toDesk: scale, fromDesk: scale.invert };
};


const trimScale = linear(TRIM_MINIMUM, TRIM_MAXIMUM);

const dimAttenuationScale = linear(DIM_ATTENUATION_MINIMUM, DIM_ATTENUATION_MAXIMUM);

const delayScale = linear(DELAY_MINIMUM, DELAY_MAXIMUM);


const parameter = ({ read, get, set }, path, fromDesk, toDesk) => ({
    has: (busId, c) => { c(monitorHas(busId)); },
    read: busId => (fromDesk
        ? read(address(busId, path), fromDesk)
        : read(address(busId, path))),
    get: (busId, c) => get(address(busId, path), c, fromDesk),
    set: (busId, v) => set(address(busId, path), v, toDesk),
});


const switchParameter = (io, path) => parameter(io, path, binaryToBoolean, booleanToBinary);


const tapParameter = (io, path) => ({
    ...parameter(io, path),
    options: _busId => tapOptions,
    defaultOption: _busId => tapOptions[0],
});


const monitorBus = options.find(o => o.type === 'monitor');


// Exported
// The address of the tap that governs a send from this bus into the monitor, or null when
// none is known to
export const monitorTapOsc = (busIdFrom) => {
    const from = busGet(busIdFrom);
    const path = from && TAP_BY_SOURCE_TYPE[from.type];
    return path ? address(monitorBus.id, path) : null;
};


export const monitorTapIsPostLevel = tap => tap === TAP_POST_LEVEL_ID;


export const monitor = ({ read, get, set }) => {
    const io = { read, get, set };
    return {
        has: (busId, c) => { c(monitorHas(busId)); },
        mono: switchParameter(io, 'mono'),
        channelLineEffectTap: tapParameter(io, 'chmode'),
        secondaryTap: tapParameter(io, 'busmode'),
        dcaTap: tapParameter(io, 'dcamode'),
        source: {
            has: (busId, c) => { c(monitorHas(busId)); },
            id: {
                ...parameter(io, 'source'),
                options: _busId => sourceIdOptions,
                defaultOption: _busId => sourceIdOptions[SOURCE_ID_DEFAULT],
            },
            trim: {
                ...parameter(io, 'sourcetrim', trimScale.fromDesk, trimScale.toDesk),
                // With nothing to trim, the trim has nothing to say
                has: (busId, c) => {
                    if (!monitorHas(busId)) {
                        c(false);
                        return undefined;
                    }
                    return get(address(busId, 'source'), () => {
                        c(read(address(busId, 'source')) !== SOURCE_ID_NONE);
                    });
                },
                minimum: TRIM_MINIMUM,
                maximum: TRIM_MAXIMUM,
                defaultValue: 0,
            },
        },
        dim: {
            has: (busId, c) => { c(monitorHas(busId)); },
            on: switchParameter(io, 'dim'),
            attenuation: {
                ...parameter(io, 'dimatt', dimAttenuationScale.fromDesk, dimAttenuationScale.toDesk),
                minimum: DIM_ATTENUATION_MINIMUM,
                maximum: DIM_ATTENUATION_MAXIMUM,
            },
            atPreLevel: switchParameter(io, 'dimpfl'),
        },
        // Delays the monitor outputs, to line the listening position up with the sound
        // that reaches it from the stage
        delay: {
            has: (busId, c) => { c(monitorHas(busId)); },
            on: switchParameter(io, 'delay'),
            time: {
                ...parameter(io, 'delaytime', delayScale.fromDesk, delayScale.toDesk),
                minimum: DELAY_MINIMUM,
                maximum: DELAY_MAXIMUM,
            },
        },
    };
};
