// DCAs for the virtual X32: all eight in use, one per family, each in its family's color.
// One assignment integer per bus with a map (bit 0 is DCA 1). Every channel is on the Dca
// of its family, from addressesValuesChannels.js.
//
// Demo values, not a capture — see addressesValues.js.

// Requirements
import {
    channels, COLOR, DCA, ICON,
} from './addressesValuesChannels.js';
import { fader } from './wire.js';


// Constants
// First solo switch of the DCA run. The desk counts every bus before it.
const SOLO_FIRST = 73;

// Name, color, picture and level, by Dca number. The levels sit around unity, as they do
// once the show has been running for a while.
const LOOK = {
    [DCA.drums]: ['Drums', COLOR.red, ICON.kick, -1],
    [DCA.bass]: ['Bass', COLOR.yellow, ICON.electricBass, 0],
    [DCA.guitars]: ['Guitars', COLOR.green, ICON.lesPaul, -2],
    [DCA.keys]: ['Keys', COLOR.cyan, ICON.synthesizer, -3],
    [DCA.vocals]: ['Vocals', COLOR.white, ICON.maleVocal, 0],
    [DCA.strings]: ['Strings', COLOR.blueInverted, ICON.violin, -1],
    [DCA.winds]: ['Winds', COLOR.magentaInverted, ICON.saxophone, -2],
    [DCA.choir]: ['Choir', COLOR.whiteInverted, ICON.choir, -1],
};


// Internal
const pad = number => `${number}`.padStart(2, '0');


// Exported
export const dcaValues = () => {
    const values = {};

    for (let n = 1; n <= 8; n += 1) {
        const [name, color, icon, level] = LOOK[n];
        values[`/dca/${n}/on`] = 1;
        values[`/dca/${n}/fader`] = fader(level);
        values[`/dca/${n}/config/name`] = name;
        values[`/dca/${n}/config/color`] = color;
        values[`/dca/${n}/config/icon`] = icon;
        values[`/-stat/solosw/${pad(SOLO_FIRST + n - 1)}`] = 0;
    }

    const assign = (osc, bits = 0) => {
        values[`${osc}/grp/dca`] = bits;
    };

    channels.forEach(({ number, family }) => {
        assign(`/ch/${pad(number)}`, family ? 2 ** (family.dca - 1) : 0);
    });
    for (let n = 1; n <= 8; n += 1) assign(`/auxin/${pad(n)}`);
    for (let n = 1; n <= 8; n += 1) assign(`/fxrtn/${pad(n)}`);
    for (let n = 1; n <= 16; n += 1) assign(`/bus/${pad(n)}`);
    for (let n = 1; n <= 6; n += 1) assign(`/mtx/${pad(n)}`);
    assign('/main/st');
    assign('/main/m');

    return values;
};
