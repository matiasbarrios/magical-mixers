// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { busGet, busOrdinal } from './options.js';


// Constants
// Every type that pairs up keeps its switches in a list of its own under /config, one per
// odd and even pair. The mains have none: the stereo one is already a pair, and the mono
// one has nothing to pair with.
//
// The Effect buses pair 1L with 1R, which are the two halves of the same FX.
const listByType = {
    channel: 'chlink',
    auxin: 'auxlink',
    effect: 'fxlink',
    secondary: 'buslink',
    matrix: 'mtxlink',
};


// Internal
const isLeft = bus => busOrdinal(bus) % 2 === 1;

const osc = (busId) => {
    const bus = busGet(busId);
    const list = bus && listByType[bus.type];
    if (!list) return null;
    const first = isLeft(bus) ? busOrdinal(bus) : busOrdinal(bus) - 1;
    return `/config/${list}/${first}-${first + 1}`;
};


// Exported
// Both halves of a pair carry consecutive ids, in the same order as their ordinals
export const stereoLinkSide = busId => (isLeft(busGet(busId)) ? 'L' : 'R');


export const stereoLinkPair = busId => (isLeft(busGet(busId)) ? Number(busId) + 1 : Number(busId) - 1);


export const stereoLinkOsc = osc;


export const stereoLink = ({ read, get, set }) => ({
    has: (busId, c) => { c(osc(busId) !== null); },
    read: busId => read(osc(busId), binaryToBoolean),
    get: (busId, c) => get(osc(busId), c, binaryToBoolean),
    set: (busId, v) => set(osc(busId), v, booleanToBinary),
    side: stereoLinkSide,
    pair: stereoLinkPair,
});
