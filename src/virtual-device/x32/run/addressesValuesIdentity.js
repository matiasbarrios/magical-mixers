// Color and icon for the virtual X32, as the desk stores them: color 0 is off and icon 0 is
// the empty picture.
//
// The channels take theirs from their family, in addressesValuesChannels.js. Everything
// else follows what it carries: a subgroup the color of its family, the FX in blue, and
// what only feeds a speaker or a recorder in gray.

// Requirements
import { COLOR, ICON } from './addressesValuesChannels.js';


// Constants
const PICTURE = {
    talkA: 45,
    computer: 62,
    wedge: 63,
    mixBus: 71,
    matrix: 72,
};

// [color, icon] for each secondary bus
const BUS_LOOK = {
    '1': [COLOR.gray, PICTURE.wedge],
    '2': [COLOR.gray, PICTURE.wedge],
    '3': [COLOR.gray, PICTURE.wedge],
    '4': [COLOR.gray, PICTURE.wedge],
    '5': [COLOR.gray, PICTURE.wedge],
    '6': [COLOR.gray, PICTURE.wedge],
    '7': [COLOR.gray, PICTURE.mixBus],
    '8': [COLOR.gray, PICTURE.mixBus],
    '9': [COLOR.blue, 0],
    '10': [COLOR.blue, 0],
    '11': [COLOR.red, ICON.kick],
    '12': [COLOR.red, ICON.kick],
    '13': [COLOR.blueInverted, ICON.violin],
    '14': [COLOR.magentaInverted, ICON.clarinet],
    '15': [COLOR.magentaInverted, ICON.trumpet],
    '16': [COLOR.whiteInverted, ICON.choir],
};


// Internal
const pad = number => `${number}`.padStart(2, '0');


// Exported
export const identityValues = () => {
    const values = {};

    const put = (osc, color = 0, icon = 0) => {
        values[`${osc}/config/color`] = color;
        values[`${osc}/config/icon`] = icon;
    };

    for (let n = 1; n <= 8; n += 1) put(`/auxin/${pad(n)}`);
    put('/auxin/01', COLOR.green, PICTURE.computer);
    put('/auxin/02', COLOR.green, PICTURE.computer);
    put('/auxin/03', COLOR.red, PICTURE.talkA);

    // The Effect buses of the reverb and the delay, in the blue of the sends that feed them.
    // No picture: the FX one reads as the processor, not the bus.
    for (let n = 1; n <= 8; n += 1) put(`/fxrtn/${pad(n)}`, n <= 4 ? COLOR.blue : 0);
    for (let n = 1; n <= 16; n += 1) put(`/bus/${pad(n)}`, ...BUS_LOOK[n]);
    for (let n = 1; n <= 6; n += 1) put(`/mtx/${pad(n)}`, COLOR.gray, PICTURE.matrix);
    put('/main/st', COLOR.white, 0);
    put('/main/m', COLOR.white, 0);

    return values;
};
