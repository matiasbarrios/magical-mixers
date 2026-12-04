// Requirements
import { customRoutingHas, pointOptionsFor } from './options.js';
import { source } from './source.js';
import { playback } from './playback.js';
import { patchInOut } from './patchInOut.js';
import { patchOutIn } from './patchOutIn.js';
import { patchOutInOutputs } from './patchOutInOutputs.js';


// Exported
// Where every connector on the desk is wired, as something the app can change rather than
// only report. A point is a place a signal arrives at or leaves from, and its source is
// what is wired to it.
//
// What a single bus listens to is the other half of the question and stays on the bus,
// under `bus.source`.
export const patchbay = ({
    read, get, set, model, firmware, subscribe,
}) => {
    const custom = customRoutingHas(firmware);
    return {
        has: (c) => { c(true); },
        options: pointOptionsFor(custom),
        source: source({
            read, get, set, custom,
        }),
        playback: playback({ read, get, set }),
        patchInOut: patchInOut({ read, get }),
        patchOutIn: {
            ...patchOutIn({
                read, get, set, subscribe,
            }),
            outputs: patchOutInOutputs({ read, get, model }),
        },
    };
};
