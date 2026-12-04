// Requirements
import { pathSwitchParameter } from './options.js';


// Exported
// The desk's own screen calls it out: latch switches the top panel buttons between
// latching and momentary.
export const latch = ({ read, get, set }) => pathSwitchParameter(read, get, set, 'latch');
