// Requirements
import { DATASET, snippetGet } from './options.js';


// Exported
export const save = ({ send }) => ({
    save: (snippetId, snippetName) => {
        if (!snippetGet(snippetId)) return;
        send('/save', DATASET, Number(snippetId), snippetName || '');
    },
});
