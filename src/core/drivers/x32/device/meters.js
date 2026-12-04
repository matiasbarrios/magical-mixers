// Requirements
import { dbAbsoluteMinimum } from '../../../helpers/values.js';


// Constants
// The desk forgets a subscription it has not heard about for ten seconds
const RENEWAL = 3 * 1000;

// Updates arrive every 50 ms times this factor
const TIME_FACTOR = 1;

// What each bank carries, in floats. Banks 15 and 16 pack two short integers into each one.
const BANK_SIZE = {
    '0': 70,
    '1': 96,
    '2': 49,
    '3': 22,
    '4': 82,
    '5': 27,
    '6': 4,
    '7': 16,
    '8': 6,
    '9': 32,
    '10': 32,
    '11': 5,
    '12': 4,
    '13': 48,
    '14': 80,
    '15': 50,
    '16': 48,
};

// The blob opens with the count of values, as a little endian integer of its own
const COUNT_BYTES = 4;

const FLOAT_BYTES = 4;

const SHORT_BYTES = 2;

// Bank 15 gives dB times 256; bank 16 gives a gain times 32767, and for automix the base 2
// logarithm of the gain times 256.
const RTA_SCALE = 256;

const GAIN_SCALE = 32767;

const AUTOMIX_SCALE = 256;

const DB_PER_OCTAVE = 20 * Math.log10(2);

// Bank 16 opens with the gains of 32 gates, 32 channel compressors, 16 secondary buses,
// 6 matrices and the two mains, and closes with automix on channels 1 to 8.
const BANK_16_GAINS = 88;

// Bank 4 opens with forty values that follow channels 1–32 and aux ins 1–8 through their
// Source, after the trim, not In 1–32 and Aux 1–8 as the reference says. Then Out 1–16,
// P16 1–16, Aux 1–6, AES/EBU 1–2 and the two monitor outputs, in that order.
const IN_OUT = {
    out: 40,
    p16: 56,
    aux: 72,
    aes: 78,
    monitor: 80,
};

const IN_OUT_BANK = 4;


// Internal
const blobFits = (buffer, bytes) => Buffer.isBuffer(buffer) && buffer.length >= COUNT_BYTES + bytes;


// The alias is the address the desk answers on, so two subscriptions to one bank with
// different arguments do not land on each other.
const aliasOf = (bank, argOne, argTwo) => ((argOne || argTwo)
    ? `/meters/${bank}/${argOne}/${argTwo}`
    : `/meters/${bank}`);


// A level the desk gives as linear, 1 being full scale, in dB. Silence floors at the
// absolute minimum rather than going to minus infinity.
const linearToDb = (v) => {
    if (!(v > 0)) return dbAbsoluteMinimum;
    return Math.max(20 * Math.log10(v), dbAbsoluteMinimum);
};


// Banks 0 to 14: little endian floats, each a linear level
const floatsRead = bank => (buffer) => {
    const count = BANK_SIZE[bank];
    if (!blobFits(buffer, count * FLOAT_BYTES)) return [];
    return Array.from({ length: count }, (unused, i) => {
        const v = buffer.readFloatLE(COUNT_BYTES + (i * FLOAT_BYTES));
        return linearToDb(v);
    });
};


// Bank 15, the RTA: one hundred short integers, dB times 256
const rtaRead = (buffer) => {
    const count = BANK_SIZE[15] * 2;
    if (!blobFits(buffer, count * SHORT_BYTES)) return [];
    return Array.from({ length: count }, (unused, i) => {
        const v = buffer.readInt16LE(COUNT_BYTES + (i * SHORT_BYTES));
        return v / RTA_SCALE;
    });
};


// Bank 16, all short integers, every one of them back in dB
const gainsRead = (buffer) => {
    const count = BANK_SIZE[16] * 2;
    if (!blobFits(buffer, count * SHORT_BYTES)) return [];
    return Array.from({ length: count }, (unused, i) => {
        const v = buffer.readInt16LE(COUNT_BYTES + (i * SHORT_BYTES));
        if (i < BANK_16_GAINS) return linearToDb(v / GAIN_SCALE);
        return (v / AUTOMIX_SCALE) * DB_PER_OCTAVE;
    });
};


// A subscription for one bank, through /batchsubscribe so the desk answers on an alias of
// our own and the renewal can name it.
const meterSubscription = (bank, { argOne = 0, argTwo = 0, onResponse } = {}) => {
    const alias = aliasOf(bank, argOne, argTwo);
    return {
        address: '/batchsubscribe',
        args: [alias, `/meters/${bank}`, argOne, argTwo, TIME_FACTOR],
        timeFactorAt: 4,
        addressToListenTo: alias,
        onResponse: onResponse || floatsRead(bank),
        renewal: RENEWAL,
        renew: { address: '/renew', args: [alias] },
        unsubscribe: { address: '/unsubscribe', args: [alias] },
    };
};


// Answers with what `pick` takes out of each update. An update too short to read, or with
// nothing for `pick`, is dropped rather than answered as silence.
const meterGet = (subscribe, bank, pick, options) => (callback) => {
    if (!subscribe) return () => {};
    const answer = (v) => {
        if (v !== undefined) callback(v);
    };
    const translate = values => (values.length ? pick(values) : undefined);
    return subscribe(meterSubscription(bank, options), answer, translate);
};


// One value of bank 4, in dB. The index may move between updates, so it is asked each
// time; while it answers null nothing is sent on.
const inOutGet = (subscribe, indexOf, callback) => {
    const pick = (v) => {
        const index = indexOf();
        return index === null || index === undefined ? undefined : v[index];
    };
    return meterGet(subscribe, IN_OUT_BANK, pick)(callback);
};


// Exported
export {
    BANK_SIZE, BANK_16_GAINS, IN_OUT,
    linearToDb, floatsRead, rtaRead, gainsRead,
    meterSubscription, meterGet, inOutGet,
};
