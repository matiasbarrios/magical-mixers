// Requirements
import { DATASET, sceneGet } from './options.js';


// Exported
export const erase = ({ send }) => ({
    erase: (sceneId) => {
        if (!sceneGet(sceneId)) return;
        send('/delete', DATASET, Number(sceneId));
    },
});
