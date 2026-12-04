// The channels' low cut for the virtual X32, from each channel's own entry in
// addressesValuesChannels.js. The kick, the two basses, the timpani and the unused channels
// leave it off, at the desk's 20 Hz.
//
// Demo values, not a capture — see addressesValues.js.

// Requirements
import { channels, SLOPE_12 } from './addressesValuesChannels.js';
import { lowCutFrequency } from './wire.js';


// Constants
const LOWEST = 20;


// Internal
const pad = number => `${number}`.padStart(2, '0');


// Exported
export const lowCutValues = () => {
    const values = {};

    channels.forEach(({ number, lowCut }) => {
        const [cutoff, slope] = lowCut || [LOWEST, SLOPE_12];
        values[`/ch/${pad(number)}/preamp/hpon`] = lowCut ? 1 : 0;
        values[`/ch/${pad(number)}/preamp/hpf`] = lowCutFrequency(cutoff);
        values[`/ch/${pad(number)}/preamp/hpslope`] = slope;
    });

    return values;
};
