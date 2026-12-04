// What hangs off each AES50 port, as the desk reports it.
//
// One string per port: four characters naming the boxes in the chain, then six naming the
// preamp cards behind them. An empty string is a port with nothing connected. The preamp
// half is read by input/options.js; this file reads the boxes.


// Constants
const PORTS = ['A', 'B'];

const BOX_CHARACTERS = 4;

const NO_BOX = ' ';

// The reference lists the boxes by letter. It says 'A' to 'M' and then goes on to 'a'; the
// letters past 'M' are listed all the same, so they are kept.
const BOXES = {
    A: 'S16',
    B: 'X32C',
    C: 'X32',
    D: 'DL251',
    E: 'DL251HA',
    F: 'S16B',
    G: 'Z32',
    H: 'T8',
    I: 'X32P',
    J: 'X32RACK',
    K: 'X32CORE',
    L: 'M32',
    M: 'M32R',
    N: 'DL16',
    O: 'DL16B',
    P: 'SD16',
    Q: 'SD16B',
    R: 'SD8',
    S: 'SD8B',
    T: 'DL15X',
    U: 'DL15XHA',
    V: 'DL231',
    W: 'S32',
    X: 'S32B',
    Y: 'DL32',
    Z: 'DL32B',
    a: 'M32C',
};


// Exported
export { PORTS, BOX_CHARACTERS };


export const chainAddress = port => `/-stat/aes50/${port}`;


export const portGet = port => PORTS.includes(port);


// The boxes on this port, in the desk's order, or undefined while it has not said. An
// unknown letter is a newer box, and keeps its letter as a name.
export const boxesRead = (read, port) => {
    const chain = read(chainAddress(port));
    if (typeof chain !== 'string') return undefined;
    return [...chain.slice(0, BOX_CHARACTERS)]
        .filter(c => c !== NO_BOX)
        .map(c => BOXES[c] || c);
};


// One reading of a port's chain, shared by `connected` and `name`. A part is passed on only
// when it changed.
export const chainPartParameter = (read, get, of) => {
    const value = (port) => {
        if (!portGet(port)) return undefined;
        const boxes = boxesRead(read, port);
        return boxes === undefined ? undefined : of(boxes);
    };
    return {
        has: (port, c) => { c(portGet(port)); },
        read: value,
        get: (port, c) => {
            if (!portGet(port)) return () => {};
            let last;
            const answer = () => {
                const v = value(port);
                if (v === undefined || v === last) return;
                last = v;
                c(v);
            };
            const off = get(chainAddress(port), answer);
            answer();
            return off || (() => {});
        },
    };
};
