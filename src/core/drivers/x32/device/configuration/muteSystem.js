// Requirements
import { switchSetting } from './setting.js';


// Exported
export const muteSystem = (io) => {
    const toggle = switchSetting(io);
    return {
        hardMutes: toggle('/-prefs/hardmute', 'Buses muted will remain muted even if unmuted through a group'),
        dcaGroups: toggle('/-prefs/dcamute', 'Muting DCA group mutes buses assigned to them'),
        invertMuteLeds: toggle('/-prefs/invertmutes', 'Invert the mute LEDs'),
    };
};
