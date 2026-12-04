// Requirements
import { meterGet, rtaRead } from '../meters.js';
import { busGet, busOrdinal } from './options.js';


// Constants
// The analyser listens to one bus at a time, the one this preference names
const SOURCE_OSC = '/-prefs/rta/source';

const POSITION_OSC = '/-prefs/rta/pos';

// The desk's numbering of what the analyser can listen to. 0 is nothing.
const SOURCE_FIRST = {
    channel: 2,
    auxin: 34,
    effect: 42,
    secondary: 50,
    matrix: 66,
};

const SOURCE_MONITOR = 1;

const SOURCE_MAIN = 72;

const SOURCE_MONO = 73;

const positionOptions = [
    { id: 0, name: 'Pre equalizer' },
    { id: 1, name: 'Post equalizer' },
];

const RTA_BANK = 15;

// The hundred bands the desk measures, in Hz, as the protocol reference lists them
const FREQUENCIES = [
    20, 21, 22, 24, 26, 28, 30, 32, 34, 36,
    39, 42, 45, 48, 52, 55, 59, 63, 68, 73,
    78, 84, 90, 96, 103, 110, 118, 127, 136, 146,
    156, 167, 179, 192, 206, 221, 237, 254, 272, 292,
    313, 335, 359, 385, 412, 442, 474, 508, 544, 583,
    625, 670, 718, 769, 825, 884, 947, 1020, 1090, 1170,
    1250, 1340, 1440, 1540, 1650, 1770, 1890, 2030, 2180, 2330,
    2500, 2680, 2870, 3080, 3300, 3540, 3790, 4060, 4350, 4670,
    5000, 5360, 5740, 6160, 6600, 7070, 7580, 8120, 8710, 9330,
    10000, 10720, 11490, 12310, 13200, 14140, 15160, 16250, 17410, 18660,
];


// Internal
const sourceOf = (busId) => {
    const bus = busGet(busId);
    if (!bus) return null;
    if (bus.type === 'monitor') return SOURCE_MONITOR;
    if (bus.type === 'main') return bus.stereo ? SOURCE_MAIN : SOURCE_MONO;
    if (!(bus.type in SOURCE_FIRST)) return null;
    return SOURCE_FIRST[bus.type] + busOrdinal(bus) - 1;
};


const has = (busId, c) => { c(sourceOf(busId) !== null); };


const rtaBuild = values => values.map((v, i) => [FREQUENCIES[i], v]);


// Exported
export const rta = ({
    read, get, set, subscribe,
}) => ({
    has,
    // One position for the whole analyser, whichever bus it listens to
    position: {
        has,
        read: _busId => read(POSITION_OSC),
        get: (busId, c) => get(POSITION_OSC, c),
        set: (busId, v) => set(POSITION_OSC, v),
        options: _busId => positionOptions,
    },
    // Asking for a bus's analysis points the desk's analyser at it, the way choosing the
    // source on its own screen would.
    get: (busId, c) => {
        const source = sourceOf(busId);
        if (source === null) return () => {};
        set(SOURCE_OSC, source);
        return meterGet(subscribe, RTA_BANK, rtaBuild, { onResponse: rtaRead })(c);
    },
});
