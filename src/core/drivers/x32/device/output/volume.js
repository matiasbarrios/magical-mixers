// Requirements
import { IN_OUT, inOutGet, meterGet } from '../meters.js';
import { patchOutInVolumeIndex } from '../patchbay/patchOutIn.js';
import { outputGet } from './options.js';
import { feedOptions, source as outputSource } from './source.js';


// Constants
// Rec 1 and 2 are what the recorder takes in, the first two values of its bank
const RECORDER_BANK = 12;

const MONITOR_SIDES = ['Left', 'Right'];


// Internal
// An Output has no meter of its own on this desk. Where it carries a PatchOutIn, or the
// monitor, the routing bank measures that, which is what the connector puts out. An Input
// or the talkback patched straight to it has no such reading.
const indexOfFeed = (feedId) => {
    const feed = feedOptions.find(o => o.id === feedId);
    if (!feed) return null;
    if (feed.type === 'patchOutIn') return patchOutInVolumeIndex(feed.patchOutInId);
    if (feed.type === 'bus') return IN_OUT.monitor + MONITOR_SIDES.indexOf(feed.side);
    return null;
};


// Exported
export const volume = ({
    read, get, set, subscribe,
}) => {
    const fed = outputSource({ read, get, set });
    const indexOf = (outputId) => {
        const output = outputGet(outputId);
        if (output?.type === 'aes') return IN_OUT.aes + Number(output.number) - 1;
        return indexOfFeed(fed.read(outputId));
    };
    return {
        has: (outputId, c) => {
            const output = outputGet(outputId);
            if (!output) {
                c(false);
                return undefined;
            }
            if (output.type === 'aes' || output.type === 'rec') {
                c(true);
                return undefined;
            }
            return fed.get(outputId, () => c(indexOf(outputId) !== null));
        },
        get: (outputId, c) => {
            const output = outputGet(outputId);
            if (!output) return () => {};
            if (output.type === 'rec') {
                return meterGet(subscribe, RECORDER_BANK, v => v[Number(output.number) - 1])(c);
            }
            const offFeed = output.type === 'aes' ? null : fed.get(outputId, () => {});
            const offMeter = inOutGet(subscribe, () => indexOf(outputId), c);
            return () => {
                if (offFeed) offFeed();
                offMeter();
            };
        },
    };
};
