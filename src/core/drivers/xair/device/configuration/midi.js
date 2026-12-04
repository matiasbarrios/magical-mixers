// Constants
const osc = '/-prefs/midiconfig';

// Internal
const binaryRead = bitToRead => v => (Number
    .isInteger(v) ? v.toString(2).padStart(7, '0').charAt(bitToRead) === '1' : false);


const binarySet = (read, bitToChange) => (value) => {
    const current = read(osc);
    let res = '0000000'.split('');
    if (Number.isInteger(current)) {
        res = current.toString(2).padStart(7, '0').split('');
    }
    res[bitToChange] = value ? '1' : '0';
    return parseInt(res.join(''), 2);
};


// Exported
export const midi = ({ read, get, set }) => ({
    dinRx: {
        name: 'DIN Rx',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(6)),
        get: c => get(osc, v => c(binaryRead(6)(v))),
        set: v => set(osc, v, binarySet(read, 6)),
    },
    dinTx: {
        name: 'DIN Tx',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(5)),
        get: c => get(osc, v => c(binaryRead(5)(v))),
        set: v => set(osc, v, binarySet(read, 5)),
    },
    dinXOsc: {
        name: 'DIN X Osc',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(4)),
        get: c => get(osc, v => c(binaryRead(4)(v))),
        set: v => set(osc, v, binarySet(read, 4)),
    },
    usbRx: {
        name: 'USB Rx',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(3)),
        get: c => get(osc, v => c(binaryRead(3)(v))),
        set: v => set(osc, v, binarySet(read, 3)),
    },
    usbTx: {
        name: 'USB Tx',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(2)),
        get: c => get(osc, v => c(binaryRead(2)(v))),
        set: v => set(osc, v, binarySet(read, 2)),
    },
    usbOsc: {
        name: 'USB Osc',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(1)),
        get: c => get(osc, v => c(binaryRead(1)(v))),
        set: v => set(osc, v, binarySet(read, 1)),
    },
    usbPassThrough: {
        name: 'USB pass through',
        type: 'boolean',
        has: (c) => { c(true); },
        read: () => read(osc, binaryRead(0)),
        get: c => get(osc, v => c(binaryRead(0)(v))),
        set: v => set(osc, v, binarySet(read, 0)),
    },
});
