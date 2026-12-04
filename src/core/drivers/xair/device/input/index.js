// Requirements
import { absentParameter } from '../../../../helpers/absent.js';
import { optionsForModel } from './options.js';
import { gain } from './gain.js';
import { phantom } from './phantom.js';


// Exported
export const input = ({
    read, get, set, subscribe, model,
}) => ({
    has: (c) => { c(true); },
    options: optionsForModel(model),
    name: absentParameter(),
    gain: gain({
        read, get, set, subscribe,
    }),
    phantom: phantom({ read, get, set }),
});
