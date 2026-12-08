// Requirements
import { DATASET, sceneGet, sceneOsc } from './options.js';


// Exported
export const erase = ({ setLocal, send }) => ({
    erase: (sceneId) => {
        if (!sceneGet(sceneId)) return;
        send('/delete', DATASET, Number(sceneId));
        setLocal(`${sceneOsc(sceneId)}/name`, '');
        setLocal(`${sceneOsc(sceneId)}/hasdata`, 0);
    },
});
