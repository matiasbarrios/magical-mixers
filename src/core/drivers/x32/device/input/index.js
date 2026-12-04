// Requirements
import { absentParameter } from '../../../../helpers/absent.js';
import { optionsForModel } from './options.js';
import { gain } from './gain/index.js';
import { phantom } from './phantom.js';


// Exported
export const input = ({
    read, get, set, model, subscribe,
}) => ({
    has: (c) => { c(true); },
    options: optionsForModel(model),
    // Assumed: the desk has no name of its own for an input, names live on the bus that
    // uses it. Not confirmed on a desk.
    name: absentParameter(),
    gain: gain({
        read, get, set, subscribe,
    }),
    phantom: phantom({ read, get, set }),
});
