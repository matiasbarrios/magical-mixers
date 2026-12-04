// Internal
const no = (fxId, c) => { c(false); };

// Each FX here is fed by its Effect bus or, inserted, by the bus it sits on: there is no
// source to choose
const side = {
    has: no,
    read: () => undefined,
    get: (fxId, c) => { c(undefined); return () => {}; },
    set: () => {},
    options: () => [],
};


// Exported
export const source = {
    has: no,
    left: side,
    right: side,
};
