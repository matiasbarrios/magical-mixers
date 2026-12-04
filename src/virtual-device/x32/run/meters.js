// Requirements
import { Buffer } from 'buffer';


// Constants
// How many values each bank carries. Banks 15 and 16 are short integers, two per float the
// protocol reference counts, so they simulate twice as many.
const BANK_VALUES = {
    '/meters/0': 70,
    '/meters/1': 96,
    '/meters/2': 49,
    '/meters/3': 22,
    '/meters/4': 82,
    '/meters/5': 27,
    '/meters/6': 4,
    '/meters/7': 16,
    '/meters/8': 6,
    '/meters/9': 32,
    '/meters/10': 32,
    '/meters/11': 5,
    '/meters/12': 4,
    '/meters/13': 48,
    '/meters/14': 80,
    '/meters/15': 100,
    '/meters/16': 96,
};

const RTA_BANK = '/meters/15';

const GAINS_BANK = '/meters/16';

// Bank 16 closes with eight automix gains
const GAINS = 88;

const COUNT_BYTES = 4;


// Internal
const dbToLinear = db => 10 ** (db / 20);


// The simulated values are levels in dB between -90 and 0. A gain cannot be above unity, so
// the gate and compressor gains of bank 16 read them as reduction from there.
const shortOf = (bank, i, db) => {
    if (bank === RTA_BANK) return Math.round(db * 256);
    if (i < GAINS) return Math.round(dbToLinear(db / 4) * 32767);
    return Math.round(Math.log2(dbToLinear(db / 4)) * 256);
};


// Exported
// This family subscribes through /batchsubscribe with an alias of the client's own, which is
// the address the answers go to and the name /renew and /unsubscribe use. /meters alone
// answers on the bank.
export const x32Meters = {
    request: (oscAddress, args) => {
        if (oscAddress === '/batchsubscribe') {
            if (args.length < 2) return null;
            return { reply: args[0].value, bank: args[1].value };
        }
        if (oscAddress === '/meters') return { reply: args[0].value, bank: args[0].value };
        return { reply: args[0].value };
    },
    size: bank => BANK_VALUES[bank],
    // A count, little endian, then the values: floats of linear level, or short integers in
    // banks 15 and 16
    payload: (bank, values) => {
        const shorts = bank === RTA_BANK || bank === GAINS_BANK;
        const width = shorts ? 2 : 4;
        const buffer = Buffer.alloc(COUNT_BYTES + (values.length * width));
        buffer.writeInt32LE(shorts ? values.length / 2 : values.length, 0);
        values.forEach((db, i) => {
            const at = COUNT_BYTES + (i * width);
            if (shorts) buffer.writeInt16LE(shortOf(bank, i, db), at);
            else buffer.writeFloatLE(dbToLinear(db), at);
        });
        return buffer;
    },
};
