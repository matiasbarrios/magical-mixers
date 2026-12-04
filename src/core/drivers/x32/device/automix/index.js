// Requirements
import { absentParameter } from '../../../../helpers/absent.js';
import { options } from './options.js';
import { on } from './on.js';


// Exported
export const automix = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    options,
    on: on({ read, get, set }),
    lock: absentParameter(),
});
