// Requirements
import { DB_MINIMUM, DB_MAXIMUM, dbToDecimal, decimalToDb } from '../bus/level.js';
import { pathOsc } from './options.js';


// Internal
const osc = talkbackId => `${pathOsc(talkbackId)}/level`;


// Exported
// A gain stage after the Talk Level knob on the desk's own panel
export const level = ({ read, get, set }) => ({
    has: (talkbackId, c) => { c(pathOsc(talkbackId) !== null); },
    read: talkbackId => read(osc(talkbackId), decimalToDb),
    get: (talkbackId, c) => get(osc(talkbackId), c, decimalToDb),
    set: (talkbackId, v) => set(osc(talkbackId), v, dbToDecimal),
    minimum: DB_MINIMUM,
    maximum: DB_MAXIMUM,
});
