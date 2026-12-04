// The eight FX of the virtual X32. As captured: FX 1 to 4 load the hall reverb fed from
// their insert, FX 5 to 8 the dual graphic EQ with no source address, every parameter at 0
// on the wire.
//
// The demo moves three off that, so each way an FX is used shows: FX 1 is the reverb fed
// by Mix 9, FX 2 a stereo delay fed by Mix 10, and FX 5 a graphic EQ inserted on the centre
// wedge, which is where a desk puts one to ring out the stage.
//
// Demo values, not a capture — see addressesValues.js.


// Constants
const HALL = 0;

const STEREO_DELAY = 10;

// Numbered within the 34 types FX 5 to 8 can load, where the dual graphic EQ comes first
const DUAL_GEQ = 0;

const INSERT = 0;

// The source counts the insert first, then Mix 1 to 16
const MIX_9 = 9;
const MIX_10 = 10;

// A bus's insert/sel counts off first, then the left and right of FX 1 to 8
const FX_5_LEFT = 9;

const PARAMETERS = 64;


// Exported
export const fxValues = () => {
    const values = {};

    for (let n = 1; n <= 8; n += 1) {
        values[`/fx/${n}/type`] = n <= 4 ? HALL : DUAL_GEQ;
        if (n <= 4) {
            values[`/fx/${n}/source/l`] = INSERT;
            values[`/fx/${n}/source/r`] = INSERT;
        }
        for (let p = 1; p <= PARAMETERS; p += 1) {
            values[`/fx/${n}/par/${`${p}`.padStart(2, '0')}`] = 0;
        }
    }

    values['/fx/1/source/l'] = MIX_9;
    values['/fx/1/source/r'] = MIX_9;
    values['/fx/2/type'] = STEREO_DELAY;
    values['/fx/2/source/l'] = MIX_10;
    values['/fx/2/source/r'] = MIX_10;
    values['/bus/01/insert/on'] = 1;
    values['/bus/01/insert/sel'] = FX_5_LEFT;

    return values;
};
