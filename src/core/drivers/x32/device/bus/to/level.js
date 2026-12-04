// Requirements
import {
    DB_MINIMUM, DB_MAXIMUM, dbToDecimal, decimalToDb,
} from '../level.js';
import { monitorTapIsPostLevel, monitorTapOsc } from '../monitor.js';
import { route, sourceFaderOsc } from './options.js';
import { tapIsSameLevel, tapGet } from './tap.js';


// Internal
// The level the send carries of its own. A send taken at the source's own level still has
// one, but the desk pays it no attention, which is what isBusLevel is there to say.
const ownOsc = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return null;
    if (r.kind === 'main') return `${r.osc}/fader`;
    if (r.kind === 'mono') return `${r.osc}/mlevel`;
    if (r.kind === 'numbered') return `${r.osc}/level`;
    // The monitor bus has a level of its own, but sending to it does not
    return null;
};


const isMonitor = (busIdFrom, busIdTo) => route(busIdFrom, busIdTo)?.kind === 'monitor';


// A send into the monitor has a level only while its tap is AFL, and then it is the
// source's fader. Taken PFL, the fader does not reach the monitor.
const monitorLevelHas = (read, busIdFrom) => monitorTapIsPostLevel(read(monitorTapOsc(busIdFrom)));


const levelHas = (read, get) => (busIdFrom, busIdTo, c) => {
    if (!isMonitor(busIdFrom, busIdTo)) {
        c(ownOsc(busIdFrom, busIdTo) !== null);
        return undefined;
    }
    const tapOsc = monitorTapOsc(busIdFrom);
    if (!tapOsc) {
        c(false);
        return undefined;
    }
    return get(tapOsc, () => c(monitorLevelHas(read, busIdFrom)));
};


// The send to the stereo main is the source's fader: the desk gives it no second level.
const isBusLevelRead = read => (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return false;
    if (r.kind === 'main' || r.kind === 'monitor') return true;
    if (r.kind === 'numbered') return tapIsSameLevel(read, busIdFrom, busIdTo);
    return false;
};


const osc = (read, busIdFrom, busIdTo) => (isBusLevelRead(read)(busIdFrom, busIdTo)
    ? sourceFaderOsc(busIdFrom)
    : ownOsc(busIdFrom, busIdTo));


// Only a send into a secondary bus can change which level answers, and only through its tap
const followsTap = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    return !!r && r.kind === 'numbered' && r.grouped && r.pairHead;
};


const levelGet = (read, get) => (busIdFrom, busIdTo, callback) => {
    if (isMonitor(busIdFrom, busIdTo)) return get(sourceFaderOsc(busIdFrom), callback, decimalToDb);
    if (!ownOsc(busIdFrom, busIdTo)) return undefined;
    if (!followsTap(busIdFrom, busIdTo)) {
        return get(ownOsc(busIdFrom, busIdTo), callback, decimalToDb);
    }
    // Which of the two levels answers depends on the tap, so the three move together
    const answer = () => callback(read(osc(read, busIdFrom, busIdTo), decimalToDb));
    const removals = [
        get(ownOsc(busIdFrom, busIdTo), answer, decimalToDb),
        get(sourceFaderOsc(busIdFrom), answer, decimalToDb),
        tapGet(get, busIdFrom, busIdTo, answer),
    ];
    return () => { removals.forEach(remove => remove()); };
};


const isBusLevelGet = (read, get) => (busIdFrom, busIdTo, callback) => {
    const answer = () => callback(isBusLevelRead(read)(busIdFrom, busIdTo));
    if (!followsTap(busIdFrom, busIdTo)) {
        answer();
        return undefined;
    }
    return tapGet(get, busIdFrom, busIdTo, answer);
};


// Exported
export const level = ({ read, get, set }) => ({
    has: levelHas(read, get),
    read: (busIdFrom, busIdTo) => read(osc(read, busIdFrom, busIdTo), decimalToDb),
    get: levelGet(read, get),
    // A send leaves the mix by its switch on this desk, never by driving its level down, so
    // nothing has to guard the source's fader.
    set: (busIdFrom, busIdTo, v) => set(osc(read, busIdFrom, busIdTo), v, dbToDecimal),
    minimum: DB_MINIMUM,
    maximum: DB_MAXIMUM,
    isBusLevel: {
        has: levelHas(read, get),
        read: isBusLevelRead(read),
        get: isBusLevelGet(read, get),
    },
});
