// Requirements
import { createVirtualDesk } from '../../helpers/deskRun.js';
import { addressesValues } from './addressesValues.js';
import { channelsValues } from './addressesValuesChannels.js';
import { sendsValues } from './addressesValuesSends.js';
import { cueAdd, cuesValues } from './addressesValuesCues.js';
import { patchbayValues } from './addressesValuesPatchbay.js';
import { identityValues } from './addressesValuesIdentity.js';
import { muteValues } from './addressesValuesMute.js';
import { dcaValues } from './addressesValuesDca.js';
import { outputsValues } from './addressesValuesOutputs.js';
import { automixValues } from './addressesValuesAutomix.js';
import { configurationValues } from './addressesValuesConfiguration.js';
import { polarityAndLinkValues } from './addressesValuesPolarityAndLink.js';
import { lowCutValues } from './addressesValuesLowCut.js';
import { fxValues } from './addressesValuesFx.js';
import { x32Meters } from './meters.js';


// Constants
const PORT = 10023;


// The dataset commands. They take a type first, because the same ones move snippets and
// presets around too, and this desk only keeps scenes, snippets and cues.
const slotOf = (type, index) => {
    if (!['scene', 'snippet'].includes(type)) return null;
    return `/-show/showfile/${type}/${String(index).padStart(3, '0')}`;
};

// What a slot holds besides its name, so deleting leaves nothing behind
const slotMaps = {
    scene: ['safes'],
    snippet: ['eventtyp', 'channels', 'auxbuses', 'maingrps'],
};

const datasetCommands = {
    '/save': ([type, index, name], values) => {
        const slot = slotOf(type, index);
        if (!slot) return;
        values[`${slot}/name`] = name ?? '';
        values[`${slot}/hasdata`] = 1;
    },
    '/rename': ([type, index, name], values) => {
        const slot = slotOf(type, index);
        if (!slot || !values[`${slot}/hasdata`]) return;
        values[`${slot}/name`] = name ?? '';
    },
    '/add': ([type, ...rest], values) => {
        if (type === 'cue') cueAdd(rest, values);
    },
    '/delete': ([type, index], values) => {
        const slot = slotOf(type, index);
        if (!slot) return;
        values[`${slot}/name`] = '';
        values[`${slot}/hasdata`] = 0;
        slotMaps[type].forEach((field) => { values[`${slot}/${field}`] = 0; });
    },
};


// Exported
const desk = createVirtualDesk({
    deviceName: 'X32-DEMO',
    deviceModel: 'X32',
    deviceFirmware: '4.06',
    // The send grid, the running order and the wiring are built rather than listed: see
    // addressesValuesSends.js, addressesValuesCues.js and addressesValuesPatchbay.js
    addressesValues: {
        ...addressesValues, ...channelsValues(), ...sendsValues(), ...cuesValues(),
        ...patchbayValues(),
        ...identityValues(), ...muteValues(), ...dcaValues(), ...outputsValues(),
        ...automixValues(), ...configurationValues(), ...polarityAndLinkValues(),
        ...lowCutValues(), ...fxValues(),
    },
    keepAliveAddress: '/xremote',
    infoAddresses: ['/info', '/xinfo'],
    // /info names the OSC server, /xinfo names the desk. They are not interchangeable.
    infoReply: ({
        address, ip, name, model, firmware,
    }) => (address === '/info'
        ? [firmware, 'osc-server', model, firmware]
        : [ip, name, model, firmware]),
    commands: datasetCommands,
    meters: x32Meters,
});


export const x32Run = ({ ip, port, platform }) => desk.run({ ip, port: port || PORT, platform });


export const x32Stop = desk.stop;
