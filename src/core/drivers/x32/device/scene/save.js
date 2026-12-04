// Requirements
import { DATASET, sceneGet } from './options.js';


// Exported
// Saving takes the name and a note; the note is the desk's and we have nowhere to put one,
// so it goes empty rather than inventing text for it.
export const save = ({ send }) => ({
    save: (sceneId, sceneName) => {
        if (!sceneGet(sceneId)) return;
        send(
            '/save', DATASET, Number(sceneId), sceneName || '', ''
        );
    },
});
