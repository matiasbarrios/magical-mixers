// Requirements
import { switchSetting } from './setting.js';


// Exported
// How the solo behaves, from the desk's Monitor screen. The rest of that screen belongs to
// the monitor bus; these four say how the solo switches act, not what the monitor plays.
export const monitor = (io) => {
    const toggle = switchSetting(io);
    return {
        soloExclusive: toggle('/config/solo/exclusive', 'Soloing a bus releases the previous solo'),
        soloFollowsSelect: toggle('/config/solo/followsel', 'Selecting a bus solos it'),
        selectFollowsSolo: toggle('/config/solo/followsolo', 'Soloing a bus selects it'),
        mainControlsMonitor: toggle('/config/solo/masterctrl', 'The main fader and mute control the monitor'),
    };
};
