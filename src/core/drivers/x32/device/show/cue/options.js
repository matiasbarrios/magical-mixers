// Constants
// The desk addresses five hundred slots but can only go to the first hundred, and both
// the manual and the protocol text say a show holds a hundred cues. The hundred that can
// be reached are the hundred that exist for us.
const CUE_COUNT = 100;

// A cue's number carries three parts, so a show can be written 1, 1.2, 1.2.3. The desk
// packs them into one integer — 103.2.7 is stored as 10327 — and that packing never
// leaves this file: everywhere else the number is the text an operator reads.
const MAJOR = 100;

const MINOR_MAXIMUM = 9;

// The top of the range is a whole number with nothing under it
const MAJOR_MAXIMUM = 500;

// A slot whose number is zero holds no cue: the desk numbers from 1.0.0, and there is no
// `hasdata` here the way there is for a scene.
const EMPTY = 0;

// What the desk stores for "no scene" and "no snippet". Zero cannot mean it: scene zero
// always exists.
export const NONE = -1;


// Exported
export const options = Array.from({ length: CUE_COUNT }, (unused, i) => ({
    id: i,
    number: `${i}`,
}));


export const cueGet = cueId => options.find(o => o.id === Number(cueId));


export const cueOsc = (cueId) => {
    const cue = cueGet(cueId);
    if (!cue) return null;
    return `/-show/showfile/cue/${cue.number.padStart(3, '0')}`;
};


export const orderFromDesk = (value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return undefined;
    return `${Math.floor(n / MAJOR)}.${Math.floor(n / 10) % 10}.${n % 10}`;
};


export const orderToDesk = (text) => {
    const parts = `${text ?? ''}`.split('.');
    if (parts.length !== 3) return undefined;
    const [major, middle, minor] = parts.map(p => (/^\d+$/.test(p) ? Number(p) : NaN));
    if (![major, middle, minor].every(Number.isInteger)) return undefined;
    if (major > MAJOR_MAXIMUM || middle > MINOR_MAXIMUM || minor > MINOR_MAXIMUM) return undefined;
    if (major === MAJOR_MAXIMUM && (middle || minor)) return undefined;
    return (major * MAJOR) + (middle * 10) + minor;
};


export const orderIsEmpty = value => Number(value) === EMPTY;


export const orderEmpty = EMPTY;
