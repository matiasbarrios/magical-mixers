// Requirements
import { name } from './name.js';
import { scope } from './scope.js';
import { active } from './active.js';
import { save } from './save.js';
import { erase } from './erase.js';
import { load } from './load.js';
import { options } from './options.js';


// Exported
export const scene = ({
    read, readFresh, get, set, setLocal, send,
}) => ({
    has: (c) => { c(true); },
    name: name({ read, setLocal, get, send }),
    scope: scope({
        read, readFresh, get, set,
    }),
    active: active({ read, get }),
    ...save({ setLocal, send }),
    ...erase({ setLocal, send }),
    ...load({ set }),
    options,
});
