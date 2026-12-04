// Requirements
import { INPUT_BASE } from '../input/options.js';


// Constants
const IN_COUNT = 32;

const AUX_COUNT = 8;

// Aux 7 and 8 are not patched: the mixer wires its USB player to them.
const AUX_PATCHED = 6;

const RUN_WIDTH = 8;

const SWITCH_OSC = '/config/routing/routswitch';

// The Patchbay's own ids for the points that decide them: the four input runs and the aux
// run, in the live patch and then in the playback one
const IN_POINT_FIRST = 0;

const AUX_POINT = 4;

const IN_PLAYBACK_POINT_FIRST = 10;

const AUX_PLAYBACK_POINT = 14;

const RUN_FIRSTS = [1, 9, 17, 25];

// The families an eight wide input run can point at, in the mixer's own order, and how
// many runs of eight each one has.
const RUN_FAMILIES = [
    { family: 'local', runs: 4 },
    { family: 'aes50A', runs: 6 },
    { family: 'aes50B', runs: 6 },
    { family: 'card', runs: 4 },
    { family: 'custom', runs: 4 },
];

// The aux run: the first choice is the Aux In connectors themselves, then each family
// again, taking over the first two, four or six Aux points and leaving the rest on Aux In.
const AUX_FAMILIES = ['local', 'aes50A', 'aes50B', 'card', 'custom'];

const AUX_WIDTHS = [2, 4, 6];

// The signal layer numbers every Input in one list. Off and the talkback come with it, and
// neither is an Input of ours.
const CUSTOM_RANGES = [
    { first: 1, count: 32, family: 'local' },
    { first: 33, count: 48, family: 'aes50A' },
    { first: 81, count: 48, family: 'aes50B' },
    { first: 129, count: 32, family: 'card' },
    { first: 161, count: 6, family: 'auxIn' },
];


// The two talkback microphones, as the signal layer numbers them, right after Aux In 1–6
const CUSTOM_TALKBACK_FIRST = 167;

const CUSTOM_TALKBACK = ['internal', 'external'];


// Internal
const pad = n => String(n).padStart(2, '0');


const runOsc = (playback, first) => (first === 'AUX'
    ? `/config/routing/${playback ? 'PLAY' : 'IN'}/AUX`
    : `/config/routing/${playback ? 'PLAY' : 'IN'}/${first}-${first + RUN_WIDTH - 1}`);


const customOsc = index => `/config/userrout/in/${pad(index + 1)}`;


const valueOf = (read, address) => {
    const v = read(address);
    return v === undefined || v === null || v === '' ? undefined : Number(v);
};


// Whether the playback patch is the live one, or undefined while the mixer has not said
const playbackRead = (read) => {
    const v = valueOf(read, SWITCH_OSC);
    return v === undefined ? undefined : v === 1;
};


const customInputId = (read, index) => {
    const v = valueOf(read, customOsc(index));
    if (v === undefined) return undefined;
    const range = CUSTOM_RANGES.find(r => v >= r.first && v < r.first + r.count);
    return range ? INPUT_BASE[range.family] + v - range.first : null;
};


// Which of the two talkback microphones a Custom in carries, null where it carries anything
// else. They follow the last Input in the signal layer's numbering.
const customTalkback = (read, index) => {
    const v = valueOf(read, customOsc(index));
    if (v === undefined) return undefined;
    return CUSTOM_TALKBACK[v - CUSTOM_TALKBACK_FIRST] ?? null;
};


// The Input a family puts at a position within it, counting from zero
const familyInputId = (read, family, index) => (family === 'custom'
    ? customInputId(read, index)
    : INPUT_BASE[family] + index);


// Where a PatchInOut's signal comes from: a family and a position within it, null where the
// run points at nothing, undefined while the mixer has not said. Both what is there and
// whether it is the talkback are read from this.
const inRunPlace = (read, playback, patchInOutId) => {
    const first = RUN_FIRSTS[Math.floor(patchInOutId / RUN_WIDTH)];
    const v = valueOf(read, runOsc(playback, first));
    if (v === undefined) return undefined;
    let rest = v;
    const entry = RUN_FAMILIES.find(({ runs }) => {
        if (rest < runs) return true;
        rest -= runs;
        return false;
    });
    if (!entry) return null;
    return { family: entry.family, index: rest * RUN_WIDTH + (patchInOutId % RUN_WIDTH) };
};


