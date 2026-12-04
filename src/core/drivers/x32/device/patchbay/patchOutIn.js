// Requirements
import { scaleLinear } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary, pad } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { IN_OUT, inOutGet } from '../meters.js';
import { signalChooser } from '../signalChooser.js';


// Constants
const FAMILIES = [
    { type: 'out', count: 16, first: 0, osc: 'main' },
    { type: 'p16', count: 16, first: 100, osc: 'p16' },
    { type: 'aux', count: 6, first: 200, osc: 'aux' },
];


// The manual ships Out 1–14 with Mix 1–14 and Out 15–16 with Main L and R. For P16 and Aux
// it says nothing.
const OUT_DEFAULTS = [
    ...Array.from({ length: 14 }, (unused, i) => 4 + i),
    1,
    2,
];


// Only the Outs carry a delay, in milliseconds
const DELAY_MINIMUM = 0.3;

const DELAY_MAXIMUM = 500;


// Internal
const delayToDecimal = scaleLinear().domain([DELAY_MINIMUM, DELAY_MAXIMUM]).range([0, ONE]);

const decimalToDelay = delayToDecimal.invert;


const familyOf = patchOutInId => FAMILIES.find(f => patchOutInId >= f.first
    && patchOutInId < f.first + f.count);


const oscOf = (patchOutInId) => {
    const family = familyOf(Number(patchOutInId));
    if (!family) return null;
    return `/outputs/${family.osc}/${pad(Number(patchOutInId) - family.first + 1)}`;
};


const isOut = patchOutInId => familyOf(Number(patchOutInId))?.type === 'out';


const deskDefault = patchOutInId => (isOut(patchOutInId) ? OUT_DEFAULTS[Number(patchOutInId)] : undefined);


// A boolean or a number kept at `<base>/<path>`, for the PatchOutIn `exists` says has it
const parameter = (
    { read, get, set }, exists, path, fromDesk, toDesk
) => ({
    has: (id, c) => { c(exists(id)); },
    read: (id) => {
        const v = read(`${oscOf(id)}/${path}`);
        return v === undefined || v === null ? undefined : fromDesk(v);
    },
    get: (id, c) => get(`${oscOf(id)}/${path}`, c, fromDesk),
    set: (id, v) => { if (exists(id)) set(`${oscOf(id)}/${path}`, v, toDesk); },
});


// Each family's place in the routing's meter bank, which lists Out, P16 and Aux in our order
const volumeIndex = (patchOutInId) => {
    const family = familyOf(Number(patchOutInId));
    if (!family) return null;
    return IN_OUT[family.type] + Number(patchOutInId) - family.first;
};


// Exported
export { oscOf as patchOutInOsc, volumeIndex as patchOutInVolumeIndex };


// Where a signal enters the output section: Out 1–16, P16 1–16 and Aux 1–6. Each one picks
// the signal it carries and where it taps it; the Patchbay then decides which Outputs it
// reaches.
export const patchOutInOptions = FAMILIES.flatMap(f => Array.from({ length: f.count }, (unused, i) => ({
    id: f.first + i, type: f.type, number: `${i + 1}`,
})));


export const patchOutInExists = patchOutInId => patchOutInId !== null && patchOutInId !== undefined
    && patchOutInOptions.some(o => o.id === Number(patchOutInId));


export const patchOutIn = ({
    read, get, set, subscribe,
}) => {
    const io = { read, get, set };
    const { source, tap } = signalChooser(io, patchOutInExists, oscOf, deskDefault);
    return {
        has: (c) => { c(true); },
        options: patchOutInOptions,
        source,
        tap,
        // What the PatchOutIn carries, as the desk measures it on its routing page
        volume: {
            has: (id, c) => { c(patchOutInExists(id)); },
            get: (id, c) => inOutGet(subscribe, () => volumeIndex(id), c),
        },
        // What the mixer calls invert, on every Out, P16 and Aux
        polarity: parameter(
            io, patchOutInExists, 'invert', binaryToBoolean, booleanToBinary
        ),
        delay: {
            has: (id, c) => { c(isOut(id)); },
            on: parameter(
                io, isOut, 'delay/on', binaryToBoolean, booleanToBinary
            ),
            time: {
                ...parameter(
                    io, isOut, 'delay/time', decimalToDelay, delayToDecimal
                ),
                minimum: DELAY_MINIMUM,
                maximum: DELAY_MAXIMUM,
            },
        },
    };
};
