// Requirements
import { pad } from '../../../../../helpers/values.js';
import { meterGet } from '../../meters.js';
import { decimalToDb, level } from '../level.js';
import {
    busGet, busOrdinal, busOsc, optionsForModel, soloOsc,
} from '../options.js';


// Constants
// Which bus types reach each kind of destination. A source with no route carries no address
// for it, so these lists are the capability itself.
//
// An Effect bus sends like an aux input. Nothing sends into one: it hears its FX.
const sourcesToMain = ['channel', 'auxin', 'effect', 'secondary'];

const sourcesToMono = ['channel', 'auxin', 'effect', 'secondary'];

const sourcesToSecondary = ['channel', 'auxin', 'effect'];

const sourcesToMatrix = ['secondary', 'main'];


// Bank 0 carries every bus but the mains and the monitor in one update: channels, aux ins,
// Effect buses, secondary buses and matrices, in that order.
const SHARED_BANK = 0;

const SHARED_FIRST = {
    channel: 0,
    auxin: 32,
    effect: 40,
    secondary: 48,
    matrix: 64,
};


// Internal
// Every send hangs off the source, numbered by the destination
const sourceMixOsc = from => `${busOsc(from.id)}/mix`;

// Pan and tap sit on the odd destination of each pair and govern both halves. The desk keeps
// both whether or not the pair is linked. The pan only counts once it is (see to/pan.js);
// whether the tap waits for the link too is not confirmed on a desk.
const isPairHead = to => Number(to.number) % 2 === 1;


const sharedIndex = (busId) => {
    const bus = busGet(busId);
    if (!bus || !(bus.type in SHARED_FIRST)) return null;
    return SHARED_FIRST[bus.type] + busOrdinal(bus) - 1;
};


const faderOsc = busId => `${busOsc(busId)}/mix/fader`;


// Bank 0 is read as before the fader
const preGet = subscribe => (busId, c) => {
    const index = sharedIndex(busId);
    return meterGet(subscribe, SHARED_BANK, v => v[index])(c);
};


// After the fader is the same reading with the bus's fader added
const postGet = (read, get, subscribe) => (busId, c) => {
    const offFader = get(faderOsc(busId), () => {});
    const offMeter = preGet(subscribe)(busId, (pre) => {
        const fader = read(faderOsc(busId));
        if (fader === undefined || fader === null) return;
        c(Math.min(pre + decimalToDb(fader), 0));
    });
    return () => {
        if (offFader) offFader();
        offMeter();
    };
};


// Exported
// The one place that decides what a send between two buses is made of. Everything else
// reads this and never looks at bus types again.
export const route = (busIdFrom, busIdTo) => {
    const from = busGet(busIdFrom);
    const to = busGet(busIdTo);
    if (!from || !to) return null;

    if (to.type === 'monitor') {
        const osc = soloOsc(from.id);
        return osc && { kind: 'monitor', osc };
    }

    if (to.type === 'main') {
        if (to.stereo) {
            if (!sourcesToMain.includes(from.type)) return null;
            return { kind: 'main', osc: sourceMixOsc(from) };
        }
        if (!sourcesToMono.includes(from.type)) return null;
        return { kind: 'mono', osc: sourceMixOsc(from) };
    }

    // The two numbered destinations differ only in who may feed them and in whether the
    // send can be taken at the source's own level.
    const numbered = (sources, grouped) => {
        if (!sources.includes(from.type)) return null;
        return {
            kind: 'numbered',
            osc: `${sourceMixOsc(from)}/${pad(to.number)}`,
            pairHead: isPairHead(to),
            grouped,
        };
    };

    if (to.type === 'secondary') return numbered(sourcesToSecondary, true);
    if (to.type === 'matrix') return numbered(sourcesToMatrix, false);

    return null;
};


// The source's own fader, which some sends are taken at rather than at a level of their own
export const sourceFaderOsc = busIdFrom => `${busOsc(busIdFrom)}/mix/fader`;


export const routeHas = (busIdFrom, busIdTo) => route(busIdFrom, busIdTo) !== null;


// Levels for screens that show many buses at once; a bus's own page reads its strip. The
// mains and the monitor are not in bank 0, so they read their strip here too.
export const levelShared = ({
    read, get, set, subscribe,
}) => {
    const own = level({
        read, get, set, subscribe,
    });
    const pre = preGet(subscribe);
    const post = postGet(read, get, subscribe);
    return {
        pre: {
            get: (busId, c) => (sharedIndex(busId) === null
                ? own.pre.get(busId, c)
                : pre(busId, c)),
        },
        post: {
            get: (busId, c) => (sharedIndex(busId) === null
                ? own.post.get(busId, c)
                : post(busId, c)),
        },
    };
};


// The buses this one has a route to, in bus order, so it cannot drift from the routing
// table. The bus list is read once: a sends grid asks on every row.
export const optionsForBus = (model) => {
    const buses = optionsForModel(model);
    return busId => buses.filter(o => routeHas(busId, o.id));
};
