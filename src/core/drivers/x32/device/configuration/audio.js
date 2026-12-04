// Requirements
import { dbToDecimal, decimalToDb, DB_MINIMUM, DB_MAXIMUM } from '../bus/level.js';
import {
    logScale, numberSetting, selectSetting, switchSetting,
} from './setting.js';


// Constants
const FREQUENCY_MINIMUM = 20;

const FREQUENCY_MAXIMUM = 20000;

// The desk keeps 161 positions on its level curve and 121 on its frequency curve, unevenly
// spread, so these steps are what the screen offers rather than what the desk stores.
const LEVEL_STEP = 0.5;

const FREQUENCY_STEP = 1;

// Our bus ids, as bus/options.js lays them out
const SECONDARY_FIRST = 100;

const MAIN_STEREO = 200;

const MAIN_MONO = 201;

const MATRIX_FIRST = 300;

// In the order /config/osc/dest numbers them. Each one names its bus so a screen can draw
// it as one; the main's two sides are the stereo main with a side, as the Patchbay has them.
const OSCILLATOR_DESTINATIONS = [
    ...Array.from({ length: 16 }, (unused, i) => ({ name: `Bus ${i + 1}`, busId: SECONDARY_FIRST + i })),
    { name: 'Main L', busId: MAIN_STEREO, side: 'Left' },
    { name: 'Main R', busId: MAIN_STEREO, side: 'Right' },
    { name: 'Main LR', busId: MAIN_STEREO },
    { name: 'Main mono', busId: MAIN_MONO },
    ...Array.from({ length: 6 }, (unused, i) => ({ name: `Matrix ${i + 1}`, busId: MATRIX_FIRST + i })),
];


// Exported
export const audio = (io) => {
    const toggle = switchSetting(io);
    const select = selectSetting(io);
    const number = numberSetting(io);
    const frequency = (address, name) => number({
        address,
        name,
        minimum: FREQUENCY_MINIMUM,
        maximum: FREQUENCY_MAXIMUM,
        step: FREQUENCY_STEP,
        unit: 'Hz',
        ...logScale(FREQUENCY_MINIMUM, FREQUENCY_MAXIMUM),
    });
    return {
        clockRate: select('/-prefs/clockrate', 'Clock rate', ['48 kHz', '44.1 kHz']),
        clockSource: select('/-prefs/clocksource', 'Clock source', ['Internal', 'AES50 A', 'AES50 B', 'Card']),
        linkPreamps: toggle('/config/linkcfg/hadly', 'Link preamps and delay'),
        linkEqualizers: toggle('/config/linkcfg/eq', 'Link equalizers'),
        linkDynamics: toggle('/config/linkcfg/dyn', 'Link dynamics (gate, compressor)'),
        linkLevelsMute: toggle('/config/linkcfg/fdrmute', 'Link levels and muting'),
        monoMode: select('/config/mono/mode', 'Main mono mode', ['LR + mono', 'LCR']),
        monoLink: toggle('/config/mono/link', 'Main mono follows the main LR'),
        // The test signal generator. The desk's own screen puts it beside the talkback,
        // but none of it is talkback: it is a signal sent onto one bus.
        oscillatorOn: toggle('/-stat/osc/on', 'Oscillator'),
        oscillatorLevel: number({
            address: '/config/osc/level',
            name: 'Oscillator level',
            minimum: DB_MINIMUM,
            maximum: DB_MAXIMUM,
            step: LEVEL_STEP,
            unit: 'dB',
            toWire: dbToDecimal,
            toDomain: decimalToDb,
        }),
        oscillatorType: select('/config/osc/type', 'Oscillator signal', ['Sine', 'Pink noise', 'White noise']),
        oscillatorFrequency1: frequency('/config/osc/f1', 'Oscillator frequency 1'),
        oscillatorFrequency2: frequency('/config/osc/f2', 'Oscillator frequency 2'),
        oscillatorFrequency: select('/config/osc/fsel', 'Oscillator frequency in use', ['Frequency 1', 'Frequency 2']),
        oscillatorDestination: select('/config/osc/dest', 'Oscillator destination', OSCILLATOR_DESTINATIONS),
    };
};
