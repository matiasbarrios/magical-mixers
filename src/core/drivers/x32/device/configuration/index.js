// Requirements
import { device } from './device.js';
import { display } from './display.js';
import { audio } from './audio.js';
import { muteSystem } from './muteSystem.js';
import { monitor } from './monitor.js';
import { preferences } from './preferences.js';
import { preamps } from './preamps.js';
import { networkLan } from './networkLan.js';
import { midi } from './midi.js';
import { card } from './card.js';


// Constants
// Ids shared with the other drivers where the category is the same, so the screens read alike.
const categories = [
    { id: 'device', name: 'Device' },
    { id: 'display', name: 'Display and lamp' },
    { id: 'audio', name: 'Audio' },
    { id: 'muteSystem', name: 'Mute system' },
    { id: 'monitor', name: 'Monitor' },
    { id: 'preferences', name: 'Preferences' },
    { id: 'preamps', name: 'Preamps' },
    { id: 'networkLan', name: 'Network: LAN mode' },
    { id: 'midi', name: 'Midi' },
    { id: 'card', name: 'Card' },
];


// Exported
export const configuration = ({
    read, readFresh, get, set, setBatch,
}) => {
    const io = {
        read, readFresh, get, set, setBatch,
    };
    const res = {
        device: device(io),
        display: display(io),
        audio: audio(io),
        muteSystem: muteSystem(io),
        monitor: monitor(io),
        preferences: preferences(io),
        preamps: preamps(io),
        networkLan: networkLan(io),
        midi: midi(io),
        card: card(io),
    };

    const options = categories.map(c => Object.keys(res[c.id]).map(categoryOptionId => ({
        optionId: `${c.id}-${categoryOptionId}`,
        categoryId: c.id,
        categoryOptionId,
    }))).flat();

    return {
        ...res,
        has: (c) => { c(true); },
        categories,
        options,
        // Nobody has read this desk's factory values off a desk yet, so there is nothing to put
        // back.
        reset: () => {},
    };
};
