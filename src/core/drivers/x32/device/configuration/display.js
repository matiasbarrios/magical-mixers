// Requirements
import { linearScale, numberSetting, switchSetting } from './setting.js';


// Constants
const UNIT = '%';


// Exported
// The lamp is typed `float` in the document rather than `linf` like the other three, but
// every float the desk sends goes 0 to 1 over its range, so it is scaled the same way.
export const display = (io) => {
    const number = numberSetting(io);
    const percent = ({
        address, name, minimum, maximum, step,
    }) => number({
        address, name, minimum, maximum, step, unit: UNIT, ...linearScale(minimum, maximum),
    });
    return {
        screenBrightness: percent({
            address: '/-prefs/bright', name: 'Screen brightness', minimum: 10, maximum: 100, step: 5,
        }),
        channelDisplayContrast: percent({
            address: '/-prefs/lcdcont', name: 'Channel display contrast', minimum: 0, maximum: 100, step: 2,
        }),
        ledBrightness: percent({
            address: '/-prefs/ledbright', name: 'LED brightness', minimum: 10, maximum: 100, step: 5,
        }),
        lamp: switchSetting(io)('/-prefs/lampon', 'Lamp'),
        lampBrightness: percent({
            address: '/-prefs/lamp', name: 'Lamp brightness', minimum: 10, maximum: 100, step: 10,
        }),
    };
};
