// Requirements
import capture from '../data.json' with { type: 'json' };
import { CAPTURED, demoValues } from './addressesValuesDemo.js';


// Constants
// Sixteen channels: the whole band, and three left unused, as an unused one looks. The
// drums reach the main through a stereo subgroup on buses 5-6.
const c = CAPTURED;

const LAYOUT = [
    c.kick, c.snare, c.ohLeft, c.ohRight, c.congas, c.tambourine, c.bass, c.guitar1,
    c.guitar2, c.synth, c.sax, c.vocal1, c.vocal2, c.unused14, c.unused15, c.unused16,
];


// Exported
export const addressesValues = demoValues(capture, { layout: LAYOUT, subgroup: true });
