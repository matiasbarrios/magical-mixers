// Requirements
import { pathSwitchParameter } from './options.js';


// Exported
// Dim drops the monitor outputs while somebody is talking, so the talkback mic does not
// feed back through them.
export const dim = ({ read, get, set }) => pathSwitchParameter(read, get, set, 'dim');
