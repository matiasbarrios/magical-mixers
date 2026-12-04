// Requirements
import { DATASET, snippetGet } from './options.js';


// Exported
export const erase = ({ send }) => ({
    erase: (snippetId) => {
        if (!snippetGet(snippetId)) return;
        send('/delete', DATASET, Number(snippetId));
    },
});
