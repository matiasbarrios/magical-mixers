// Requirements
import { bitRead } from '../bits.js';
import { bitSetting } from './setting.js';


// Constants
const ADDRESS = '/-prefs/haflags';
const GAIN_SPLIT_BIT = 1;


// Exported
// Four bits of one integer, in the order of the preamps screen. There is one gain split for
// the whole desk; bits 2 and 3 are HA Remote, one per AES50 port.
export const preamps = (io) => {
    const bit = bitSetting(io);
    return {
        lockStagebox: bit(ADDRESS, 0, 'Lock the stage box front panel'),
        gainSplit: bit(ADDRESS, GAIN_SPLIT_BIT, 'Split gain and trim'),
        haRemoteAes50A: bit(ADDRESS, 2, 'Control the preamps on AES50 A'),
        haRemoteAes50B: bit(ADDRESS, 3, 'Control the preamps on AES50 B'),
    };
};


export const HA_FLAGS_OSC = ADDRESS;


// Whether gain split is on, undefined until the desk has said
export const gainSplitRead = read => bitRead(GAIN_SPLIT_BIT, undefined)(read(ADDRESS));
