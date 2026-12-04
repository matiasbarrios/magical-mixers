// Requirements
import { options as buses } from '../../bus/options.js';
import { beforeTrimGet, patchInOutRead, sourceOsc } from '../../bus/source.js';
import { patchInOut, patchInOutOptions } from '../../patchbay/patchInOut.js';


// Constants
const TAKER_TYPES = ['channel', 'auxin'];

const takers = buses.filter(b => TAKER_TYPES.includes(b.type));


// Internal
// The desk has no meter on an Input. It is read on the first bus whose Source the Patchbay
// brings it to, ahead of that bus's trim, and has no reading while no bus takes it.
const takerRead = (read, points) => (inputId) => {
    const taker = takers.find((bus) => {
        const patchInOutId = patchInOutRead(read)(bus.id);
        return patchInOutId !== null && points.input.read(patchInOutId) === Number(inputId);
    });
    return taker ? taker.id : null;
};


// A repatch or another Source on any bus can move the answer
const takerGet = (read, get, points) => (inputId, callback) => {
    const answer = () => callback(takerRead(read, points)(inputId));
    const offs = [
        ...patchInOutOptions.map(o => points.input.get(o.id, answer)),
        ...takers.map(bus => get(sourceOsc(bus.id), answer)),
    ];
    answer();
    return () => offs.forEach(off => off && off());
};


// Exported
export const post = ({ read, get, subscribe }) => {
    const points = patchInOut({ read, get });
    const takerOf = takerGet(read, get, points);
    const beforeTrim = beforeTrimGet(read, get, subscribe);
    return {
        has: (inputId, c) => takerOf(inputId, taker => c(taker !== null)),
        get: (inputId, c) => {
            let taker;
            let offMeter = () => {};
            const offTaker = takerOf(inputId, (next) => {
                if (next === taker) return;
                taker = next;
                offMeter();
                offMeter = next === null ? () => {} : beforeTrim(next, c);
            });
            return () => {
                offTaker();
                offMeter();
            };
        },
    };
};
