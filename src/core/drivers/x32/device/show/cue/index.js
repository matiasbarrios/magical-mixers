// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../../helpers/values.js';
import {
    NONE, cueGet, cueOsc, options, orderEmpty, orderFromDesk, orderIsEmpty, orderToDesk,
} from './options.js';


// Constants
const GO_ADDRESS = '/-action/gocue';
const ADD_ADDRESS = '/add';

// The desk calls the snippet reference `bit`. Everything above this line calls it what it
// is.
const SNIPPET_FIELD = 'bit';


// Internal
const osc = (cueId, field) => {
    const slot = cueOsc(cueId);
    return slot === null ? null : `${slot}/${field}`;
};


// Every one of these converts on the way **out**: the cache holds what was written until
// the desk echoes it, and a reader that got the raw number would draw an empty row.
const field = ({ read, get, set }, name, fromDesk, toDesk) => ({
    has: (cueId, c) => { c(cueOsc(cueId) !== null); },
    read: cueId => fromDesk(read(osc(cueId, name))),
    get: (cueId, c) => get(osc(cueId, name), () => c(fromDesk(read(osc(cueId, name))))),
    set: (cueId, v) => {
        const address = osc(cueId, name);
        const wire = toDesk(v);
        if (!address || wire === undefined) return;
        set(address, wire);
    },
});


// What the desk writes when a cue points at nothing is its own business. Above this line
// "nothing" is null, and a number is one of our ids. Zero could not have carried it:
// scene zero always exists.
const referenceFromDesk = (value) => {
    const n = Number(value);
    if (value === undefined || !Number.isInteger(n)) return undefined;
    return n < 0 ? null : n;
};


const referenceToDesk = (value) => {
    // `Number(null)` is zero, and zero is scene zero. Nothing has to be caught before the
    // number is taken, not after.
    if (value === null || value === undefined || value === '') return NONE;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 ? n : NONE;
};


const nameFromDesk = value => value;


const nameToDesk = value => value ?? '';


// Writing the fields of a blank slot does not make a cue: the desk only creates one with
// `/add`, and it lands in its first free slot, which is the one the list offers.
const order = ({ read, get, set, send }) => {
    const plain = field({ read, get, set }, 'numb', orderFromDesk, orderToDesk);
    return {
        ...plain,
        set: (cueId, v) => {
            const wire = orderToDesk(v);
            const blank = orderIsEmpty(read(osc(cueId, 'numb')));
            if (blank && wire !== undefined && !orderIsEmpty(wire)) {
                send(ADD_ADDRESS, 'cue', wire, read(osc(cueId, 'name')) ?? '');
            }
            plain.set(cueId, v);
        },
    };
};


const skipFromDesk = (value) => {
    if (value === undefined) return undefined;
    return binaryToBoolean(value);
};


// Exported
// A cue points at one scene and one snippet, either of which can be none, and carries its
// name and a three part number that orders the show.
//
// The four MIDI fields are left alone, here and on erase: we do not show them, and blanking
// them would throw away somebody's work.
export const cue = ({
    read, get, set, send,
}) => ({
    has: (c) => { c(true); },
    options,
    name: field({ read, get, set }, 'name', nameFromDesk, nameToDesk),
    order: order({
        read, get, set, send,
    }),
    skip: field({ read, get, set }, 'skip', skipFromDesk, booleanToBinary),
    scene: field({ read, get, set }, 'scene', referenceFromDesk, referenceToDesk),
    snippet: field({ read, get, set }, SNIPPET_FIELD, referenceFromDesk, referenceToDesk),
    // A slot either holds a cue or is blank, and its number is what says which. Unlike a
    // scene, a cue has no flag of its own to ask. Nothing read yet is nothing known yet,
    // which is not the same as blank.
    active: {
        has: (cueId, c) => { c(cueOsc(cueId) !== null); },
        read: (cueId) => {
            const value = read(osc(cueId, 'numb'));
            return value === undefined ? undefined : !orderIsEmpty(value);
        },
        get: (cueId, c) => get(osc(cueId, 'numb'), (value) => {
            c(value === undefined ? undefined : !orderIsEmpty(value));
        }),
    },
    // There is no command to delete a cue (the desk takes `scene`, `snippet` and the preset
    // libraries). Blanking the slot drops the line.
    erase: (cueId) => {
        if (!cueGet(cueId)) return;
        set(osc(cueId, 'numb'), orderEmpty);
        set(osc(cueId, 'name'), '');
        set(osc(cueId, 'skip'), 0);
        set(osc(cueId, 'scene'), NONE);
        set(osc(cueId, SNIPPET_FIELD), NONE);
    },
    load: (cueId) => {
        if (!cueGet(cueId)) return;
        set(GO_ADDRESS, Number(cueId));
    },
});
