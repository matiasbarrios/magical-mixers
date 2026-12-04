// Automix for the virtual X32: group X on, group Y off, no channel in either, every weight
// at 0 dB. All 32 channels keep the two addresses, though the desk only acts on the first
// eight.
//
// Demo values, not a capture — see addressesValues.js.


// Internal
const pad = number => `${number}`.padStart(2, '0');

// 0 dB on the −12…+12 dB scale
const WEIGHT_CENTER = 0.5;


// Exported
export const automixValues = () => {
    const values = {
        '/config/amixenable/X': 1,
        '/config/amixenable/Y': 0,
    };

    for (let n = 1; n <= 32; n += 1) {
        values[`/ch/${pad(n)}/automix/group`] = 0;
        values[`/ch/${pad(n)}/automix/weight`] = WEIGHT_CENTER;
    }

    return values;
};
