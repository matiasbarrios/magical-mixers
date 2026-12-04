// Requirements
import { scaleLinear } from '../../../../helpers/scale.js';
import { dbAbsoluteMinimum } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { patchInOutOptions } from '../patchbay/patchInOut.js';
import { meterGet } from '../meters.js';
import { HA_FLAGS_OSC, gainSplitRead } from '../configuration/preamps.js';
import {
    NO_HEADAMP, busGet, busIsOfType, busMeterGet, busOrdinal, busOsc, headampIndexOsc,
    headampIndexRead,
} from './options.js';


// Constants
const TRIM_MINIMUM = -18;

const TRIM_MAXIMUM = 18;

const TRIM_DEFAULT = 0;

// Our ids for the Source options, one hundred per type so an id says what it points at
const OPTION_BASE = {
    off: 500, patchInOut: 600, fx: 700, bus: 800,
};

const FX_SIDES = ['L', 'R'];

const FX_COUNT = 4;

const SECONDARY_FIRST_ID = 100;

const SECONDARY_COUNT = 16;

// Bank 9 gives each FX a send pair and then a return pair, four values apiece
const FX_BANK = 9;

const FX_VALUES = 4;

const FX_RETURN = 2;


// Internal
// The two bus types the desk lets you choose a source for. A secondary bus hears what is
// sent to it, and a matrix hears the buses.
const inputHas = busId => busIsOfType(busId, 'channel', 'auxin');


const sourceOsc = busId => `${busOsc(busId)}/config/source`;


const trimOsc = busId => `${busOsc(busId)}/preamp/trim`;


const trimToDecimal = scaleLinear().domain([TRIM_MINIMUM, TRIM_MAXIMUM]).range([0, ONE]);


const decimalToTrim = trimToDecimal.invert;


// What a bus can choose, in the mixer's own order: its index for each one is `desk`, and
// it never leaves this file. Off, then every PatchInOut (In 1–32, then Aux 1–8, whose last
// two the mixer lists as USB L and R), then the eight FX outputs, then the sixteen
// secondary buses.
const sourceOptions = [
    {
        id: OPTION_BASE.off, type: 'off', number: '', desk: 0,
    },
    ...patchInOutOptions.map((o, i) => ({
        id: OPTION_BASE.patchInOut + o.id,
        type: 'patchInOut',
        number: o.number,
        patchInOutId: o.id,
        desk: 1 + i,
    })),
    ...Array.from({ length: FX_COUNT * FX_SIDES.length }, (unused, i) => ({
        id: OPTION_BASE.fx + i,
        type: 'fx',
        number: `${Math.floor(i / 2) + 1}${FX_SIDES[i % 2]}`,
        desk: 1 + patchInOutOptions.length + i,
    })),
    ...Array.from({ length: SECONDARY_COUNT }, (unused, i) => ({
        id: OPTION_BASE.bus + i,
        type: 'bus',
        number: `${i + 1}`,
        busId: SECONDARY_FIRST_ID + i,
        desk: 1 + patchInOutOptions.length + FX_COUNT * FX_SIDES.length + i,
    })),
];


const optionsPublic = sourceOptions.map(({ desk, ...rest }) => rest);


const optionGet = id => sourceOptions.find(o => o.id === Number(id));


const optionForDesk = desk => sourceOptions.find(o => o.desk === Number(desk));


const idRead = read => (busId) => {
    if (!inputHas(busId)) return undefined;
    const desk = read(sourceOsc(busId));
    if (desk === undefined || desk === null) return undefined;
    return optionForDesk(desk)?.id;
};


// Channel one starts on In 1, aux in one on Aux 1. It is where the mixer ships and the
// only default that means anything.
const defaultOption = (busId) => {
    const bus = busGet(busId);
    if (!bus || !inputHas(busId)) return undefined;
    const patchInOutId = (bus.type === 'channel' ? 0 : 32) + Number(bus.number) - 1;
    const option = sourceOptions.find(o => o.patchInOutId === patchInOutId);
    return option && optionsPublic.find(o => o.id === option.id);
};


// Every input of the trim has to be listened to: the choice moves when somebody picks
// another Source, the preamp behind it when somebody repatches, and gain split when somebody
// flips it on the preamps settings.
const bothGet = (get, busId, answer) => {
    const address = headampIndexOsc(busId);
    const unsubscribes = [
        get(sourceOsc(busId), answer),
        address ? get(address, answer) : null,
        get(HA_FLAGS_OSC, answer),
    ];
    return () => {
        unsubscribes.forEach((u) => { if (u) u(); });
    };
};


