// Requirements
import { scaleLinear, scaleLog } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary, dbAbsoluteMinimum } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { busIsOfType, busMeterGet, busOsc } from './options.js';
import {
    lowCutHas, lowCutFrequencyMaximum, lowCutFrequencyMinimum, lowCutFrequencyToDecimal,
} from './lowCut.js';


// Constants
const COMPRESSOR_PRE_EQ = 0;

// The preset names the biquad the curve is drawn with. Without it the chart has no shape
// to add up and the result line stays flat, however the band is set
const typeOptions = [
    { id: 0, name: 'Low cut', preset: 'highPassFixedQ' },
    { id: 1, name: 'Low shelf', preset: 'lowShelfFixedQ' },
    { id: 2, name: 'Parametric', preset: 'parametric' },
    { id: 3, name: 'Vintage', preset: 'parametricVintage' },
    { id: 4, name: 'High shelf', preset: 'highShelfFixedQ' },
    { id: 5, name: 'High cut', preset: 'lowPassFixedQ' },
];

// The channel's low cut takes the band's place for type, and its type is the slope. The
// wire is hpslope, 12, 18 or 24 dB per octave as 0, 1 and 2.
//
// The band has no Q, so each slope is drawn with a preset that fixes its own.
const lowCutTypeOptions = [
    { id: 0, name: 'Low cut 12', preset: 'highPassFixedQ' },
    { id: 1, name: 'Low cut 18', preset: 'highPass3FixedQ' },
    { id: 2, name: 'Low cut 24', preset: 'highPass4FixedQ' },
];

const LOW_CUT_BAND = { id: 0, name: 'Low cut' };

const FREQUENCY_MINIMUM = 20;

const FREQUENCY_MAXIMUM = 20000;

const GAIN_MINIMUM = -15;

const GAIN_MAXIMUM = 15;

const GAIN_DEFAULT = 0;

// The desk runs this one downwards: the widest Q sits at the bottom of the wire range
const Q_WIDEST = 10;

const Q_NARROWEST = 0.3;

const Q_DEFAULT = 2;

const BANDS_WIDE = 6;

const BANDS_NARROW = 4;


// Internal
const osc = busId => `${busOsc(busId)}/eq/`;

const equalizerHas = busId => busIsOfType(
    busId, 'channel', 'auxin', 'effect', 'secondary', 'main', 'matrix'
);

const bandCount = busId => (busIsOfType(busId, 'secondary', 'main', 'matrix')
    ? BANDS_WIDE
    : BANDS_NARROW);

// A channel shows its low cut as a band of its own, ahead of the four the desk numbers. It
// lives on the preamp, not under eq, so the band reads and writes the same addresses as
// bus.lowCut.
const isLowCut = (busId, bandId) => lowCutHas(busId) && Number(bandId) === LOW_CUT_BAND.id;

// Band ids are ours and start at zero. On a channel the low cut takes the zero and the
// desk's bands follow with the desk's own numbers; elsewhere the address adds one.
const firstBandOffset = busId => (lowCutHas(busId) ? 0 : 1);

const bandOptions = (busId) => {
    if (!equalizerHas(busId)) return [];
    const bands = Array.from({ length: bandCount(busId) }, (unused, i) => {
        const desk = i + 1;
        return { id: desk - firstBandOffset(busId), name: `${desk}` };
    });
    return lowCutHas(busId) ? [LOW_CUT_BAND, ...bands] : bands;
};

const bandHas = (busId, bandId) => bandOptions(busId).some(b => b.id === Number(bandId));

const bandOsc = (busId, bandId) => `${osc(busId)}${Number(bandId) + firstBandOffset(busId)}/`;

const preampOsc = busId => `${busOsc(busId)}/preamp/`;

const frequencyToDecimal = scaleLog()
    .domain([FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM]).range([0, ONE]);

const gainToDecimal = scaleLinear()
    .domain([GAIN_MINIMUM, GAIN_MAXIMUM]).range([0, ONE]);

const qToDecimal = scaleLog().domain([Q_WIDEST, Q_NARROWEST]).range([0, ONE]);

const has = (busId, c) => { c(equalizerHas(busId)); };

const no = (busId, c) => { c(false); };

const absentGraphic = {
    has: no,
    options: () => [],
    gain: {
        has: (busId, graphId, c) => { c(false); },
        read: () => undefined,
        get: () => () => {},
        set: () => {},
        minimum: 0,
        maximum: 0,
        defaultValue: 0,
    },
};

// One parameter of a band. When the band is the low cut, `lowCut` names where that
// parameter lives on the preamp instead, with its own scale.
const band = (
    read, get, set, suffix, toDomain, toWire, lowCut
) => {
    const address = (busId, bandId) => (isLowCut(busId, bandId)
        ? `${preampOsc(busId)}${lowCut.suffix}`
        : `${bandOsc(busId, bandId)}${suffix}`);
    const toDomainFor = (busId, bandId) => (isLowCut(busId, bandId) ? lowCut.toDomain : toDomain);
    const toWireFor = (busId, bandId) => (isLowCut(busId, bandId) ? lowCut.toWire : toWire);
    const lowCutHasIt = !!lowCut;
    return {
        has: (busId, bandId, c) => {
            c(bandHas(busId, bandId) && (lowCutHasIt || !isLowCut(busId, bandId)));
        },
        read: (busId, bandId) => read(address(busId, bandId), toDomainFor(busId, bandId)),
        get: (busId, bandId, c) => get(address(busId, bandId), c, toDomainFor(busId, bandId)),
        set: (busId, bandId, v) => set(address(busId, bandId), v, toWireFor(busId, bandId)),
    };
};

