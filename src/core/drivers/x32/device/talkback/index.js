// Requirements
import { enabled } from './enabled.js';
import { source } from './source.js';
import { on } from './on.js';
import { latch } from './latch.js';
import { dim } from './dim.js';
import { level } from './level.js';
import { to } from './to.js';
import { paths } from './options.js';


// Exported
export const talkback = ({
    read, readFresh, get, set, model,
}) => ({
    has: (c) => { c(true); },
    options: paths,
    enabled: enabled({ read, get, set }),
    source: source({ read, get, set }),
    on: on({ read, get, set }),
    latch: latch({ read, get, set }),
    dim: dim({ read, get, set }),
    level: level({ read, get, set }),
    to: to({
        read, readFresh, get, set, model,
    }),
});
