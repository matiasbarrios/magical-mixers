// Requirements
import {
    DB_MAXIMUM, DB_MINIMUM, dbToDecimal, decimalToDb,
} from '../bus/level.js';
import { meterGet } from '../meters.js';
import { dcaExists, dcaOsc } from './options.js';


// Constants
// Bank 5 is the surface's meters: sixteen strips, then eight group meters, then the mains.
// Its second argument picks the group meters, and 0 is the DCAs.
const SURFACE_BANK = 5;

const GROUP_FIRST = 16;

const GROUP_DCA = 0;


// Internal
const osc = dcaId => `${dcaOsc(dcaId)}/fader`;


const preGet = subscribe => (dcaId, c) => {
    const pick = v => v[GROUP_FIRST + Number(dcaId)];
    return meterGet(subscribe, SURFACE_BANK, pick, { argTwo: GROUP_DCA })(c);
};


// The desk gives one meter per DCA. After the fader is that meter with the fader added.
const postGet = (read, get, subscribe) => (dcaId, c) => {
    const offFader = get(osc(dcaId), () => {}, decimalToDb);
    const offMeter = preGet(subscribe)(dcaId, (pre) => {
        const fader = read(osc(dcaId));
        if (fader === undefined || fader === null) return;
        c(Math.min(pre + decimalToDb(fader), 0));
    });
    return () => {
        if (offFader) offFader();
        offMeter();
    };
};


// Exported
export const level = ({
    read, get, set, subscribe,
}) => ({
    has: (dcaId, c) => { c(dcaExists(dcaId)); },
    read: dcaId => read(osc(dcaId)),
    get: (dcaId, c) => get(osc(dcaId), c, decimalToDb),
    set: (dcaId, v) => set(osc(dcaId), v, dbToDecimal),
    minimum: DB_MINIMUM,
    maximum: DB_MAXIMUM,
    pre: {
        has: (dcaId, c) => { c(dcaExists(dcaId)); },
        get: preGet(subscribe),
    },
    post: {
        has: (dcaId, c) => { c(dcaExists(dcaId)); },
        get: postGet(read, get, subscribe),
    },
});
