// Requirements
import { INPUT_BASE, options as inputOptions } from '../input/options.js';
import { pointGet } from '../patchbay/options.js';
import { CUSTOM_RANGES, customInputId, valueOf } from '../patchbay/patchInOut.js';
import { patchOutInOptions } from '../patchbay/patchOutIn.js';
import { signalChooser } from '../signalChooser.js';
import { isOwn, outputGet, outputOwnOsc } from './options.js';


// Constants
// What a run of the Patchbay can reach an Output with, in the mixer's order, and where
// each run starts. Eight wide runs start every eight; four wide ones start on 1 or 5 of
// every eight, which is what tells the two lists of the jacks apart.
const EIGHTS = [1, 9, 17, 25];

const PORT_EIGHTS = [1, 9, 17, 25, 33, 41];

const FIRSTS = {
    portRun: {
        local: EIGHTS, aes50A: PORT_EIGHTS, aes50B: PORT_EIGHTS, card: EIGHTS,
        out: [1, 9], p16: [1, 9], auxMonitor: [1], auxInTalkback: [1],
        customOut: PORT_EIGHTS, customIn: EIGHTS,
    },
    outRunOdd: {
        local: EIGHTS, aes50A: PORT_EIGHTS, aes50B: PORT_EIGHTS, card: EIGHTS,
        out: [1, 9], p16: [1, 9], auxMonitor: [1], auxInTalkback: [1],
        customOut: PORT_EIGHTS, customIn: EIGHTS,
    },
    outRunEven: {
        local: [5, 13, 21, 29],
        aes50A: [5, 13, 21, 29, 37, 45],
        aes50B: [5, 13, 21, 29, 37, 45],
        card: [5, 13, 21, 29],
        out: [5, 13],
        p16: [5, 13],
        auxMonitor: [5],
        auxInTalkback: [5],
        customOut: [5, 13, 21, 29, 37, 45],
        customIn: [5, 13, 21, 29],
    },
};

const FAMILY_ORDER = [
    'local', 'aes50A', 'aes50B', 'card', 'out', 'p16', 'auxMonitor', 'auxInTalkback',
    'customOut', 'customIn',
];

const P16_FIRST = 100;

const AUX_FIRST = 200;

const AUX_COUNT = 6;

const CUSTOM_OUT_RANGES = [
    { first: 169, count: 16, patchOutInFirst: 0 },
    { first: 185, count: 16, patchOutInFirst: P16_FIRST },
    { first: 201, count: 6, patchOutInFirst: AUX_FIRST },
];

const MONITOR_LEFT = 207;

const TALKBACK_INTERNAL = 167;

// Our ids for what can reach an Output through the Patchbay, a range per kind
const FEED_BASE = { patchOutIn: 1000, input: 2000 };

const FEED_OFF = 3000;

const FEED_MONITOR = [3001, 3002];

const FEED_TALKBACK = [3003, 3004];

const SIDES = ['Left', 'Right'];


// Internal
const feedOptions = [
    { id: FEED_OFF, type: 'off', number: '' },
    ...patchOutInOptions.map(o => ({
        id: FEED_BASE.patchOutIn + o.id, type: 'patchOutIn', number: o.number, patchOutInId: o.id,
    })),
    ...inputOptions.map(o => ({
        id: FEED_BASE.input + o.id, type: 'input', number: o.number, inputId: o.id,
    })),
    ...FEED_MONITOR.map((id, i) => ({
        id, type: 'bus', busId: 500, side: SIDES[i],
    })),
    ...FEED_TALKBACK.map((id, i) => ({
        id, type: 'talkback', number: i ? 'external' : 'internal',
    })),
];


const patchOutInFeed = patchOutInId => FEED_BASE.patchOutIn + patchOutInId;

const inputFeed = inputId => (inputId === null ? null : FEED_BASE.input + inputId);


const customOutFeed = (read, index) => {
    const v = valueOf(read, `/config/userrout/out/${String(index + 1).padStart(2, '0')}`);
    if (v === undefined) return undefined;
    if (v === 0) return FEED_OFF;
    if (v === TALKBACK_INTERNAL || v === TALKBACK_INTERNAL + 1) {
        return FEED_TALKBACK[v - TALKBACK_INTERNAL];
    }
    if (v === MONITOR_LEFT || v === MONITOR_LEFT + 1) return FEED_MONITOR[v - MONITOR_LEFT];
    const out = CUSTOM_OUT_RANGES.find(r => v >= r.first && v < r.first + r.count);
    if (out) return patchOutInFeed(out.patchOutInFirst + v - out.first);
    const input = CUSTOM_RANGES.find(r => v >= r.first && v < r.first + r.count);
    return input ? inputFeed(INPUT_BASE[input.family] + v - input.first) : null;
};


