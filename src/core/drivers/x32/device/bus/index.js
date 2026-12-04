// Requirements
import { optionsForModel } from './options.js';
import { name } from './name.js';
import { mute } from './mute.js';
import { level } from './level.js';
import { source } from './source.js';
import { pan } from './pan.js';
import { to } from './to/index.js';
import { gate } from './gate.js';
import { compressor } from './compressor.js';
import { equalizer } from './equalizer.js';
import { insert } from './insert.js';
import { color } from './color.js';
import { icon } from './icon.js';
import { mg } from './mg.js';
import { dca } from './dca.js';
import { automix } from './automix.js';
import { polarity } from './polarity.js';
import { stereoLink } from './stereoLink.js';
import { lowCut } from './lowCut.js';
import { monitor } from './monitor.js';
import { rta } from './rta.js';
import { fx } from './fx.js';


// Exported
export const bus = ({
    read, readFresh, get, set, model, subscribe,
}) => ({
    has: (c) => { c(true); },
    options: optionsForModel(model),
    name: name({ read, get, set }),
    mute: mute({ read, get, set }),
    level: level({
        read, get, set, subscribe,
    }),
    source: source({
        read, get, set, subscribe,
    }),
    pan: pan({ read, get, set }),
    to: to({
        read, get, set, model, subscribe,
    }),
    gate: gate({
        read, get, set, subscribe,
    }),
    compressor: compressor({
        read, get, set, subscribe,
    }),
    equalizer: equalizer({
        read, get, set, subscribe,
    }),
    insert: insert({ read, get, set }),
    fx: fx(),
    // An FX inserted elsewhere still feeds its Effect buses, so none goes quiet
    disabled: {
        has: (busId, c) => { c(false); },
        read: () => undefined,
        get: () => () => {},
    },
    color: color({ read, get, set }),
    icon: icon({ read, get, set }),
    mg: mg({
        read, readFresh, get, set,
    }),
    dca: dca({
        read, readFresh, get, set,
    }),
    automix: automix({
        read, get, set, subscribe,
    }),
    polarity: polarity({ read, get, set }),
    stereoLink: stereoLink({ read, get, set }),
    lowCut: lowCut({ read, get, set }),
    monitor: monitor({ read, get, set }),
    rta: rta({
        read, get, set, subscribe,
    }),
});
