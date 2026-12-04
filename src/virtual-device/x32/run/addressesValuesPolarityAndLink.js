// Polarity and stereo link for the virtual X32: nothing inverted. What is stereo is linked:
// the overheads on channels 3-4, the choir on 31-32, the in-ear pair and the drum subgroup
// on buses 7-8 and 11-12, and Effect buses 1L/1R and 2L/2R for the reverb and the delay.
//
// Demo values, not a capture — see addressesValues.js.


// Internal
const pad = number => `${number}`.padStart(2, '0');

// Each list has one switch per odd and even pair
const linkLists = [
    { list: 'chlink', count: 32 },
    { list: 'auxlink', count: 8 },
    { list: 'fxlink', count: 8 },
    { list: 'buslink', count: 16 },
    { list: 'mtxlink', count: 6 },
];

const linkedPairs = [
    '/config/chlink/3-4', '/config/chlink/31-32', '/config/buslink/7-8', '/config/buslink/11-12',
    '/config/fxlink/1-2', '/config/fxlink/3-4',
];


// Exported
export const polarityAndLinkValues = () => {
    const values = {};

    for (let n = 1; n <= 32; n += 1) values[`/ch/${pad(n)}/preamp/invert`] = 0;
    for (let n = 1; n <= 8; n += 1) values[`/auxin/${pad(n)}/preamp/invert`] = 0;
    for (let n = 1; n <= 6; n += 1) values[`/mtx/${pad(n)}/preamp/invert`] = 0;

    linkLists.forEach(({ list, count }) => {
        for (let n = 1; n < count; n += 2) {
            const osc = `/config/${list}/${n}-${n + 1}`;
            values[osc] = linkedPairs.includes(osc) ? 1 : 0;
        }
    });

    return values;
};
