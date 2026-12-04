// Requirements
import { snippetGet } from './options.js';


// Constants
const GO_ADDRESS = '/-action/gosnippet';


// Exported
export const load = ({ set }) => ({
    load: (snippetId) => {
        if (!snippetGet(snippetId)) return;
        set(GO_ADDRESS, Number(snippetId));
    },
});