const elementFeed = (read, family, k) => {
    if (family === 'local') return inputFeed(INPUT_BASE.local + k);
    if (family === 'aes50A') return inputFeed(INPUT_BASE.aes50A + k);
    if (family === 'aes50B') return inputFeed(INPUT_BASE.aes50B + k);
    if (family === 'card') return inputFeed(INPUT_BASE.card + k);
    if (family === 'out') return patchOutInFeed(k);
    if (family === 'p16') return patchOutInFeed(P16_FIRST + k);
    if (family === 'auxMonitor') {
        return k < AUX_COUNT ? patchOutInFeed(AUX_FIRST + k) : FEED_MONITOR[k - AUX_COUNT];
    }
    if (family === 'auxInTalkback') {
        return k < AUX_COUNT ? inputFeed(INPUT_BASE.auxIn + k) : FEED_TALKBACK[k - AUX_COUNT];
    }
    if (family === 'customOut') return customOutFeed(read, k);
    if (family === 'customIn') {
        const inputId = customInputId(read, k);
        return inputId === undefined ? undefined : inputFeed(inputId);
    }
    return null;
};


// The run's value names a family and which of its runs; the Output's place in its own run
// says which element of that run reaches it.
const patchedFeed = (read, output) => {
    const point = pointGet(output.pointId);
    const v = valueOf(read, point.osc);
    if (v === undefined) return undefined;
    const firsts = FIRSTS[point.sources];
    let rest = v;
    const family = FAMILY_ORDER.find((f) => {
        if (rest < firsts[f].length) return true;
        rest -= firsts[f].length;
        return false;
    });
    if (!family) return null;
    return elementFeed(read, family, firsts[family][rest] - 1 + output.position);
};


// Every address a patched Output's feed can move with: its run, and each Custom in and out
// its run could be pointing at.
const patchedAddresses = (output) => {
    const point = pointGet(output.pointId);
    const firsts = FIRSTS[point.sources];
    const at = first => first - 1 + output.position;
    const customOut = firsts.customOut.map(f => `/config/userrout/out/${String(at(f) + 1).padStart(2, '0')}`);
    const customIn = firsts.customIn.map(f => `/config/userrout/in/${String(at(f) + 1).padStart(2, '0')}`);
    return [point.osc, ...customOut, ...customIn];
};


const feedRead = read => (outputId) => {
    const output = outputGet(outputId);
    if (!output) return undefined;
    if (output.feed === 'fixed') return patchOutInFeed(output.patchOutInId);
    if (output.feed === 'patchbay') return patchedFeed(read, output);
    return undefined;
};


const isFed = outputId => ['fixed', 'patchbay'].includes(outputGet(outputId)?.feed);


// The manual ships the recorder with Main L and R, which are 1 and 2 on the mixer's list.
// For AES/EBU it says nothing.
const ownDefault = (outputId) => {
    const output = outputGet(outputId);
    return output?.type === 'rec' ? Number(output.number) : undefined;
};


// Exported
export { feedOptions, feedRead, patchedAddresses };


// The PatchOutIn a feed names, or null when it names something else
export const patchOutInOfFeed = feedId => feedOptions
    .find(o => o.id === feedId && o.type === 'patchOutIn')?.patchOutInId ?? null;


// What feeds each Output. One that picks its signal itself (AES/EBU, Rec) can be changed
// here; the rest answer with what the Patchbay puts there, and their `set` does nothing.
export const source = ({ read, get, set }) => {
    const own = signalChooser({ read, get, set }, isOwn, outputOwnOsc, ownDefault);
    return {
        has: (outputId, c) => { c(isOwn(outputId) || isFed(outputId)); },
        read: outputId => (isOwn(outputId) ? own.source.read(outputId) : feedRead(read)(outputId)),
        get: (outputId, c) => {
            if (isOwn(outputId)) return own.source.get(outputId, c);
            const output = outputGet(outputId);
            if (!output || !isFed(outputId)) return () => {};
            const answer = () => {
                const v = feedRead(read)(outputId);
                if (v !== undefined) c(v);
            };
            const addresses = output.feed === 'patchbay' ? patchedAddresses(output) : [];
            const offs = addresses.map(address => get(address, answer));
            answer();
            return () => offs.forEach(off => off && off());
        },
        set: (outputId, value) => {
            if (isOwn(outputId)) own.source.set(outputId, value);
        },
        options: (outputId) => {
            if (isOwn(outputId)) return own.source.options(outputId);
            return isFed(outputId) ? feedOptions : [];
        },
        defaultOption: outputId => (isOwn(outputId) ? own.source.defaultOption(outputId) : undefined),
    };
};
