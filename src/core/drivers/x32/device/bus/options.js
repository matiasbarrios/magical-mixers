// Requirements
import { pad } from '../../../../helpers/values.js';
import { modelsSupported } from '../../model.js';
import { meterGet } from '../meters.js';


// Constants
// Every model in the family shares the audio engine, so the bus layout is the same for
// all of them. They differ in physical controls and connectors, not in what is addressable.
const modelsAll = modelsSupported;


// The order the desk numbers its solo list in: /-stat/solosw/NN, one flat sequence covering
// every bus and then the DCAs. NN cannot be derived from the bus on its own.
//
// Leaving a group out would shift every offset after it. The order comes from the protocol
// reference: the totals add up either way, so a wrong order would not show as a wrong
// count.
const soloOrder = [
    { type: 'channel', count: 32 },
    { type: 'auxin', count: 8 },
    { type: 'effect', count: 8 },
    { type: 'secondary', count: 16 },
    { type: 'matrix', count: 6 },
    { type: 'main', count: 2 },
    { type: 'dca', count: 8 },
];

// 32 + 8 + 8 + 16 + 2 + 6 + 8. Kept as a check: the desk exposes exactly this many.
const SOLO_COUNT = 80;


// Where banks 1 to 3 measure the first bus of each type ahead of its fader, and the gains
// of its gate and compressor. Only a channel has a gate gain; aux ins and Effect buses have
// neither.
const METER_FIRST = {
    channel: { bank: 1, level: 0, gate: 32, compressor: 64 },
    auxin: { bank: 3, level: 6 },
    effect: { bank: 3, level: 14 },
    secondary: { bank: 2, level: 0, compressor: 25 },
    matrix: { bank: 2, level: 16, compressor: 41 },
};

const METER_MAIN_STEREO = { bank: 2, levels: [22, 23], compressor: 47 };

const METER_MAIN_MONO = { bank: 2, levels: [24], compressor: 48 };


// Headamps are kept one slot per channel and per aux in, in that order and nothing else:
// the two bus types the desk lets you choose a source for.
const HEADAMP_SLOT_OF_TYPE = { channel: 0, auxin: 32 };


// Internal
const soloOffsets = (() => {
    const offsets = {};
    let next = 0;
    soloOrder.forEach(({ type, count }) => {
        offsets[type] = next;
        next += count;
    });
    if (next !== SOLO_COUNT) throw new Error(`Unexpected solo count ${next}`);
    return offsets;
})();


const channelOptions = Array.from({ length: 32 }, (unused, i) => ({
    id: i,
    type: 'channel',
    number: `${i + 1}`,
    models: modelsAll,
}));


const secondaryOptions = Array.from({ length: 16 }, (unused, i) => ({
    id: 100 + i,
    type: 'secondary',
    number: `${i + 1}`,
    models: modelsAll,
}));


// This family has two mains: a stereo one and an independent mono, each with its own
// fader and sends. They share the type; `stereo` tells them apart, and `isDefault` marks
// the one a screen should land on when it just wants "the main".
const mainOptions = [
    {
        id: 200, type: 'main', number: 'LR', stereo: true, isDefault: true, models: modelsAll,
    },
    {
        id: 201, type: 'main', number: 'M', stereo: false, models: modelsAll,
    },
];


const auxinOptions = Array.from({ length: 8 }, (unused, i) => ({
    id: 400 + i,
    type: 'auxin',
    number: `${i + 1}`,
    models: modelsAll,
}));


// The eight Effect buses are where FX 1 to 4 come back, a left and a right half each, so
// the operator reads 1L to 4R rather than 1 to 8. That is a label, not a type.
const EFFECT_SIDES = ['L', 'R'];

const effectOptions = Array.from({ length: 8 }, (unused, i) => ({
    id: 600 + i,
    type: 'effect',
    number: `${Math.floor(i / 2) + 1}${EFFECT_SIDES[i % 2]}`,
    models: modelsAll,
}));


// The monitor bus is the solo path. It has no solo switch of its own, which is why it is
// absent from soloOrder above.
const monitorOptions = [{
    id: 500, type: 'monitor', number: '', models: modelsAll,
}];


const matrixOptions = Array.from({ length: 6 }, (unused, i) => ({
    id: 300 + i,
    type: 'matrix',
    number: `${i + 1}`,
    models: modelsAll,
}));


// Where a bus falls among the buses of its type, 1 based. It is the number on every type
// but the Effect buses, whose number is a label: 1L is the first and 4R the eighth.
const busOrdinal = (bus) => {
    if (bus.type === 'effect') return bus.id - effectOptions[0].id + 1;
    return Number(bus.number);
};


const meterPlace = (bus) => {
    if (!bus) return null;
    if (bus.type === 'main') return bus.stereo ? METER_MAIN_STEREO : METER_MAIN_MONO;
    const first = METER_FIRST[bus.type];
    if (!first) return null;
    const at = index => (index === undefined ? undefined : index + busOrdinal(bus) - 1);
    return {
        bank: first.bank,
        levels: [at(first.level)],
        gate: at(first.gate),
        compressor: at(first.compressor),
    };
};


// Exported
export { busOrdinal };


export const options = [
    ...channelOptions,
    ...auxinOptions,
    ...effectOptions,
    ...secondaryOptions,
    ...mainOptions,
    ...matrixOptions,
    ...monitorOptions,
];