const lowCutOnly = parameter => ({
    has: (busId, bandId, c) => { c(isLowCut(busId, bandId)); },
    read: (busId, bandId) => (isLowCut(busId, bandId) ? parameter.read(busId, bandId) : undefined),
    get: (busId, bandId, c) => (isLowCut(busId, bandId) ? parameter.get(busId, bandId, c) : () => {}),
    set: (busId, bandId, v) => {
        if (isLowCut(busId, bandId)) parameter.set(busId, bandId, v);
    },
});

// The low cut has no gain. It answers zero and ignores a write, so a chart that drags every
// band's point up and down leaves it where it is.
const lowCutGain = (gain) => {
    const read = (busId, bandId) => (isLowCut(busId, bandId) ? 0 : gain.read(busId, bandId));
    return {
        has: (busId, bandId, c) => { c(bandHas(busId, bandId)); },
        read,
        get: (busId, bandId, c) => {
            if (!isLowCut(busId, bandId)) return gain.get(busId, bandId, c);
            c(0);
            return () => {};
        },
        set: (busId, bandId, v) => {
            if (!isLowCut(busId, bandId)) gain.set(busId, bandId, v);
        },
    };
};


// Exported
export const equalizer = ({
    read, get, set, subscribe,
}) => ({
    has,
    on: {
        has,
        read: busId => read(`${osc(busId)}on`, binaryToBoolean),
        get: (busId, c) => get(`${osc(busId)}on`, c, binaryToBoolean),
        set: (busId, v) => set(`${osc(busId)}on`, v, booleanToBinary),
    },
    parametric: {
        has,
        options: bandOptions,
        // Only the low cut has a switch. The desk does not answer eq/N/on, though the
        // surface controls appendix lists it; its band knob button sets the gain to 0 dB.
        on: lowCutOnly(band(
            read, get, set, 'on', binaryToBoolean, booleanToBinary,
            { suffix: 'hpon', toDomain: binaryToBoolean, toWire: booleanToBinary }
        )),
        type: {
            ...band(
                read, get, set, 'type', undefined, undefined, { suffix: 'hpslope' }
            ),
            options: (busId, bandId) => (isLowCut(busId, bandId) ? lowCutTypeOptions : typeOptions),
            defaultOption: (busId, bandId) => (isLowCut(busId, bandId)
                ? lowCutTypeOptions[0]
                : typeOptions[2]),
        },
        frequency: {
            ...band(
                read, get, set, 'f', frequencyToDecimal.invert, frequencyToDecimal,
                {
                    suffix: 'hpf',
                    toDomain: lowCutFrequencyToDecimal.invert,
                    toWire: lowCutFrequencyToDecimal,
                }
            ),
            // Declared per band: the low cut stops at 400 Hz
            minimum: (busId, bandId) => (isLowCut(busId, bandId)
                ? lowCutFrequencyMinimum
                : FREQUENCY_MINIMUM),
            maximum: (busId, bandId) => (isLowCut(busId, bandId)
                ? lowCutFrequencyMaximum
                : FREQUENCY_MAXIMUM),
        },
        gain: {
            ...lowCutGain(band(
                read, get, set, 'g', gainToDecimal.invert, gainToDecimal
            )),
            minimum: GAIN_MINIMUM,
            maximum: GAIN_MAXIMUM,
            defaultValue: GAIN_DEFAULT,
        },
        q: {
            ...band(
                read, get, set, 'q', qToDecimal.invert, qToDecimal
            ),
            minimum: Q_NARROWEST,
            maximum: Q_WIDEST,
            defaultValue: Q_DEFAULT,
        },
        isLowCut,
    },
    // No graphic equalizer on a bus here: GEQ and TEQ are FX types, and live with the FX.
    mode: {
        has: no,
        read: () => undefined,
        get: () => () => {},
        set: () => {},
        options: () => [],
        defaultOption: () => undefined,
    },
    graphic: absentGraphic,
    true: absentGraphic,
    // What reaches the EQ: the level after the trim, less what the gate takes, and less
    // what the compressor takes too while it sits ahead of the EQ.
    pre: {
        has: (busId, c) => { c(busIsOfType(busId, 'channel')); },
        get: (busId, c) => busMeterGet(subscribe, busId, (m) => {
            const compressorFirst = read(`${busOsc(busId)}/dyn/pos`) === COMPRESSOR_PRE_EQ;
            const level = m.levels[0] + m.gate + (compressorFirst ? m.compressor : 0);
            return Math.max(level, dbAbsoluteMinimum);
        }, c),
    },
    // No bank carries the level after the equalizer
    post: {
        has: no,
        get: () => () => {},
    },
});
