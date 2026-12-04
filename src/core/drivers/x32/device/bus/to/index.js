// Requirements
import { on } from './on.js';
import { level } from './level.js';
import { pan } from './pan.js';
import { tap } from './tap.js';
import { meter } from './meter.js';
import { optionsForBus } from './options.js';


// Exported
export const to = ({
    read, get, set, model, subscribe,
}) => {
    const options = optionsForBus(model);
    return {
        has: (busId, c) => { c(options(busId).length > 0); },
        on: on({ read, get, set }),
        level: level({ read, get, set }),
        pan: pan({ read, get, set }),
        tap: tap({ read, get, set }),
        meter: meter({
            read, get, set, subscribe,
        }),
        options,
    };
};