export const optionsForModel = model => options
    .filter(o => o.models.includes(model))
    .map(({ models, ...rest }) => rest);


export const busGet = busId => options.find(o => o.id === Number(busId));


export const busIsOfType = (busId, ...types) => {
    const bus = busGet(busId);
    return !!bus && types.includes(bus.type);
};


export const busOsc = (busId) => {
    const bus = busGet(busId);
    if (!bus) return null;
    if (bus.type === 'channel') return `/ch/${pad(bus.number)}`;
    if (bus.type === 'secondary') return `/bus/${pad(bus.number)}`;
    if (bus.type === 'main') return bus.stereo ? '/main/st' : '/main/m';
    if (bus.type === 'matrix') return `/mtx/${pad(bus.number)}`;
    if (bus.type === 'auxin') return `/auxin/${pad(bus.number)}`;
    // The desk numbers the Effect buses 01 to 08 in the order the options list them
    if (bus.type === 'effect') return `/fxrtn/${pad(busOrdinal(bus))}`;
    if (bus.type === 'monitor') return '/config/solo';
    return null;
};


// Position of this bus in the desk's flat solo list, 1 based.
export const busSoloNumber = (busId) => {
    const bus = busGet(busId);
    if (!bus) return null;
    const offset = soloOffsets[bus.type];
    if (offset === undefined) return null;
    // The desk counts the stereo main first and the mono one right after it
    if (bus.type === 'main') return offset + (bus.stereo ? 1 : 2);
    return offset + busOrdinal(bus);
};


// A DCA is not a bus, so it is not in the list above. It still occupies the last eight
// places of the same solo list: DCA 1 is 73 and DCA 8 is 80.
export const dcaSoloNumber = (number) => {
    const offset = soloOffsets.dca;
    if (offset === undefined) return null;
    return offset + Number(number);
};


// Solo lives in one flat list for the whole desk rather than under the bus. The app asks for
// it as a send into the monitor bus, so the routing table is what uses this.
export const soloOsc = (busId) => {
    const number = busSoloNumber(busId);
    if (number === null) return null;
    return `/-stat/solosw/${pad(number)}`;
};


// The gate and the compressor pick their key signal and filter from the same lists.
//
// The desk lists the key sources in one run: off, then the inputs, the aux inputs, the
// USB pair, the outputs of FX 1 to 4 and the secondary buses.
export const sidechainSourceOptions = [
    { id: 0, name: 'Self' },
    ...Array.from({ length: 32 }, (unused, i) => ({
        id: 1 + i, type: 'channel', number: `${i + 1}`,
    })),
    // The desk prints these six as AUX: they are the first six aux inputs. The pair that
    // completes the eight is the USB one below, which it prints by name instead.
    ...Array.from({ length: 6 }, (unused, i) => ({
        id: 33 + i, type: 'auxin', number: `${i + 1}`,
    })),
    { id: 39, name: 'USB L' },
    { id: 40, name: 'USB R' },
    ...Array.from({ length: 4 }, (unused, i) => [
        { id: 41 + (i * 2), name: `FX ${i + 1} L` },
        { id: 42 + (i * 2), name: `FX ${i + 1} R` },
    ]).flat(),
    ...Array.from({ length: 16 }, (unused, i) => ({
        id: 49 + i, type: 'secondary', number: `${i + 1}`,
    })),
];


export const sidechainTypeOptions = [
    { id: 0, name: 'Low cut 6' },
    { id: 1, name: 'Low cut 12' },
    { id: 2, name: 'High cut 6' },
    { id: 3, name: 'High cut 12' },
    { id: 4, name: 'Bell Q1' },
    { id: 5, name: 'Bell Q2' },
    { id: 6, name: 'Bell Q3' },
    { id: 7, name: 'Bell Q5' },
    { id: 8, name: 'Bell Q10' },
];


// `what` is levels, gate or compressor
export const meterHas = (busId, what) => meterPlace(busGet(busId))?.[what] !== undefined;


// What `pick` takes out of the bus's levels ahead of its fader, one per half, and the gains
// of its gate and compressor, all in dB.
export const busMeterGet = (subscribe, busId, pick, callback) => {
    const place = meterPlace(busGet(busId));
    if (!place) return () => {};
    const valuesOf = v => ({
        levels: place.levels.map(i => v[i]),
        gate: v[place.gate],
        compressor: v[place.compressor],
    });
    return meterGet(subscribe, place.bank, v => pick(valuesOf(v)))(callback);
};


// Which headamp is actually feeding a bus, as the desk reports it after the patchbay. The
// only way to tell a local connector from AES50 or the card while both feed the same slot.
//
// What the desk writes where no preamp is in the path: the card, or a signal-layer route
// that does not end on one.
export const NO_HEADAMP = -1;


export const headampIndexOsc = (busId) => {
    const bus = busGet(busId);
    const first = bus && HEADAMP_SLOT_OF_TYPE[bus.type];
    if (first === undefined) return null;
    return `/-ha/${String(first + Number(bus.number) - 1).padStart(2, '0')}/index`;
};


// The headamp feeding this bus, `NO_HEADAMP` where none is, or undefined while the desk
// has not said yet.
export const headampIndexRead = (read, busId) => {
    const address = headampIndexOsc(busId);
    if (!address) return undefined;
    const value = read(address);
    return value === undefined || value === null ? undefined : Number(value);
};
