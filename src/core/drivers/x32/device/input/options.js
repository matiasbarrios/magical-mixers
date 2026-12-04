// Requirements
import { modelsSupported } from '../../model.js';
import { BOX_CHARACTERS, chainAddress } from '../aes50/options.js';


// Constants
const modelsAll = modelsSupported;

// How many preamps each model has on its own body. The engine always has 32 PatchInOut
// points; what varies by model is the connectors that can be wired to them.
const LOCAL_COUNT = {
    X32: 32,
    M32: 32,
    'X32-COMPACT': 16,
    'X32-PRODUCER': 16,
    'X32-RACK': 16,
    M32R: 16,
    'X32-CORE': 0,
    M32C: 0,
};

const LOCAL_MAXIMUM = 32;

const CARD_COUNT = 32;

const AUX_IN_COUNT = 6;

// Our ids. Each family starts on its own hundred so an id says which family it is from.
const INPUT_BASE = {
    local: 0,
    auxIn: 100,
    usb: 106,
    aes50A: 200,
    aes50B: 300,
    card: 400,
};


// The six characters after the four box names in each AES50 port's string name the preamp
// cards behind them. aes50/options.js reads the boxes.
const AES50_PREAMP_CHARACTERS = 6;

// Each preamp character covers eight headamps: six of them make the forty eight a port
// carries, which is what says the split is right.
const AES50_HEADAMPS_PER_PREAMP = 8;

const AES50_HEADAMPS_PER_PORT = AES50_PREAMP_CHARACTERS * AES50_HEADAMPS_PER_PREAMP;

// A digital card passes audio but has no preamp to drive
const AES50_DIGITAL = '0';


// Internal
// Whether this slot on this port has a preamp behind it right now. An empty string is a
// port with nothing connected.
const aes50PreampPresent = (read, port, slot) => {
    const chain = read(chainAddress(port));
    if (typeof chain !== 'string') return false;
    const preamp = chain.charAt(BOX_CHARACTERS + Math.floor(slot / AES50_HEADAMPS_PER_PREAMP));
    return preamp !== '' && preamp !== AES50_DIGITAL;
};


const aes50Get = (get, port, callback) => get(chainAddress(port), callback);


// An Input is a connector or a stream that brings sound into the mixer. Which PatchInOut
// it reaches is the Patchbay's business, so this table stays fixed per model.
const localOptions = Array.from({ length: LOCAL_MAXIMUM }, (unused, i) => ({
    id: INPUT_BASE.local + i,
    type: 'preamp',
    number: `${i + 1}`,
    stereo: false,
    headamp: i,
    models: modelsAll.filter(m => i < LOCAL_COUNT[m]),
}));


// The two AES50 ports, forty eight Inputs each, after the local ones in the headamp
// numbering. Always addressable; `headampHas` says whether anything is behind them.
const remoteOptions = (port, firstHeadamp, firstId) => Array.from({
    length: AES50_HEADAMPS_PER_PORT,
}, (unused, i) => ({
    id: firstId + i,
    type: 'aes50',
    number: `${port} ${i + 1}`,
    stereo: false,
    headamp: firstHeadamp + i,
    port,
    slot: i,
    models: modelsAll,
}));


const aes50AOptions = remoteOptions('A', 32, INPUT_BASE.aes50A);


const aes50BOptions = remoteOptions('B', 80, INPUT_BASE.aes50B);


// What arrives over the expansion card. No preamp behind them.
const cardOptions = Array.from({ length: CARD_COUNT }, (unused, i) => ({
    id: INPUT_BASE.card + i,
    type: 'card',
    number: `${i + 1}`,
    stereo: false,
    models: modelsAll,
}));


// Line level, so no preamp behind them. The mixer labels these connectors Aux In, and the
// type says so.
const auxInOptions = Array.from({ length: AUX_IN_COUNT }, (unused, i) => ({
    id: INPUT_BASE.auxIn + i,
    type: 'auxin',
    number: `${i + 1}`,
    stereo: false,
    models: modelsAll,
}));


// The mixer's own USB player. It is wired to Aux 7 and 8 and nowhere else.
const usbOptions = ['L', 'R'].map((side, i) => ({
    id: INPUT_BASE.usb + i,
    type: 'usb',
    number: side,
    stereo: false,
    models: modelsAll,
}));


// Exported
export { INPUT_BASE };


export const options = [
    ...localOptions, ...aes50AOptions, ...aes50BOptions, ...cardOptions, ...auxInOptions,
    ...usbOptions,
];


export const optionsForModel = model => options
    .filter(o => o.models.includes(model))
    .map(({ models, ...rest }) => rest);


export const inputGet = inputId => options.find(o => o.id === Number(inputId));


// Which Input carries a given headamp. The mixer numbers its preamps in one run across the
// local connectors and both AES50 ports.
export const inputForHeadamp = headamp => options
    .find(o => o.headamp !== undefined && o.headamp === Number(headamp));


// A local one, or one in a stage box over AES50: either way there is a headamp to drive.
export const inputIsPreamp = inputId => inputGet(inputId)?.headamp !== undefined;


// Headamps are padded to three digits, unlike the two digit bus addresses.
export const inputHeadampOsc = (inputId) => {
    const input = inputGet(inputId);
    if (!input || input.headamp === undefined) return null;
    return `/headamp/${input.headamp.toString().padStart(3, '0')}`;
};


// Whether this input has a headamp to drive. A local one always does; an AES50 slot only
// while a preamp is connected there, which can change while the app runs.
export const headampHas = (read, get) => (inputId, callback) => {
    const input = inputGet(inputId);
    if (!input || input.headamp === undefined) {
        callback(false);
        return undefined;
    }
    if (!input.port) {
        callback(true);
        return undefined;
    }
    const answer = () => callback(aes50PreampPresent(read, input.port, input.slot));
    return aes50Get(get, input.port, answer);
};
