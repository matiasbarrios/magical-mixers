// Requirements
import { dbAbsoluteMinimum } from '../../../../helpers/values.js';
import { meterGet } from '../meters.js';
import {
    busIsOfType, busMeterGet, busOsc, meterHas,
} from './options.js';


// Constants
const DB_MINIMUM = -90;

const DB_MAXIMUM = 10;

// The monitor's two halves lead bank 11
const MONITOR_BANK = 11;

const MONITOR_SIDES = [0, 1];


// Internal
// The monitor bus keeps its level directly under its root, not under a mix
const osc = (busId) => {
    const suffix = busIsOfType(busId, 'monitor') ? 'level' : 'mix/fader';
    return `${busOsc(busId)}/${suffix}`;
};


// The desk's fader law is piecewise linear over four segments. Confirm against hardware
// before trusting the edges.
const dbToDecimal = (v) => {
    if (v <= -90) return 0.0;
    if (v < -60) return (v + 90) / 480;
    if (v < -30) return (v + 70) / 160;
    if (v < -10) return (v + 50) / 80;
    if (v < 10) return (v + 30) / 40;
    return 1.0;
};


const decimalToDb = (v) => {
    if (v >= 0.5) return (v * 40.0) - 30.0;
    if (v >= 0.25) return (v * 80.0) - 50.0;
    if (v >= 0.0625) return (v * 160.0) - 70.0;
    if (v >= 0.0) return (v * 480.0) - 90.0;
    return DB_MINIMUM;
};


const onOsc = busId => `${busOsc(busId)}/mix/on`;


// Bank 6 measures after the fader only for the channel selected on the desk, whatever it is
// asked for, so this is the level ahead of the fader with the fader added.
const afterFaderGet = (read, get, subscribe) => (busId, c) => {
    const offs = [get(osc(busId), () => {}), get(onOsc(busId), () => {})];
    const offMeter = busMeterGet(subscribe, busId, m => m.levels, (levels) => {
        const fader = read(osc(busId));
        if (fader === undefined || fader === null) return;
        const muted = Number(read(onOsc(busId))) === 0;
        const after = levels.map(v => (muted
            ? dbAbsoluteMinimum
            : Math.min(v + decimalToDb(fader), 0)));
        c(after.length === 1 ? after[0] : after);
    });
    return () => {
        offs.forEach(off => off && off());
        offMeter();
    };
};


const postGet = (read, get, subscribe) => (busId, c) => {
    if (busIsOfType(busId, 'monitor')) {
        return meterGet(subscribe, MONITOR_BANK, v => MONITOR_SIDES.map(i => v[i]))(c);
    }
    return afterFaderGet(read, get, subscribe)(busId, c);
};


// Exported
export { dbToDecimal, decimalToDb, DB_MINIMUM, DB_MAXIMUM };


export const level = ({
    read, get, set, subscribe,
}) => ({
    has: (busId, c) => { c(!!busOsc(busId)); },
    read: busId => read(osc(busId), decimalToDb),
    get: (busId, c) => get(osc(busId), c, decimalToDb),
    set: (busId, v) => set(osc(busId), v, dbToDecimal),
    minimum: DB_MINIMUM,
    maximum: DB_MAXIMUM,
    // One value per bus, so the stereo main gives the louder of its halves
    pre: {
        has: (busId, c) => { c(meterHas(busId, 'levels')); },
        get: (busId, c) => busMeterGet(subscribe, busId, m => Math.max(...m.levels), c),
    },
    post: {
        has: (busId, c) => { c(meterHas(busId, 'levels') || busIsOfType(busId, 'monitor')); },
        get: postGet(read, get, subscribe),
    },
});
