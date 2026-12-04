// Constants
const LIST_OSC = '/-prefs/show_control';

const CURRENT_OSC = '/-show/prepos/current';

// The desk numbers its lists in this order, and `current` from zero: it is the slot, which
// is the id on our side for all three.
const LISTS = ['cue', 'scene', 'snippet'];


// Internal
const positionRead = read => () => {
    const type = LISTS[Number(read(LIST_OSC))];
    const id = Number(read(CURRENT_OSC));
    if (!type || !Number.isInteger(id)) return undefined;
    return { type, id };
};


// Exported
// Where the operator stands at the desk, which is what its GO fires. It is not what was last
// loaded: nothing in the protocol says that.
export const position = ({ read, get }) => ({
    has: (c) => { c(true); },
    read: positionRead(read),
    get: (c) => {
        const answer = () => {
            const v = positionRead(read)();
            if (v !== undefined) c(v);
        };
        const offs = [get(LIST_OSC, answer), get(CURRENT_OSC, answer)];
        return () => offs.forEach(off => off && off());
    },
});
