// Requirements
import { busOsc, optionsForModel } from '../bus/options.js';
import { insertReach } from '../bus/insert.js';
import { fxGet } from './options.js';


// Constants
const nullOption = { id: null, type: 'Unassigned', number: '' };

// A bus's insert/sel counts 0 for off, then FX 1 left, FX 1 right, and so on to FX 8 right
const UNASSIGNED = 0;

const selFor = (fxId, sideIndex) => 1 + (fxGet(fxId).id * 2) + sideIndex;


// Internal
const selOsc = busId => `${busOsc(busId)}/insert/sel`;


const sideFeature = ({
    read, get, set, setBatch, buses,
}, sideIndex) => {
    const options = [nullOption, ...buses];

    const assignmentRead = (fxId) => {
        const sel = selFor(fxId, sideIndex);
        let res; // undefined until every bus has answered
        let isThereAnUndefined = false;
        buses.forEach((bus) => {
            const current = read(selOsc(bus.id));
            if (current === undefined) isThereAnUndefined = true;
            if (Number(current) === sel) res = bus.id;
        });
        if (res === undefined && !isThereAnUndefined) return null;
        return res;
    };

    const assignmentGet = (fxId, c) => {
        const answer = () => {
            const value = assignmentRead(fxId);
            if (value !== undefined) c(value);
        };
        const unlisten = buses.map(bus => get(selOsc(bus.id), answer));
        return () => { unlisten.forEach(u => u && u()); };
    };

    // Only one bus can hold a side of an FX, so moving it clears the bus that had it
    const assignmentSet = (fxId, newBusId) => {
        let alreadySet = false;
        let unlisten = null;
        const onGotten = (previousBusId) => {
            if (alreadySet) return;
            alreadySet = true;
            if (unlisten) unlisten();
            const writes = [];
            if (previousBusId !== null) {
                writes.push({ address: selOsc(previousBusId), value: UNASSIGNED });
            }
            if (newBusId !== null) {
                writes.push({ address: selOsc(newBusId), value: selFor(fxId, sideIndex) });
            }
            if (writes.length > 1 && setBatch) setBatch(writes);
            else writes.forEach(({ address, value }) => set(address, value));
        };
        unlisten = assignmentGet(fxId, onGotten);
    };

    return {
        has: (fxId, c) => { c(true); },
        read: assignmentRead,
        get: assignmentGet,
        set: assignmentSet,
        options: () => options,
        defaultOption: () => nullOption,
    };
};


// Exported
// There is no insert switch on this desk: an FX goes into insert mode by choosing INS as
// its source, which fx.source answers
export const insert = ({
    read, get, set, setBatch, model,
}) => {
    const buses = optionsForModel(model).filter(bus => insertReach.includes(bus.type));
    const context = {
        read, get, set, setBatch, buses,
    };
    return {
        has: (fxId, c) => { c(true); },
        on: {
            has: (fxId, c) => { c(false); },
            read: () => undefined,
            get: () => () => {},
            set: () => {},
        },
        left: sideFeature(context, 0),
        right: sideFeature(context, 1),
    };
};
