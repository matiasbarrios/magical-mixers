// Constants
// Where it starts: the only gap known to work on the desks this has run on.
const PACE_START_MS = 5;

// Never faster than this. The loop can only learn from what it has already sent, so a
// floor is what stops one wrong reading from becoming a flood before the next one.
const PACE_MINIMUM_MS = 2;

// And never slower: a desk that needs a bigger gap is unusable anyway, and the ceiling
// keeps a loop gone wrong from taking the app down.
const PACE_MAXIMUM_MS = 15;

// A read with no answer by now counts as missed. Far longer than any answer seen on a
// LAN, so a slow answer is never mistaken for a lost one.
const ANSWER_TIMEOUT_MS = 600;

// How many reads a decision is made on. Fewer reacts sooner and swings more.
const READS_PER_DECISION = 24;

// The desk keeps up while recent answers stay within this multiple of its best. Above it, a
// queue is forming inside the desk: slowing answers are the early sign, stopping ones the
// late one.
const RTT_RISE_TOLERATED = 2;

// Across a switch the best round trip is near zero, so any multiple of it is met by a 1 ms
// answer. That is jitter, not a queue: a rise has to clear the multiple and this margin.
const RTT_RISE_MARGIN_MS = 3;

// Down a little at a time, up by a lot. The classic shape, and the right one here: being
// wrong towards slow costs a few milliseconds, being wrong towards fast costs the desk.
const PACE_EASE_MS = 0.25;
const PACE_BACK_OFF = 1.6;

// Loss means half a round unanswered: the desk is gone. Unimplemented paths are scattered
// through a screen and must not read as a flood that drives the pace to the floor.
const MISS_SHARE_SEVERE = 0.5;

// Best of the recent past only: kept for the session, one lucky sample at boot would be the
// baseline forever and the pace would creep up all night.
const BEST_RTT_WINDOW_MS = 15 * 1000;


// Internal
// Milliseconds are too coarse to measure a LAN with: a whole round trip fits inside one
// tick of Date.now(), so every sample reads as zero and there is nothing to compare.
const clockDefault = () => (
    typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()
);


const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) return sorted[middle];
    return (sorted[middle - 1] + sorted[middle]) / 2;
};


// Exported
// Finds the gap between reads a desk can take, by watching how it answers. Not congestion
// control: the only bottleneck is the desk's own input, and nobody publishes its capacity.
//
// The signal is round trip time rising above the best the desk has managed, which comes
// before loss. Loss is only a brake for a desk that drops without slowing down first.
//
// Reads are measured, never held back: the pace is what controls the rate.
export const fetchPacerNew = ({ clock = clockDefault } = {}) => {
    let paceMs = PACE_START_MS;
    let outstanding = new Map();
    let samples = [];
    let missed = 0;
    let bestRtt = null;
    let bestRttAt = 0;
    let lastRtt = null;

    const paceSet = (next) => {
        paceMs = Math.min(PACE_MAXIMUM_MS, Math.max(PACE_MINIMUM_MS, next));
    };

    const roundClear = () => {
        samples = [];
        missed = 0;
    };

    const decide = () => {
        const answered = samples.length;
        const total = answered + missed;
        if (total === 0) return;

        if (missed / total >= MISS_SHARE_SEVERE) {
            // Nothing left to measure, only something to back away from.
            paceSet(paceMs * PACE_BACK_OFF);
        } else if (answered > 0) {
            const recent = median(samples);
            const best = bestRtt === null ? recent : bestRtt;
            const rising = recent > best * RTT_RISE_TOLERATED
                && recent > best + RTT_RISE_MARGIN_MS;
            if (rising) paceSet(paceMs * PACE_BACK_OFF);
            else paceSet(paceMs - PACE_EASE_MS);
        }

        roundClear();
    };

    const decideIfRoundIsUp = () => {
        if (samples.length + missed < READS_PER_DECISION) return;
        decide();
    };

    // Reads are timed out when something else happens rather than on a timer of their own:
    // a timer per read would be thousands of them on a screen this size. Insertion order
    // is send order, and the list is never longer than one timeout's worth of reads.
    const sweep = (now) => {
        const cutoff = now - ANSWER_TIMEOUT_MS;
        const expired = [];
        outstanding.forEach((sentAt, address) => {
            if (sentAt <= cutoff) expired.push(address);
        });
        if (expired.length === 0) return;

        expired.forEach((address) => {
            outstanding.delete(address);
            missed += 1;
        });
        decideIfRoundIsUp();
    };

    return {
        paceMs() {
            return paceMs;
        },

        sent(address) {
            const now = clock();
            sweep(now);
            outstanding.set(address, now);
        },

        // Called for every inbound message. One that answers no read of ours is a push from
        // the desk, and says nothing about its pace.
        answered(address) {
            const now = clock();
            const sentAt = outstanding.get(address);
            sweep(now);
            if (sentAt === undefined) return;

            outstanding.delete(address);

            const rtt = Math.max(0, now - sentAt);
            lastRtt = rtt;
            if (bestRtt === null || rtt < bestRtt || now - bestRttAt > BEST_RTT_WINDOW_MS) {
                bestRtt = rtt;
                bestRttAt = now;
            }
            samples.push(rtt);
            decideIfRoundIsUp();
        },

        // A new socket, or a desk that went away and came back, is a different set of
        // conditions. What was learned about the old one is not worth carrying over.
        reset() {
            paceMs = PACE_START_MS;
            outstanding = new Map();
            bestRtt = null;
            bestRttAt = 0;
            lastRtt = null;
            roundClear();
        },

        // For looking at what the loop decided. A control loop nobody can see is a control
        // loop nobody can debug, and this one does its deciding at a venue, not here.
        state() {
            return {
                paceMs,
                bestRtt,
                lastRtt,
                outstanding: outstanding.size,
                samplesThisRound: samples.length,
                missedThisRound: missed,
            };
        },
    };
};
