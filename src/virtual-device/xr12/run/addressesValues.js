// Requirements
import capture from '../../x18/data.json' with { type: 'json' };
import { CAPTURED, demoValues } from '../../x18/run/addressesValuesDemo.js';


// Constants
// Twelve channels and four buses, so the band loses the tambourine and the drums go
// straight to the main: there is no bus left over for a subgroup. All four buses stay
// wedges.
const c = CAPTURED;

const LAYOUT = [
    c.kick, c.snare, c.ohLeft, c.ohRight, c.congas, c.bass, c.guitar1, c.guitar2, c.synth,
    c.sax, c.vocal1, c.vocal2,
];

const PREAMPS = 4;

// Inputs 5-12 are line inputs, trimmed at /headamp/17..24 on -12..+20 dB
const LINE_HEADAMP_FIRST = 17;

const LINE_HEADAMP_LAST = 24;

const LINE_TRIM_0DB = 0.375;


// Internal
const pad = number => `${number}`.padStart(2, '0');


// The X18 capture answers /headamp/05..16, which this desk does not have
const withLineHeadamps = (values) => {
    const result = { ...values };
    for (let headamp = PREAMPS + 1; headamp <= 16; headamp += 1) {
        delete result[`/headamp/${pad(headamp)}/gain`];
        delete result[`/headamp/${pad(headamp)}/phantom`];
    }
    for (let headamp = LINE_HEADAMP_FIRST; headamp <= LINE_HEADAMP_LAST; headamp += 1) {
        result[`/headamp/${pad(headamp)}/gain`] = LINE_TRIM_0DB;
    }
    return result;
};


// The line Bus plays the USB stick here, not the X18's Aux in
const withPlayback = values => ({ ...values, '/rtn/aux/config/name': 'Playback' });


// Exported
export const addressesValues = withPlayback(withLineHeadamps(demoValues(capture, { layout: LAYOUT })));
