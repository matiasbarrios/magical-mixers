// Requirements
import { DATASET, snippetGet, snippetOsc } from './options.js';


// Exported
export const erase = ({ setLocal, send }) => ({
    erase: (snippetId) => {
        if (!snippetGet(snippetId)) return;
        send('/delete', DATASET, Number(snippetId));
        setLocal(`${snippetOsc(snippetId)}/name`, '');
        setLocal(`${snippetOsc(snippetId)}/hasdata`, 0);
    },
});
