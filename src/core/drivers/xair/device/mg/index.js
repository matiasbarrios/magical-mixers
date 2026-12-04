// Requirements
import { absentOption, absentParameter } from '../../../../helpers/absent.js';
import { options } from './options.js';
import { mute } from './mute.js';


// Exported
export const mg = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    options,
    name: absentParameter(),
    icon: absentOption(),
    mute: mute({ read, get, set }),
});
