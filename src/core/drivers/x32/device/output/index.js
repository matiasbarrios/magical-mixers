// Requirements
import { absentParameter } from '../../../../helpers/absent.js';
import { optionsForModel } from './options.js';
import { source } from './source.js';
import { tap } from './tap.js';
import { polarity } from './polarity.js';
import { volume } from './volume.js';


// Exported
export const output = ({
    read, get, set, model, subscribe,
}) => ({
    has: (c) => { c(true); },
    options: optionsForModel(model),
    name: absentParameter(),
    source: source({ read, get, set }),
    tap: tap({ read, get, set }),
    polarity: polarity({ read, get, set }),
    volume: volume({
        read, get, set, subscribe,
    }),
});
