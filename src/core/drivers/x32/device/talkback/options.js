// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { optionsForModel } from '../bus/options.js';


// Constants
// Two independent paths. The desk addresses them by letter; the ids are ours.
const paths = [
    { id: 0, name: 'A' },
    { id: 1, name: 'B' },
];

const sourceOptions = [
    { id: 0, name: 'Internal' },
    { id: 1, name: 'External' },
];

// Eighteen bits, bit 0 being mix bus 1, then the two mains in the order the desk lists
// them: LR, then mono. The node prints bit 0 on the right.
const DESTINATION_TYPES = ['secondary', 'main'];

const DESTINATION_COUNT = 18;


// Exported
export { paths, sourceOptions, DESTINATION_COUNT };


export const pathGet = talkbackId => paths.find(p => p.id === Number(talkbackId));


export const pathOsc = (talkbackId) => {
    const path = pathGet(talkbackId);
    return path ? `/config/talk/${path.name}` : null;
};


// The buses the talkback can reach, in the order the bits are read
export const destinationsForModel = (model) => {
    const buses = optionsForModel(model);
    return DESTINATION_TYPES.flatMap(type => buses.filter(b => b.type === type));
};


export const destinationIndex = (model, busId) => destinationsForModel(model)
    .findIndex(b => b.id === Number(busId));


// One switch under a path's configuration, the shape `latch` and `dim` share
export const pathSwitchParameter = (read, get, set, suffix) => ({
    has: (talkbackId, c) => { c(pathOsc(talkbackId) !== null); },
    read: talkbackId => read(`${pathOsc(talkbackId)}/${suffix}`, binaryToBoolean),
    get: (talkbackId, c) => get(`${pathOsc(talkbackId)}/${suffix}`, c, binaryToBoolean),
    set: (talkbackId, v) => set(`${pathOsc(talkbackId)}/${suffix}`, v, booleanToBinary),
});
