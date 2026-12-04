// Parameters the schema publishes that a family does not have: they answer, and the answer
// is no.
//
// Two kinds, because a driver answers only the branch the schema declares: `options` where
// none is declared is drift too.


// Internal
const answerFalse = (...args) => {
    const callback = args[args.length - 1];
    if (typeof callback === 'function') callback(false);
};


const answerNothing = (...args) => {
    const callback = args[args.length - 1];
    if (typeof callback === 'function') callback(undefined);
    return () => {};
};


const emptyArray = [];


// Exported
export const absentParameter = () => ({
    has: answerFalse,
    read: () => undefined,
    get: answerNothing,
    set: () => {},
});


// For a parameter the schema declares as a choice between options
export const absentOption = () => ({
    ...absentParameter(),
    options: () => emptyArray,
    defaultOption: () => undefined,
});


// For a meter, which the schema declares with nothing to read or set
export const absentMeter = () => ({
    has: answerFalse,
    get: answerNothing,
});