const has = (busId, c) => { c(inputHas(busId)); };


// The trim is what the desk gives a bus with no preamp to turn: the reference says it is
// for digital sources, and the manual calls the gain knob of a card-fed channel a digital
// trim "without direct access to any head amp".
//
// So it depends on whether a preamp ends up in the path, which the mixer reports per bus,
// not on the bus or the Source it chose. Over AES50 there is one, in the stage box; from an
// FX output or a bus there is none. With gain split on, the bus gets a trim of its own
// anyway, and the preamp gain is left to the preamps settings.
const trimHas = (read, busId) => {
    const option = optionGet(idRead(read)(busId));
    if (!option || option.type === 'off') return false;
    if (option.type !== 'patchInOut') return true;
    const headamp = headampIndexRead(read, busId);
    if (headamp === undefined) return false;
    return headamp === NO_HEADAMP || gainSplitRead(read) === true;
};


// The banks measure a bus after its trim. Ahead of it is that level less the trim, while the
// trim applies at all.
const beforeTrimGet = (read, get, subscribe) => (busId, c) => {
    const offs = [get(trimOsc(busId), () => {}), bothGet(get, busId, () => {})];
    const offMeter = busMeterGet(subscribe, busId, m => m.levels[0], (level) => {
        if (!trimHas(read, busId)) {
            c(level);
            return;
        }
        const trim = read(trimOsc(busId));
        if (trim === undefined || trim === null) return;
        c(Math.max(level - decimalToTrim(trim), dbAbsoluteMinimum));
    });
    return () => {
        offs.forEach(off => off && off());
        offMeter();
    };
};


// An Effect bus hears one half of its FX: 1L and 1R are the return of FX 1, and so on.
const effectReturnIndex = (busId) => {
    const half = busOrdinal(busGet(busId)) - 1;
    return (Math.floor(half / 2) * FX_VALUES) + FX_RETURN + (half % 2);
};


// Exported
export { beforeTrimGet, sourceOsc };


// The PatchInOut the bus takes as its Source, or null where its Source is something else
export const patchInOutRead = read => (busId) => {
    const option = optionGet(idRead(read)(busId));
    return option?.type === 'patchInOut' ? option.patchInOutId : null;
};


export const source = ({
    read, get, set, subscribe,
}) => ({
    has,
    id: {
        has,
        read: idRead(read),
        get: (busId, c) => get(sourceOsc(busId), () => {
            const v = idRead(read)(busId);
            if (v !== undefined) c(v);
        }),
        set: (busId, id) => {
            const option = optionGet(id);
            if (option) set(sourceOsc(busId), option.desk);
        },
        options: busId => (inputHas(busId) ? optionsPublic : []),
        defaultOption,
    },
    // The trim belongs to the bus, which is where the desk keeps it, even though whether it
    // is there at all depends on what feeds the bus. See trimHas.
    trim: {
        has: (busId, inputId, c) => bothGet(get, busId, () => c(trimHas(read, busId))),
        read: busId => read(trimOsc(busId), decimalToTrim),
        get: (busId, inputId, c) => get(trimOsc(busId), c, decimalToTrim),
        set: (busId, inputId, v) => set(trimOsc(busId), v, trimToDecimal),
        minimum: TRIM_MINIMUM,
        maximum: TRIM_MAXIMUM,
        // The desk moves it in steps of 0.25 dB. The schema declares no step here, so that
        // stays a fact about the desk rather than a branch of its own.
        defaultValue: TRIM_DEFAULT,
        pre: {
            has: (busId, inputId, c) => bothGet(get, busId, () => c(trimHas(read, busId))),
            get: (busId, inputId, c) => beforeTrimGet(read, get, subscribe)(busId, c),
        },
        post: {
            has: (busId, inputId, c) => bothGet(get, busId, () => c(trimHas(read, busId))),
            get: (busId, inputId, c) => busMeterGet(subscribe, busId, m => m.levels[0], c),
        },
    },
    // What an Effect bus hears from its FX, which it has instead of a Source to choose
    volume: {
        has: (busId, c) => { c(busIsOfType(busId, 'effect')); },
        get: (busId, c) => meterGet(subscribe, FX_BANK, v => v[effectReturnIndex(busId)])(c),
    },
});
