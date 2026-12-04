// Requirements
import {
    binaryToBoolean, decimalToHundredRange, hundredRangeToDecimal,
} from '../../../../../helpers/values.js';
import { ONE } from '../../shared.js';
import { busOsc } from '../options.js';
import { stereoLinkOsc } from '../stereoLink.js';
import { route } from './options.js';


// Constants
const PAN_MINIMUM = -100;

const PAN_MAXIMUM = 100;

const PAN_DEFAULT = 0;


// Internal
const toDecimal = v => hundredRangeToDecimal(v) * ONE;


// The source's place in the stereo main, which some sends follow instead of panning on
// their own
const sourcePanOsc = busIdFrom => `${busOsc(busIdFrom)}/mix/pan`;


// A numbered send keeps its pan on the odd half of the destination pair, where it governs
// both halves once the two are linked. The even half carries no pan of its own, and neither
// does a send into the mono main.
const ownOsc = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return null;
    if (r.kind === 'main') return `${r.osc}/pan`;
    if (r.kind === 'numbered' && r.pairHead) return `${r.osc}/pan`;
    return null;
};


const followOsc = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r || r.kind !== 'numbered' || !r.pairHead) return null;
    return `${r.osc}/panFollow`;
};


// Sending to the stereo main is panning the source itself; a numbered send does the same
// only while it is told to follow.
const isBusPanRead = read => (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return false;
    if (r.kind === 'main') return true;
    const follow = followOsc(busIdFrom, busIdTo);
    return !!follow && read(follow, binaryToBoolean) === true;
};


const osc = (read, busIdFrom, busIdTo) => {
    if (!ownOsc(busIdFrom, busIdTo)) return null;
    return isBusPanRead(read)(busIdFrom, busIdTo)
        ? sourcePanOsc(busIdFrom)
        : ownOsc(busIdFrom, busIdTo);
};


const panGet = (read, get) => (busIdFrom, busIdTo, callback) => {
    if (!ownOsc(busIdFrom, busIdTo)) return undefined;
    const follow = followOsc(busIdFrom, busIdTo);
    if (!follow) return get(ownOsc(busIdFrom, busIdTo), callback, decimalToHundredRange);
    // Which of the two pans answers depends on the follow switch, so the three move together
    const answer = () => callback(read(osc(read, busIdFrom, busIdTo), decimalToHundredRange));
    const removals = [
        get(ownOsc(busIdFrom, busIdTo), answer, decimalToHundredRange),
        get(sourcePanOsc(busIdFrom), answer, decimalToHundredRange),
        get(follow, answer, binaryToBoolean),
    ];
    return () => { removals.forEach(remove => remove()); };
};


const isBusPanGet = (read, get) => (busIdFrom, busIdTo, callback) => {
    const answer = () => callback(isBusPanRead(read)(busIdFrom, busIdTo));
    const follow = followOsc(busIdFrom, busIdTo);
    if (!follow) {
        answer();
        return undefined;
    }
    return get(follow, answer, binaryToBoolean);
};


// A numbered destination that is not linked is a mono bus, so the pan its send keeps does
// nothing until the pair is linked. The stereo main is always a pair.
const panHas = (read, get) => (busIdFrom, busIdTo, callback) => {
    if (!ownOsc(busIdFrom, busIdTo)) {
        callback(false);
        return undefined;
    }
    if (route(busIdFrom, busIdTo).kind !== 'numbered') {
        callback(true);
        return undefined;
    }
    const link = stereoLinkOsc(busIdTo);
    return get(link, () => callback(!!read(link)), binaryToBoolean);
};


// Exported
export const pan = ({ read, get, set }) => ({
    has: panHas(read, get),
    read: (busIdFrom, busIdTo) => read(osc(read, busIdFrom, busIdTo), decimalToHundredRange),
    get: panGet(read, get),
    set: (busIdFrom, busIdTo, v) => set(osc(read, busIdFrom, busIdTo), v, toDecimal),
    minimum: PAN_MINIMUM,
    maximum: PAN_MAXIMUM,
    defaultValue: PAN_DEFAULT,
    isBusPan: {
        has: panHas(read, get),
        read: isBusPanRead(read),
        get: isBusPanGet(read, get),
    },
});
