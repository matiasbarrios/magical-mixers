// Requirements
import { nodePlatform } from '../platforms/index.js';
import { x18Run as x18DeskRun, x18Stop } from './x18/run/index.js';
import { xr12Run as xr12DeskRun, xr12Stop } from './xr12/run/index.js';
import { x32Run as x32DeskRun, x32Stop } from './x32/run/index.js';


// Exported
export const x18Run = ({ ip, port, platform } = {}) => x18DeskRun({ ip, port, platform: platform || nodePlatform });


export const xr12Run = ({ ip, port, platform } = {}) => xr12DeskRun({ ip, port, platform: platform || nodePlatform });


export const x32Run = ({ ip, port, platform } = {}) => x32DeskRun({ ip, port, platform: platform || nodePlatform });


export { x18Stop, xr12Stop, x32Stop };
