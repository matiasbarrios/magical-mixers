// What the mixer can put on its way out, and where it taps it.
//
// The same list serves every place that picks a signal by itself: the PatchOutIn (Out,
// P16, Aux) and the two Outputs that skip the Patchbay (AES/EBU and Rec). Each of them
// keeps its choice at `<base>/src` and its tap at `<base>/pos`.


// Constants
// Our ids start past the mixer's own indexes, so a raw index read by mistake lands nowhere
const SIGNAL_BASE = 100;

const SIDES = ['Left', 'Right'];

const MAIN_STEREO = 200;

const MAIN_MONO = 201;

const SECONDARY_FIRST = 100;

const MATRIX_FIRST = 300;

const AUXIN_FIRST = 400;

const EFFECT_FIRST = 600;

const MONITOR = 500;

// The tap, in the mixer's order. Ids and names are the ones the other drivers give the same
// point, so the screens and their translations are shared.
const TAPS = [
    { id: 2, name: 'Input' },
    { id: 3, name: 'Input + mute' },
    { id: 4, name: 'Pre equalizer' },
    { id: 5, name: 'Pre equalizer + mute' },
    { id: 6, name: 'Post equalizer' },
    { id: 7, name: 'Post equalizer + mute' },
    { id: 8, name: 'Pre level' },
    { id: 9, name: 'Pre level + mute' },
    { id: 10, name: 'Post level' },
];

const TAP_DEFAULT = TAPS[TAPS.length - 1];


// Internal
const bus = (busId, side) => (side ? { type: 'bus', busId, side } : { type: 'bus', busId });


// In the mixer's own order: its index for each one is the position in this list
const signals = [
    { type: 'off', number: '' },
    bus(MAIN_STEREO, SIDES[0]),
    bus(MAIN_STEREO, SIDES[1]),
    bus(MAIN_MONO),
    ...Array.from({ length: 16 }, (unused, i) => bus(SECONDARY_FIRST + i)),
    ...Array.from({ length: 6 }, (unused, i) => bus(MATRIX_FIRST + i)),
    // The direct outs: a channel, an aux in or an Effect bus heard straight off its strip
    ...Array.from({ length: 32 }, (unused, i) => bus(i)),
    ...Array.from({ length: 8 }, (unused, i) => bus(AUXIN_FIRST + i)),
    ...Array.from({ length: 8 }, (unused, i) => bus(EFFECT_FIRST + i)),
    bus(MONITOR, SIDES[0]),
    bus(MONITOR, SIDES[1]),
    { type: 'talkback', number: '' },
];


const valueOf = (read, address) => {
    const v = read(address);
    return v === undefined || v === null || v === '' ? undefined : Number(v);
};


// Exported
export const signalOptions = signals.map((s, i) => ({ id: SIGNAL_BASE + i, ...s }));


export const signalForDesk = desk => signalOptions[Number(desk)];


export const tapOptions = TAPS;


// `has` answers for the places this chooser is built over; `exists` says which those are.
// `deskDefault` gives the mixer's own index a place ships with, or undefined where unknown.
export const signalChooser = ({ read, get, set }, exists, baseOsc, deskDefault = () => undefined) => ({
    source: {
        has: (id, c) => { c(exists(id)); },
        read: (id) => {
            const v = valueOf(read, `${baseOsc(id)}/src`);
            return v === undefined ? undefined : signalForDesk(v)?.id;
        },
        get: (id, c) => get(`${baseOsc(id)}/src`, () => {
            const v = valueOf(read, `${baseOsc(id)}/src`);
            const option = v === undefined ? undefined : signalForDesk(v);
            if (option) c(option.id);
        }),
        set: (id, value) => {
            const at = signalOptions.findIndex(o => o.id === Number(value));
            if (exists(id) && at !== -1) set(`${baseOsc(id)}/src`, at);
        },
        options: id => (exists(id) ? signalOptions : []),
        defaultOption: (id) => {
            const v = exists(id) ? deskDefault(id) : undefined;
            return v === undefined ? undefined : signalForDesk(v);
        },
    },
    tap: {
        has: (id, c) => { c(exists(id)); },
        read: (id) => {
            const v = valueOf(read, `${baseOsc(id)}/pos`);
            return v === undefined ? undefined : TAPS[v]?.id;
        },
        get: (id, c) => get(`${baseOsc(id)}/pos`, () => {
            const v = valueOf(read, `${baseOsc(id)}/pos`);
            const option = v === undefined ? undefined : TAPS[v];
            if (option) c(option.id);
        }),
        set: (id, value) => {
            const at = TAPS.findIndex(o => o.id === Number(value));
            if (exists(id) && at !== -1) set(`${baseOsc(id)}/pos`, at);
        },
        // The same list everywhere, so a screen can offer it before picking an Output
        options: () => TAPS,
        defaultOption: () => TAP_DEFAULT,
    },
});
