// Requirements
import { bitRead, bitWrite } from '../bits.js';
import { pathOsc, destinationsForModel, destinationIndex } from './options.js';


// Internal
// The destination map arrives as one number, one bit per destination
const destinationOsc = talkbackId => `${pathOsc(talkbackId)}/destmap`;


// Exported
export const to = ({
    read, readFresh, get, set, model,
}) => {
    const destinations = destinationsForModel(model);

    const destinationBit = (talkbackId, busId) => {
        if (pathOsc(talkbackId) === null) return -1;
        return destinationIndex(model, busId);
    };

    return {
        has: (talkbackId, c) => { c(pathOsc(talkbackId) !== null); },
        on: {
            has: (talkbackId, busId, c) => { c(destinationBit(talkbackId, busId) >= 0); },
            read: (talkbackId, busId) => {
                const bit = destinationBit(talkbackId, busId);
                return bitRead(bit)(read(destinationOsc(talkbackId)));
            },
            get: (talkbackId, busId, c) => {
                const bit = destinationBit(talkbackId, busId);
                return get(destinationOsc(talkbackId), v => c(bitRead(bit)(v)));
            },
            set: (talkbackId, busId, v) => {
                const address = destinationOsc(talkbackId);
                const bit = destinationBit(talkbackId, busId);
                set(address, v, bitWrite(bit, () => readFresh(address)));
            },
        },
        options: talkbackId => (pathOsc(talkbackId) === null ? [] : destinations),
    };
};
