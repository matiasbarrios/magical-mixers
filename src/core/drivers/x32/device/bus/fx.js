// Requirements
import { options as fxOptions } from '../fx/options.js';
import { busGet, busIsOfType, busOrdinal } from './options.js';


// Internal
const fxHas = busId => busIsOfType(busId, 'effect');

// 1L and 1R are the two halves of FX 1, and so on to 4R
const fxIdOf = busId => (fxHas(busId) ? Math.floor((busOrdinal(busGet(busId)) - 1) / 2) : undefined);

const no = (busId, c) => { c(false); };

// This desk has no send level or switch on the way into an FX: what feeds it is its source
const absent = {
    has: no,
    read: () => undefined,
    get: () => () => {},
    set: () => {},
};


// Exported
export { fxIdOf };


export const fx = () => ({
    has: (busId, c) => { c(fxHas(busId)); },
    id: {
        has: (busId, c) => { c(fxHas(busId)); },
        read: fxIdOf,
        get: (busId, c) => {
            const fxId = fxIdOf(busId);
            if (fxId !== undefined) c(fxId);
            return () => {};
        },
        set: () => {},
        options: busId => (fxHas(busId) ? [fxOptions[fxIdOf(busId)]] : []),
    },
    on: absent,
    gain: {
        ...absent,
        minimum: 0,
        maximum: 0,
    },
});
