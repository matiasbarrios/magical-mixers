// Requirements
import { selectSetting, switchSetting } from './setting.js';


// Exported
// What the desk calls General and View Preferences. Most of it changes only how the desk's
// own screen and surface behave, not the mix, and it is here because it is the desk's.
export const preferences = (io) => {
    const toggle = switchSetting(io);
    const select = selectSetting(io);
    return {
        sceneAdvance: toggle('/-prefs/scene_advance', 'Go moves to the next scene'),
        safeMainLevels: toggle('/-prefs/safe_masterlevels', 'Keep the main levels when a scene is loaded'),
        showControl: select('/-prefs/show_control', 'Show control works on', ['Cues', 'Scenes', 'Snippets']),
        // The desk writes {24h, 12h}, so on is the 12 hour clock.
        clock12h: toggle('/-prefs/clockmode', '12 hour clock'),
        confirmGeneral: toggle('/-prefs/confirm_general', 'Confirm general actions'),
        confirmOverwrite: toggle('/-prefs/confirm_overwrite', 'Confirm overwriting'),
        confirmSceneLoad: toggle('/-prefs/confirm_sceneload', 'Confirm loading a scene'),
        viewReturn: toggle('/-prefs/viewrtn', 'Return to the last view'),
        selectFollowsBank: toggle('/-prefs/selfollowsbank', 'Select follows the fader bank'),
        // The document prints this one as autosel42: the 42 is its footnote.
        autoSelect: toggle('/-prefs/autosel', 'Select the last fader touched'),
    };
};
