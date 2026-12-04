// Mute groups for the virtual X32: six released buttons, and one assignment integer per bus
// with a map (bit 0 is group 1). Group 1 is the drums, 2 the band, 3 the orchestra, 4 the
// voices and 5 the reverb and delay returns; 6 is spare. A channel is on every group its
// family names in addressesValuesChannels.js.
//
// Demo values, not a capture — see addressesValues.js.

// Requirements
import { channels, MUTE_GROUP } from './addressesValuesChannels.js';


// Constants
// The Effect buses the reverb and the delay come back on
const EFFECT_RETURNS_USED = 4;


// Internal
const pad = number => `${number}`.padStart(2, '0');

const bitsOf = groups => groups.reduce((bits, group) => bits | (2 ** (MUTE_GROUP[group] - 1)), 0);


// Exported
export const muteValues = () => {
    const values = {};

    for (let n = 1; n <= 6; n += 1) values[`/config/mute/${n}`] = 0;

    const assign = (osc, bits = 0) => {
        values[`${osc}/grp/mute`] = bits;
    };

    channels.forEach(({ number, family }) => {
        assign(`/ch/${pad(number)}`, family ? bitsOf(family.mute) : 0);
    });
    for (let n = 1; n <= 8; n += 1) assign(`/auxin/${pad(n)}`);
    for (let n = 1; n <= 8; n += 1) {
        assign(`/fxrtn/${pad(n)}`, n <= EFFECT_RETURNS_USED ? bitsOf(['fx']) : 0);
    }
    for (let n = 1; n <= 16; n += 1) assign(`/bus/${pad(n)}`);
    for (let n = 1; n <= 6; n += 1) assign(`/mtx/${pad(n)}`);
    assign('/main/st');
    assign('/main/m');

    return values;
};
