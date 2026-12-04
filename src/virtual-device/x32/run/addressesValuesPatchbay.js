// How the virtual X32 is wired: as it ships, its own connectors on its own slots, with the
// second input patch standing by on the card. The empty points are built.
//
// The second patch takes its first run from eight signal layer points carrying card
// returns, so the screen has both grains to show.
//
// Demo values, not a capture — see addressesValues.js.


// Constants
const EIGHTS = [1, 9, 17, 25];

const PORT_EIGHTS = [1, 9, 17, 25, 33, 41];

// Indexes into the lists the reference gives for each kind of point. Named because a bare
// number here is unreadable, and because the lists do not agree with each other.
const INPUT_RUN_LOCAL = 0;

const INPUT_RUN_CARD = 16;

const INPUT_RUN_CUSTOM = 20;

const AUX_RUN_CONNECTORS = 0;

const AUX_RUN_CARD_FOUR = 11;

const PORT_RUN_LOCAL = 0;

const PORT_RUN_OUTPUT = 20;

const OUT_RUN_OUTPUT = 20;

// In the signal layer the desk counts single connectors, not runs: one is off, and the
// card returns start after the local inputs and the two AES50 ports.
const SIGNAL_OFF = 0;

const SIGNAL_CARD_ONE = 129;

// One slot per channel and then one per aux in. It is what the desk reports rather than
// what it is told, so it follows the runs above: with the live patch on the local
// connectors, channel one is on the first preamp and the aux ins have none at all.
const HA_CHANNELS = 32;

const HA_AUX_INS = 8;

const NO_HEADAMP = -1;

const CUSTOM_IN_COUNT = 32;

const CUSTOM_OUT_COUNT = 48;

const CUSTOM_FROM_CARD = 8;


// Internal
const run = (prefix, firsts, size, value) => Object.fromEntries(firsts
    .map((first, i) => [
        `${prefix}/${first}-${first + size - 1}`,
        typeof value === 'function' ? value(i) : value,
    ]));


const headamps = () => Object.fromEntries(Array
    .from({ length: HA_CHANNELS + HA_AUX_INS }, (unused, i) => [
        `/-ha/${String(i).padStart(2, '0')}/index`,
        i < HA_CHANNELS ? i : NO_HEADAMP,
    ]));


const signals = (direction, count, value) => Object.fromEntries(Array
    .from({ length: count }, (unused, i) => [
        `/config/userrout/${direction}/${String(i + 1).padStart(2, '0')}`,
        value(i),
    ]));


// Exported
export const patchbayValues = () => ({
    // The live input patch: connectors one to thirty two onto slots one to thirty two
    ...run('/config/routing/IN', EIGHTS, 8, i => INPUT_RUN_LOCAL + i),
    '/config/routing/IN/AUX': AUX_RUN_CONNECTORS,

    // The patch kept beside it, listening to the card instead. Its first run goes through
    // the signal layer, the rest straight to the card.
    '/config/routing/PLAY/1-8': INPUT_RUN_CUSTOM,
    ...run('/config/routing/PLAY', EIGHTS.slice(1), 8, i => INPUT_RUN_CARD + 1 + i),
    '/config/routing/PLAY/AUX': AUX_RUN_CARD_FOUR,

    // Which of the two is feeding the desk. Off is the live one, where the desk ships.
    '/config/routing/routswitch': 0,

    // The first two runs down port A carry what the desk produces, which is how a stage
    // box gets fed. Nothing is plugged into port B.
    '/config/routing/AES50A/1-8': PORT_RUN_OUTPUT,
    '/config/routing/AES50A/9-16': PORT_RUN_OUTPUT + 1,
    ...run('/config/routing/AES50A', PORT_EIGHTS.slice(2), 8, PORT_RUN_LOCAL),
    ...run('/config/routing/AES50B', PORT_EIGHTS, 8, PORT_RUN_LOCAL),

    // The card records the thirty two inputs in order
    ...run('/config/routing/CARD', EIGHTS, 8, i => PORT_RUN_LOCAL + i),

    // The sixteen output jacks carry the sixteen outputs. The jacks alternate between two
    // lists, so the same index means a different quarter on every other run.
    '/config/routing/OUT/1-4': OUT_RUN_OUTPUT,
    '/config/routing/OUT/5-8': OUT_RUN_OUTPUT,
    '/config/routing/OUT/9-12': OUT_RUN_OUTPUT + 1,
    '/config/routing/OUT/13-16': OUT_RUN_OUTPUT + 1,

    // The signal layer. Eight card returns and the rest carrying nothing.
    ...signals('in', CUSTOM_IN_COUNT, i => (i < CUSTOM_FROM_CARD
        ? SIGNAL_CARD_ONE + i
        : SIGNAL_OFF)),
    ...signals('out', CUSTOM_OUT_COUNT, () => SIGNAL_OFF),

    // Which preamp ends up feeding each bus. A real desk works this out from the runs
    // above and reports it; this one is told, so it cannot confirm that the driver reads
    // it right — only that the driver asks at the address the desk answers on.
    ...headamps(),
});
