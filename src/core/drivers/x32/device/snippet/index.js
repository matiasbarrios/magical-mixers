// Requirements
import { name } from './name.js';
import { scope } from './scope.js';
import { active } from './active.js';
import { save } from './save.js';
import { erase } from './erase.js';
import { load } from './load.js';
import { options } from './options.js';


// Exported
// A snippet is a scene with finer aim: the same hundred slots and the same commands, but
// its maps say what it reaches rather than what it leaves alone.
export const snippet = ({
    read, readFresh, get, set, setLocal, send,
}) => ({
    has: (c) => { c(true); },
    options,
    name: name({ read, setLocal, get, send }),
    scope: scope({
        read, readFresh, get, set,
    }),
    active: active({ read, get }),
    ...save({ setLocal, send }),
    ...erase({ setLocal, send }),
    ...load({ set }),
});
