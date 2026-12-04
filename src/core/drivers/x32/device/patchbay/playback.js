// Constants
const OSC = '/config/routing/routswitch';


// Internal
// The desk keeps two whole input patches and this picks which one is feeding it. Off is
// the live one, which is where the desk ships.
const toDesk = v => (v ? 1 : 0);

const fromDesk = v => (v === undefined || v === null ? undefined : Number(v) === 1);


// Exported
// Whether the second input patch is the one in use. With it pointing at the card, the desk
// goes from hearing the room to hearing a recording in one move.
//
// Only the input points come in two patches.
export const playback = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    read: () => fromDesk(read(OSC)),
    get: c => get(OSC, () => c(fromDesk(read(OSC)))),
    set: v => set(OSC, toDesk(v)),
});