const auxRunPlace = (read, playback, auxIndex) => {
    const v = valueOf(read, runOsc(playback, 'AUX'));
    if (v === undefined) return undefined;
    if (v === 0) return { family: 'auxIn', index: auxIndex };
    const family = AUX_FAMILIES[Math.floor((v - 1) / AUX_WIDTHS.length)];
    const width = AUX_WIDTHS[(v - 1) % AUX_WIDTHS.length];
    if (!family) return null;
    if (auxIndex >= width) return { family: 'auxIn', index: auxIndex };
    return { family, index: auxIndex };
};


const placeRead = (read, patchInOutId) => {
    const id = Number(patchInOutId);
    if (!(id >= 0 && id < IN_COUNT + AUX_COUNT)) return undefined;
    const auxIndex = id - IN_COUNT;
    if (auxIndex >= AUX_PATCHED) return { family: 'usb', index: auxIndex - AUX_PATCHED };
    const playback = playbackRead(read);
    if (playback === undefined) return undefined;
    return auxIndex >= 0
        ? auxRunPlace(read, playback, auxIndex)
        : inRunPlace(read, playback, id);
};


const inputRead = read => (patchInOutId) => {
    const place = placeRead(read, patchInOutId);
    if (!place) return place;
    return familyInputId(read, place.family, place.index);
};


const talkbackRead = read => (patchInOutId) => {
    const place = placeRead(read, patchInOutId);
    if (!place) return place;
    return place.family === 'custom' ? customTalkback(read, place.index) : null;
};


// Everything a PatchInOut's signal can move with: the switch, its run in both patches, and
// every Custom in its run could be pointing at.
const addresses = (patchInOutId) => {
    const id = Number(patchInOutId);
    const auxIndex = id - IN_COUNT;
    if (auxIndex >= AUX_PATCHED) return [];
    const runs = auxIndex >= 0
        ? [runOsc(false, 'AUX'), runOsc(true, 'AUX')]
        : [false, true].map(p => runOsc(p, RUN_FIRSTS[Math.floor(id / RUN_WIDTH)]));
    const customs = auxIndex >= 0
        ? [customOsc(auxIndex)]
        : RUN_FIRSTS.map((first, i) => customOsc(i * RUN_WIDTH + (id % RUN_WIDTH)));
    return [SWITCH_OSC, ...runs, ...customs];
};


// What the Patchbay hands to a bus's Source: In 1–32 and Aux 1–8. `pointId` and
// `playbackPointId` are the Patchbay points that decide each one, in the live patch and in
// the playback patch; Aux 7 and 8 have none.
const patchInOutOptions = [
    ...Array.from({ length: IN_COUNT }, (unused, i) => ({
        id: i,
        type: 'in',
        number: `${i + 1}`,
        pointId: IN_POINT_FIRST + Math.floor(i / RUN_WIDTH),
        playbackPointId: IN_PLAYBACK_POINT_FIRST + Math.floor(i / RUN_WIDTH),
    })),
    ...Array.from({ length: AUX_COUNT }, (unused, i) => ({
        id: IN_COUNT + i,
        type: 'aux',
        number: `${i + 1}`,
        pointId: i < AUX_PATCHED ? AUX_POINT : null,
        playbackPointId: i < AUX_PATCHED ? AUX_PLAYBACK_POINT : null,
    })),
];


const patchInOutExists = patchInOutId => patchInOutId !== null && patchInOutId !== undefined
    && patchInOutOptions.some(o => o.id === Number(patchInOutId));


// A part read from the PatchInOut's place, heard on every address that place can move with
const part = (read, get, of) => ({
    has: (patchInOutId, c) => { c(patchInOutExists(patchInOutId)); },
    read: of(read),
    get: (patchInOutId, c) => {
        const answer = () => {
            const v = of(read)(patchInOutId);
            if (v !== undefined) c(v);
        };
        const offs = addresses(patchInOutId).map(address => get(address, answer));
        answer();
        return () => offs.forEach(off => off && off());
    },
});


// Exported
export {
    CUSTOM_RANGES, customInputId, valueOf, patchInOutOptions, patchInOutExists,
};


// `input` is the Input the Patchbay puts at a PatchInOut: null where what is there is not an
// Input of ours (nothing, or the talkback), undefined while the mixer has not said.
// `talkback` says which talkback microphone is there, `internal` or `external`, and null
// where it is anything else.
export const patchInOut = ({ read, get }) => ({
    has: (c) => { c(true); },
    options: patchInOutOptions,
    input: part(read, get, inputRead),
    talkback: part(read, get, talkbackRead),
});
