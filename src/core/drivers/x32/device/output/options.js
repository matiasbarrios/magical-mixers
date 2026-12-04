// Requirements
import { modelsSupported } from '../../model.js';


// Constants
const modelsAll = modelsSupported;

// The XLR outs on each model's own body. The engine is the same everywhere; the connectors
// are not. Counts to confirm against each model's manual.
const XLR_OUT_COUNT = {
    X32: 16,
    M32: 16,
    'X32-COMPACT': 8,
    'X32-PRODUCER': 8,
    'X32-RACK': 8,
    M32R: 8,
    'X32-CORE': 0,
    M32C: 0,
};

const XLR_OUT_MAXIMUM = 16;

const PORT_COUNT = 48;

const CARD_COUNT = 32;

// The Patchbay's own ids for the runs that feed each kind of Output
const XLR_POINT_FIRST = 400;

const PORT_POINT_FIRST = { A: 100, B: 200 };

const CARD_POINT_FIRST = 300;

// PatchOutIn ids: P16 starts at 100, Aux at 200
const P16_FIRST = 100;

const AUX_FIRST = 200;


// Internal
// How each Output gets its signal, in `feed`:
//   patchbay  a run of the Patchbay decides it, at `pointId`, position `position` in the run
//   fixed     always the same PatchOutIn, `patchOutInId`
//   own       it picks a signal itself, like an Output on a mixer with no Patchbay
const xlrOptions = Array.from({ length: XLR_OUT_MAXIMUM }, (unused, i) => ({
    id: i,
    type: 'xlr',
    number: `${i + 1}`,
    stereo: false,
    feed: 'patchbay',
    pointId: XLR_POINT_FIRST + Math.floor(i / 4),
    position: i % 4,
    models: modelsAll.filter(m => i < XLR_OUT_COUNT[m]),
}));


// The rear aux outs carry Aux 1–6 and nothing else
const analogOptions = Array.from({ length: 6 }, (unused, i) => ({
    id: 100 + i,
    type: 'analog',
    number: `${i + 1}`,
    stereo: false,
    feed: 'fixed',
    patchOutInId: AUX_FIRST + i,
    models: modelsAll,
}));


const portOptions = (port, firstId) => Array.from({ length: PORT_COUNT }, (unused, i) => ({
    id: firstId + i,
    type: 'aes50',
    number: `${port} ${i + 1}`,
    stereo: false,
    port,
    feed: 'patchbay',
    pointId: PORT_POINT_FIRST[port] + Math.floor(i / 8),
    position: i % 8,
    models: modelsAll,
}));


const cardOptions = Array.from({ length: CARD_COUNT }, (unused, i) => ({
    id: 400 + i,
    type: 'card',
    number: `${i + 1}`,
    stereo: false,
    feed: 'patchbay',
    pointId: CARD_POINT_FIRST + Math.floor(i / 8),
    position: i % 8,
    models: modelsAll,
}));


// The Ultranet port carries P16 1–16 and nothing else
const ultranetOptions = Array.from({ length: 16 }, (unused, i) => ({
    id: 500 + i,
    type: 'ultranet',
    number: `${i + 1}`,
    stereo: false,
    feed: 'fixed',
    patchOutInId: P16_FIRST + i,
    models: modelsAll,
}));


const ownOptions = (type, firstId, osc) => [1, 2].map(n => ({
    id: firstId + n - 1,
    type,
    number: `${n}`,
    stereo: false,
    feed: 'own',
    osc: `/outputs/${osc}/0${n}`,
    models: modelsAll,
}));


const options = [
    ...xlrOptions,
    ...analogOptions,
    ...portOptions('A', 200),
    ...portOptions('B', 300),
    ...cardOptions,
    ...ultranetOptions,
    ...ownOptions('aes', 600, 'aes'),
    ...ownOptions('rec', 700, 'rec'),
];


// Exported
export const optionsForModel = model => options
    .filter(o => o.models.includes(model))
    .map(({ models, osc, ...rest }) => rest);


export const outputGet = outputId => options.find(o => o.id === Number(outputId));


export const isOwn = outputId => outputGet(outputId)?.feed === 'own';


export const outputOwnOsc = (outputId) => {
    const output = outputGet(outputId);
    return output?.feed === 'own' ? output.osc : null;
};
