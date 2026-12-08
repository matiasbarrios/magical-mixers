// Requirements
import { DATASET, snippetGet, snippetOsc } from './options.js';


// Exported
export const save = ({ setLocal, send }) => ({
    save: (snippetId, snippetName) => {
        if (!snippetGet(snippetId)) return;
        send('/save', DATASET, Number(snippetId), snippetName || '');
        setLocal(`${snippetOsc(snippetId)}/name`, snippetName || '');
        setLocal(`${snippetOsc(snippetId)}/hasdata`, 1);
    },
});
