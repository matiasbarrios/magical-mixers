// Requirements
import {
    indexForSourceId, pointGet, pointOsc, sourceDefaultFor, sourceIdForIndex, sourceOptionsFor,
} from './options.js';


// Internal
// Translated here, on the way out of the cache, never on the way in: the controller caches
// what we write exactly as it went on the wire, so a value translated on the way in would
// read back raw until the desk echoes it. Our indexes and the desk's look alike, hence the
// offsets in options.js.
const sourceRead = read => (pointId) => {
    const address = pointOsc(pointId);
    if (!address) return undefined;
    return sourceIdForIndex(pointId, read(address));
};


// Exported
export const source = ({
    read, get, set, custom,
}) => ({
    has: (pointId, c) => {
        const point = pointGet(pointId);
        c(!!point && (custom || point.type !== 'custom'));
    },
    read: sourceRead(read),
    get: (pointId, c) => get(pointOsc(pointId), () => c(sourceRead(read)(pointId))),
    // A source this point does not offer is not written: one from the wrong list arrives
    // here as nothing, not as a number that means something else.
    set: (pointId, sourceId) => {
        const index = indexForSourceId(pointId, sourceId);
        if (index === undefined) return;
        if (!sourceOptionsFor(pointId, custom).some(o => o.id === Number(sourceId))) return;
        set(pointOsc(pointId), index);
    },
    options: pointId => sourceOptionsFor(pointId, custom),
    defaultOption: sourceDefaultFor,
});
