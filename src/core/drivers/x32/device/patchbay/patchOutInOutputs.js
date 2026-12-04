// Requirements
import { optionsForModel } from '../output/options.js';
import { feedRead, patchOutInOfFeed, patchedAddresses } from '../output/source.js';
import { patchOutInExists } from './patchOutIn.js';


// Internal
const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);


// Exported
// Which Outputs a PatchOutIn ends up at: the other side of each Output's Source, worked out
// once over every Output, since the runs and Custom outs are few.
export const patchOutInOutputs = ({ read, get, model }) => {
    const outputs = optionsForModel(model).filter(o => o.feed !== 'own');
    const addresses = [...new Set(outputs
        .filter(o => o.feed === 'patchbay')
        .flatMap(o => patchedAddresses(o)))];

    // An empty list is an answer; undefined is not having heard from the mixer yet
    const reached = (patchOutInId) => {
        const id = Number(patchOutInId);
        const feeds = outputs.map(o => feedRead(read)(o.id));
        if (feeds.some(f => f === undefined)) return undefined;
        return outputs.filter((o, i) => patchOutInOfFeed(feeds[i]) === id).map(o => o.id);
    };

    return {
        has: (patchOutInId, c) => { c(patchOutInExists(patchOutInId)); },
        read: reached,
        get: (patchOutInId, c) => {
            let last = null;
            const answer = () => {
                const v = reached(patchOutInId);
                if (v === undefined || (last && sameList(last, v))) return;
                last = v;
                c(v);
            };
            const offs = addresses.map(address => get(address, answer));
            answer();
            return () => offs.forEach(off => off && off());
        },
    };
};
