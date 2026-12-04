// The desk keeps a run of switches as one integer, bit 0 first: it prints 1 as
// `%00000001`. Writing one switch is the whole number back with that bit moved, so the
// current value has to come from the desk this session: an old or missing one would clear
// every other switch. Without it nothing is written.


// Exported
// `missing` is what a switch reads as before the desk has sent the number
export const bitRead = (index, missing) => (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return missing;
    return ((n >> index) & 1) === 1;
};


export const bitWrite = (index, readCurrent) => (value) => {
    const current = readCurrent();
    if (current === undefined || current === null) return undefined;
    const n = Number(current);
    if (!Number.isFinite(n)) return undefined;
    return value ? n | (1 << index) : n & ~(1 << index);
};
