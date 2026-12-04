// Requirements
import { scaleLinear, scaleLog } from '../../../../helpers/scale.js';
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { ONE } from '../shared.js';
import { bitRead, bitWrite } from '../bits.js';


// Internal
const always = (c) => { c(true); };


// Exported
// The kinds of setting the desk's preference tree is made of. Each one takes the desk's
// address and the name the screen shows; `has` is always true unless one is passed, which
// is how the card's settings follow the card in the slot.
export const switchSetting = ({ read, get, set }) => (address, name, has = always) => ({
    name,
    type: 'boolean',
    has,
    read: () => read(address, binaryToBoolean),
    get: c => get(address, c, binaryToBoolean),
    set: v => set(address, v, booleanToBinary),
});


export const selectSetting = ({ read, get, set }) => (address, name, names, has = always) => ({
    name,
    type: 'select',
    options: names.map((n, value) => (typeof n === 'string' ? { name: n, value } : { ...n, value })),
    has,
    read: () => read(address),
    get: c => get(address, c),
    set: v => set(address, v),
});


// One bit of a bitmap the desk keeps at one address. The whole integer is what travels,
// so a write puts the other bits back as they were.
export const bitSetting = ({
    read, readFresh, get, set,
}) => (address, index, name) => ({
    name,
    type: 'boolean',
    has: always,
    read: () => bitRead(index, false)(read(address)),
    get: c => get(address, v => c(bitRead(index, false)(v))),
    set: v => set(address, v, bitWrite(index, () => readFresh(address))),
});


// `toWire` maps the range onto the 0 to 1 the desk sends for every float, and `toDomain`
// brings it back.
export const numberSetting = ({ read, get, set }) => ({
    address, name, minimum, maximum, step, unit, toWire, toDomain,
}) => ({
    name,
    type: 'number',
    minimum,
    maximum,
    step,
    unit,
    has: always,
    read: () => read(address, toDomain),
    get: c => get(address, c, toDomain),
    set: v => set(address, v, toWire),
});


export const linearScale = (minimum, maximum) => {
    const scale = scaleLinear().domain([minimum, maximum]).range([0, ONE]);
    return { toWire: scale, toDomain: scale.invert };
};


export const logScale = (minimum, maximum) => {
    const scale = scaleLog().domain([minimum, maximum]).range([0, ONE]);
    return { toWire: scale, toDomain: scale.invert };
};
