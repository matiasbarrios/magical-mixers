// Requirements
import { bitRead, bitWrite } from '../bits.js';
import { scopeGet, scopeOptions, snippetOsc } from './options.js';


// Internal
const osc = (snippetId, field) => `${snippetOsc(snippetId)}/${field}`;


// A snippet's maps say what it DOES affect: no inversion, unlike the scene safes.
const addressed = (snippetId, scopeId) => {
    if (snippetOsc(snippetId) === null) return null;
    const scope = scopeGet(scopeId);
    if (!scope) return null;
    return { address: osc(snippetId, scope.field), bit: scope.bit };
};


// Exported
export const scope = ({
    read, readFresh, get, set,
}) => ({
    has: (snippetId, c) => { c(snippetOsc(snippetId) !== null); },
    on: {
        has: (snippetId, scopeId, c) => { c(addressed(snippetId, scopeId) !== null); },
        read: (snippetId, scopeId) => {
            const at = addressed(snippetId, scopeId);
            return at && bitRead(at.bit)(read(at.address));
        },
        get: (snippetId, scopeId, c) => {
            const at = addressed(snippetId, scopeId);
            if (!at) return undefined;
            return get(at.address, v => c(bitRead(at.bit)(v)));
        },
        set: (snippetId, scopeId, v) => {
            const at = addressed(snippetId, scopeId);
            if (!at) return;
            set(at.address, v, bitWrite(at.bit, () => readFresh(at.address)));
        },
    },
    options: snippetId => (snippetOsc(snippetId) === null ? [] : scopeOptions),
});
