// Requirements
import { absentParameter } from '../../../../helpers/absent.js';
import { optionsForModel } from './options.js';
import { source } from './source.js';
import { tap } from './tap.js';
import { volume } from './volume.js';


// Exported
export const output = ({
    read, get, set, subscribe, model,
}) => ({
    has: (c) => { c(true); },
    options: optionsForModel(model),
    name: absentParameter(),
    source: source({
        read, get, set, model,
    }),
    tap: tap({ read, get, set }),
    volume: volume({ subscribe }),
    polarity: absentParameter(),
});
