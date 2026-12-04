// Requirements
import { sceneGet } from './options.js';


// Constants
const GO_ADDRESS = '/-action/goscene';


// Exported
// Going to a scene is what applies the safes. Loading with /load does the same, but Go is
// the button the desk puts under the operator's finger.
export const load = ({ set }) => ({
    load: (sceneId) => {
        if (!sceneGet(sceneId)) return;
        set(GO_ADDRESS, Number(sceneId));
    },
});
