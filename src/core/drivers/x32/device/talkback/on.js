// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { paths, pathOsc } from './options.js';


// Internal
// The talk switch lives in the status tree, not under the configuration
const talkOsc = (talkbackId) => {
    const path = paths[Number(talkbackId)];
    return path ? `/-stat/talk/${path.name}` : null;
};


// Exported
// `latch` does not apply here: the switch stays where it is set.
export const on = ({ read, get, set }) => ({
    has: (talkbackId, c) => { c(pathOsc(talkbackId) !== null); },
    read: talkbackId => read(talkOsc(talkbackId), binaryToBoolean),
    get: (talkbackId, c) => get(talkOsc(talkbackId), c, binaryToBoolean),
    set: (talkbackId, v) => set(talkOsc(talkbackId), v, booleanToBinary),
});
