// Requirements
import { TYPE_ADDRESS, cardNameOf } from '../card/options.js';
import { selectSetting } from './setting.js';


// Constants
// The X-Live and the DN32-USB take the X-USB's modes, which is what card/options.js
// already assumes for counting their channels.
const USB = ['X-USB', 'DN32-USB', 'X-LIVE'];

const UF = ['X-UF'];

const ADAT = ['X-ADAT', 'DN32-ADAT'];

const MADI = ['X-MADI', 'DN32-MADI'];

const LIVE = ['X-LIVE'];

const MADI_BLOCKS = ['1-32', '9-40', '17-48', '25-56', '33-64'];


// Internal
// A setting is there while the card in the slot is one of these, and follows the slot if
// the card is swapped with the app open.
const cardIs = (get, cards) => c => get(TYPE_ADDRESS, (type) => {
    c(cards.includes(cardNameOf(type)));
});


// Exported
export const card = (io) => {
    const select = selectSetting(io);
    const { get } = io;
    return {
        usbMode: select('/-prefs/card/USBmode', 'Card channels', [
            '32 in / 32 out', '16 in / 16 out', '32 in / 8 out', '8 in / 32 out', '8 in / 8 out', '2 in / 2 out',
        ], cardIs(get, USB)),
        ufInterface: select('/-prefs/card/UFifc', 'Card connector', ['FireWire', 'USB'], cardIs(get, UF)),
        ufMode: select('/-prefs/card/UFmode', 'Card channels', [
            '32 in / 32 out', '16 in / 16 out', '32 in / 8 out', '8 in / 32 out',
        ], cardIs(get, UF)),
        adatWordClock: select('/-prefs/card/ADATwc', 'Word clock', ['In', 'Out'], cardIs(get, ADAT)),
        adatSync: select('/-prefs/card/ADATsync', 'Sync source', ['Word clock', 'ADAT 1', 'ADAT 2', 'ADAT 3', 'ADAT 4'], cardIs(get, ADAT)),
        madiMode: select('/-prefs/card/MADImode', 'MADI channels', ['56', '64'], cardIs(get, MADI)),
        madiIn: select('/-prefs/card/MADIin', 'MADI channels in', MADI_BLOCKS, cardIs(get, MADI)),
        madiOut: select('/-prefs/card/MADIout', 'MADI channels out', ['Off', ...MADI_BLOCKS], cardIs(get, MADI)),
        madiSource: select('/-prefs/card/MADIsrc', 'MADI input', ['Off', 'Optical', 'Coaxial', 'Both'], cardIs(get, MADI)),
        liveSdCard: select('/-prefs/card/URECsdsel', 'Active SD card', ['SD 1', 'SD 2'], cardIs(get, LIVE)),
        liveTracks: select('/-prefs/card/URECtracks', 'Recorded tracks', ['32', '16', '8'], cardIs(get, LIVE)),
        livePlayback: select('/-prefs/card/URECplayb', 'Play back from', ['SD card', 'USB'], cardIs(get, LIVE)),
        liveRouting: select('/-prefs/card/URECrout', 'Recorder routing', ['Record', 'Play', 'Automatic'], cardIs(get, LIVE)),
    };
};
