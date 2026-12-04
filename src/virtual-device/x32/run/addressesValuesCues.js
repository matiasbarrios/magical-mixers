// The running order for the virtual X32. The empty slots are built; the five listed carry a
// number and a name, point at a scene and a snippet (either can be none), and can be marked
// to be skipped. Two of them sit under the second cue.
//
// Demo values, not a capture — see addressesValues.js.


// Constants
const CUE_COUNT = 100;

// The desk writes this where a cue fires no scene, or no snippet
const NONE = -1;

// Keyed by slot, and the slots are not in running order, on purpose: what orders the list
// is the number each cue carries.
const CUES = {
    '0': {
        numb: 100, name: 'Preshow', scene: 0, bit: NONE,
    },
    '1': {
        numb: 210, name: 'Second song', scene: NONE, bit: 1,
    },
    '2': {
        numb: 211, name: 'Band intro', scene: NONE, bit: 2,
    },
    '3': {
        numb: 300, name: 'Encore', scene: 4, bit: NONE, skip: 1,
    },
    '4': {
        numb: 200, name: 'Act one', scene: 2, bit: 0,
    },
};


// Internal
const slot = i => `/-show/showfile/cue/${String(i).padStart(3, '0')}`;


const fields = (cue = {}) => ({
    numb: cue.numb ?? 0,
    name: cue.name ?? '',
    skip: cue.skip ?? 0,
    scene: cue.scene ?? NONE,
    bit: cue.bit ?? NONE,
    miditype: 0,
    midichan: 1,
    midipara1: 0,
    midipara2: 0,
});


// Exported
export const cuesValues = () => {
    const values = {};

    Array.from({ length: CUE_COUNT }).forEach((unused, i) => {
        const root = slot(i);
        Object.entries(fields(CUES[i])).forEach(([field, value]) => {
            values[`${root}/${field}`] = value;
        });
    });

    return values;
};


// The desk keeps what is written to a blank slot, but only `/add` puts a cue in the show,
// in its first free slot
export const cueAdd = ([numb, name], values) => {
    const free = Array.from({ length: CUE_COUNT }, (unused, i) => i)
        .find(i => !values[`${slot(i)}/numb`]);
    if (free === undefined) return;
    Object.entries(fields({ numb, name })).forEach(([field, value]) => {
        values[`${slot(free)}/${field}`] = value;
    });
};
