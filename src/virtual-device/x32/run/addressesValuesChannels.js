// The 32 channels of the virtual X32: a band on 1 to 13 and an orchestra on 17 to 32, laid
// out the way a stage plot is. Drums first and vocals last for the band; the orchestra in
// score order, woodwinds to strings, then the choir.
//
// Channels 14 to 16 are left unnamed and all the way down, as an unused one looks: an
// empty name is a case the UI has to render too.
//
// Every channel is processed for what is in front of its microphone, so the EQ, gate and
// compressor screens each show something different. Demo values, not a capture — see
// addressesValues.js.

// Requirements
import {
    attack, compressorGain, compressorKnee, compressorThreshold, eqFrequency, eqGain, eqQ,
    fader, gateRange, gateThreshold, headampGain, hold, release,
} from './wire.js';


// Constants
// The desk's colors: the six hues and white, then the same seven inverted on the scribble.
// The band takes the plain hue and the orchestra the inverted one of its family.
const COLOR = {
    red: 1,
    green: 2,
    yellow: 3,
    blue: 4,
    magenta: 5,
    cyan: 6,
    white: 7,
    gray: 8,
    redInverted: 9,
    yellowInverted: 11,
    blueInverted: 12,
    magentaInverted: 13,
    whiteInverted: 15,
};

// Pictures in the desk's numbering, where 1 is the empty one
const ICON = {
    kick: 2,
    snare: 4,
    floorTom: 8,
    congas: 14,
    tambourine: 15,
    electricBass: 17,
    contrabass: 19,
    lesPaul: 20,
    ibanez: 21,
    acousticGuitar: 23,
    synthesizer: 31,
    trumpet: 35,
    trombone: 36,
    saxophone: 37,
    clarinet: 38,
    violin: 39,
    cello: 40,
    maleVocal: 41,
    femaleVocal: 42,
    choir: 43,
    condenserLeft: 48,
    condenserRight: 49,
};

// EQ band types
const LOW_SHELF = 1;
const PEQ = 2;
const HIGH_SHELF = 4;

// Gate modes
const EXPANDER_2 = 0;
const GATE = 3;

// Compressor ratios, by their place in the desk's list
const RATIO_2 = 3;
const RATIO_2_5 = 4;
const RATIO_3 = 5;
const RATIO_4 = 6;

const RMS = 1;

// Low cut slopes
const SLOPE_12 = 0;
const SLOPE_18 = 1;

// Where each family goes besides the main. A subgroup takes the family out of the main and
// brings it back as one fader; the Dca and the mute groups only remote it.
const DCA = {
    drums: 1, bass: 2, guitars: 3, keys: 4, vocals: 5, strings: 6, winds: 7, choir: 8,
};

const MUTE_GROUP = {
    drums: 1, band: 2, orchestra: 3, vocals: 4, fx: 5,
};

const SUBGROUP = {
    drums: [11, 12], strings: [13], winds: [14], brass: [15], choir: [16],
};

const FAMILIES = {
    drums: {
        color: COLOR.red, dca: DCA.drums, mute: ['drums', 'band'], subgroup: SUBGROUP.drums,
    },
    bass: { color: COLOR.yellow, dca: DCA.bass, mute: ['band'] },
    guitars: { color: COLOR.green, dca: DCA.guitars, mute: ['band'] },
    keys: { color: COLOR.cyan, dca: DCA.keys, mute: ['band'] },
    sax: { color: COLOR.magenta, dca: DCA.winds, mute: ['band'] },
    vocals: { color: COLOR.white, dca: DCA.vocals, mute: ['vocals', 'band'] },
    woodwinds: {
        color: COLOR.magentaInverted, dca: DCA.winds, mute: ['orchestra'], subgroup: SUBGROUP.winds,
    },
    brass: {
        color: COLOR.magentaInverted, dca: DCA.winds, mute: ['orchestra'], subgroup: SUBGROUP.brass,
    },
    timpani: { color: COLOR.redInverted, dca: DCA.drums, mute: ['drums', 'orchestra'] },
    strings: {
        color: COLOR.blueInverted, dca: DCA.strings, mute: ['orchestra'], subgroup: SUBGROUP.strings,
    },
    doubleBass: {
        color: COLOR.yellowInverted, dca: DCA.strings, mute: ['orchestra'], subgroup: SUBGROUP.strings,
    },
    choir: {
        color: COLOR.whiteInverted, dca: DCA.choir, mute: ['vocals', 'orchestra'],
        subgroup: SUBGROUP.choir,
    },
};

// The secondary buses a channel can be heard on, besides its subgroup. Levels in dB.
const STAGE_C = 1;
const STAGE_FL = 2;
const STAGE_FR = 3;
const DRUMMER = 4;
const STAGE_RL = 5;
const STAGE_RR = 6;
const IEM = 7;
const REVERB = 9;
const DELAY = 10;

// Each channel as the engineer left it. `eq` is four bands of [type, Hz, dB, Q]; a channel
// with no `gate` or `compressor` has it switched off at the desk's defaults.
const CHANNELS = {
    '1': {
        name: 'Kick', family: 'drums', icon: ICON.kick,
        fader: -3, pan: 0, gain: 30, phantom: 0, lowCut: null,
        gate: {
            mode: GATE, threshold: -30, range: 40, attack: 0, hold: 40, release: 120,
        },
        compressor: {
            threshold: -18, ratio: RATIO_4, knee: 1, gain: 3, attack: 15, release: 80,
        },
        eq: [[PEQ, 60, 5, 1.4], [PEQ, 380, -7, 2.5], [PEQ, 2000, -3, 2], [PEQ, 4800, 5, 2]],
        mix: { [DRUMMER]: 0, [IEM]: -8 },
    },
    '2': {
        name: 'Snare', family: 'drums', icon: ICON.snare,
        fader: -5, pan: 0, gain: 32, phantom: 0, lowCut: [100, SLOPE_12],
        gate: {
            mode: GATE, threshold: -32, range: 30, attack: 0, hold: 30, release: 200,
        },
        compressor: {
            threshold: -20, ratio: RATIO_3, knee: 1, gain: 3, attack: 8, release: 100,
        },
        eq: [[PEQ, 200, 3, 2], [PEQ, 450, -4, 3], [PEQ, 5000, 4, 1.5], [HIGH_SHELF, 10000, 2, 1]],
        mix: { [DRUMMER]: -2, [IEM]: -10, [REVERB]: -15 },
    },
    '3': {
        name: 'OH L', family: 'drums', icon: ICON.condenserLeft,
        fader: -8, pan: -80, gain: 38, phantom: 1, lowCut: [150, SLOPE_12],
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 400, -3, 1.5], [PEQ, 3500, -2, 3],
            [HIGH_SHELF, 10000, 4, 1],
        ],
        mix: { [DRUMMER]: -12 },
    },
    '4': {
        name: 'OH R', family: 'drums', icon: ICON.condenserRight,
        fader: -8, pan: 80, gain: 38, phantom: 1, lowCut: [150, SLOPE_12],
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 400, -3, 1.5], [PEQ, 3500, -2, 3],
            [HIGH_SHELF, 10000, 4, 1],
        ],
        mix: { [DRUMMER]: -12 },
    },
    '5': {
        name: 'Congas', family: 'drums', icon: ICON.congas,
        fader: -12, pan: 36, gain: 36, phantom: 0, lowCut: [100, SLOPE_12],
        gate: {
            mode: EXPANDER_2, threshold: -45, range: 15, attack: 2, hold: 60, release: 250,
        },
        eq: [[PEQ, 200, 2, 2], [PEQ, 500, -3, 2], [PEQ, 3000, 3, 2], [HIGH_SHELF, 10000, 0, 1]],
        mix: { [STAGE_RR]: -6 },
    },
    '6': {
        name: 'Tambourine', family: 'drums', icon: ICON.tambourine,
        fader: -15, pan: -40, gain: 40, phantom: 1, lowCut: [200, SLOPE_12],
        eq: [
            [LOW_SHELF, 400, -6, 1], [PEQ, 1000, -2, 2], [PEQ, 7000, 3, 2],
            [HIGH_SHELF, 12000, 2, 1],
        ],
        mix: { [STAGE_RL]: -8 },
    },
    '7': {
        name: 'Bass', family: 'bass', icon: ICON.electricBass,
        fader: -2, pan: 0, gain: 20, phantom: 0, lowCut: null,
        compressor: {
            threshold: -22, ratio: RATIO_4, knee: 2, gain: 4, attack: 20, release: 150,
            determination: RMS,
        },
        eq: [[LOW_SHELF, 80, 3, 1], [PEQ, 250, -4, 2], [PEQ, 800, 2, 2], [HIGH_SHELF, 5000, -4, 1]],
        mix: { [STAGE_FR]: -4, [DRUMMER]: -2, [IEM]: -6 },
    },
    '8': {
        name: 'Guitar 1', family: 'guitars', icon: ICON.lesPaul,
        fader: -6, pan: -50, gain: 34, phantom: 0, lowCut: [100, SLOPE_12],
        eq: [
            [LOW_SHELF, 120, -2, 1], [PEQ, 400, -3, 2], [PEQ, 2500, 3, 2],
            [HIGH_SHELF, 8000, -2, 1],
        ],
        mix: { [STAGE_FL]: -2, [STAGE_C]: -12 },
    },
    '9': {
        name: 'Guitar 2', family: 'guitars', icon: ICON.ibanez,
        fader: -7, pan: 50, gain: 34, phantom: 0, lowCut: [100, SLOPE_12],
        eq: [
            [LOW_SHELF, 100, -2, 1], [PEQ, 600, -2, 2], [PEQ, 3200, 2, 2],
            [HIGH_SHELF, 9000, -3, 1],
        ],
        mix: { [STAGE_FR]: -2, [STAGE_C]: -12, [DELAY]: -20 },
    },
    '10': {
        name: 'Synth', family: 'keys', icon: ICON.synthesizer,
        fader: -9, pan: 20, gain: 10, phantom: 0, lowCut: [40, SLOPE_12],
        eq: [
            [LOW_SHELF, 100, 2, 1], [PEQ, 800, -2, 2], [PEQ, 3000, 1, 2],
            [HIGH_SHELF, 10000, 2, 1],
        ],
        mix: { [STAGE_RL]: -4, [IEM]: -14, [DELAY]: -16 },
    },
    '11': {
        name: 'Sax', family: 'sax', icon: ICON.saxophone,
        fader: -6, pan: -20, gain: 38, phantom: 1, lowCut: [120, SLOPE_12],
        compressor: {
            threshold: -16, ratio: RATIO_3, knee: 2, gain: 2, attack: 10, release: 150,
        },
        eq: [
            [LOW_SHELF, 150, -3, 1], [PEQ, 500, -2, 2], [PEQ, 2800, 3, 2],
            [HIGH_SHELF, 8000, -2, 1],
        ],
        mix: { [STAGE_RR]: -2, [REVERB]: -12, [DELAY]: -18 },
    },
    '12': {
        name: 'Vocal 1', family: 'vocals', icon: ICON.maleVocal,
        fader: 0, pan: 0, gain: 40, phantom: 0, lowCut: [100, SLOPE_18],
        compressor: {
            threshold: -24, ratio: RATIO_4, knee: 2, gain: 5, attack: 5, release: 120,
        },
        eq: [
            [LOW_SHELF, 150, -2, 1], [PEQ, 300, -4, 2], [PEQ, 3200, 3, 2],
            [HIGH_SHELF, 10000, 4, 1],
        ],
        mix: {
            [STAGE_C]: 0, [STAGE_FL]: -6, [STAGE_FR]: -6, [DRUMMER]: -4, [STAGE_RL]: -8,
            [STAGE_RR]: -8, [IEM]: -6, [REVERB]: -8, [DELAY]: -14,
        },
    },
    '13': {
        name: 'Vocal 2', family: 'vocals', icon: ICON.femaleVocal,
        fader: -3, pan: -16, gain: 40, phantom: 0, lowCut: [100, SLOPE_18],
        compressor: {
            threshold: -22, ratio: RATIO_3, knee: 2, gain: 4, attack: 5, release: 120,
        },
        eq: [
            [LOW_SHELF, 150, -2, 1], [PEQ, 400, -3, 2], [PEQ, 4000, 2, 2],
            [HIGH_SHELF, 12000, 3, 1],
        ],
        mix: {
            [STAGE_C]: -4, [STAGE_FL]: -2, [STAGE_FR]: -8, [DRUMMER]: -8, [REVERB]: -8,
        },
    },
    '14': { name: '', fader: -Infinity },
    '15': { name: '', fader: -Infinity },
    '16': { name: '', fader: -Infinity },
    '17': {
        name: 'Flute', family: 'woodwinds', icon: ICON.clarinet,
        fader: -8, pan: -20, gain: 42, phantom: 1, lowCut: [200, SLOPE_12], muted: true,
        eq: [
            [LOW_SHELF, 250, -3, 1], [PEQ, 800, -1, 2], [PEQ, 2500, 2, 2],
            [HIGH_SHELF, 10000, 2, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '18': {
        name: 'Oboe', family: 'woodwinds', icon: ICON.clarinet,
        fader: -9, pan: 10, gain: 42, phantom: 1, lowCut: [180, SLOPE_12],
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 1200, -3, 3], [PEQ, 3000, 2, 2],
            [HIGH_SHELF, 9000, 1, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '19': {
        name: 'Clarinet', family: 'woodwinds', icon: ICON.clarinet,
        fader: -9, pan: -10, gain: 40, phantom: 1, lowCut: [120, SLOPE_12],
        eq: [
            [LOW_SHELF, 150, -2, 1], [PEQ, 600, -2, 2], [PEQ, 2200, 2, 2],
            [HIGH_SHELF, 8000, 1, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '20': {
        name: 'French Horn', family: 'brass', icon: ICON.trumpet,
        fader: -7, pan: -30, gain: 38, phantom: 1, lowCut: [60, SLOPE_12],
        compressor: {
            threshold: -14, ratio: RATIO_2_5, knee: 3, gain: 2, attack: 15, release: 200,
        },
        eq: [
            [LOW_SHELF, 100, 2, 1], [PEQ, 400, -2, 2], [PEQ, 1500, 2, 2],
            [HIGH_SHELF, 6000, -3, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '21': {
        name: 'Trumpet 1', family: 'brass', icon: ICON.trumpet,
        fader: -8, pan: 20, gain: 32, phantom: 0, lowCut: [150, SLOPE_12],
        compressor: {
            threshold: -14, ratio: RATIO_2_5, knee: 3, gain: 2, attack: 15, release: 200,
        },
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 800, -2, 2], [PEQ, 2500, 2, 2],
            [HIGH_SHELF, 7000, -3, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '22': {
        name: 'Trumpet 2', family: 'brass', icon: ICON.trumpet,
        fader: -10, pan: 30, gain: 32, phantom: 0, lowCut: [150, SLOPE_12],
        compressor: {
            threshold: -14, ratio: RATIO_2_5, knee: 3, gain: 2, attack: 15, release: 200,
        },
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 900, -2, 2], [PEQ, 2800, 2, 2],
            [HIGH_SHELF, 7000, -3, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '23': {
        name: 'Trombone', family: 'brass', icon: ICON.trombone,
        fader: -9, pan: 44, gain: 34, phantom: 0, lowCut: [70, SLOPE_12],
        compressor: {
            threshold: -14, ratio: RATIO_2_5, knee: 3, gain: 2, attack: 15, release: 200,
        },
        eq: [
            [LOW_SHELF, 100, 2, 1], [PEQ, 350, -3, 2], [PEQ, 1200, 2, 2],
            [HIGH_SHELF, 6000, -2, 1],
        ],
        mix: { [REVERB]: -14 },
    },
    '24': {
        name: 'Timpani', family: 'timpani', icon: ICON.floorTom,
        fader: -12, pan: 10, gain: 30, phantom: 1, lowCut: null,
        compressor: {
            threshold: -16, ratio: RATIO_2, knee: 3, gain: 1, attack: 25, release: 300,
        },
        eq: [[LOW_SHELF, 80, 4, 1], [PEQ, 300, -3, 2], [PEQ, 1500, -2, 2], [HIGH_SHELF, 6000, 2, 1]],
        mix: { [REVERB]: -18 },
    },
    '25': {
        name: 'Harp', family: 'strings', icon: ICON.acousticGuitar,
        fader: -6, pan: -56, gain: 40, phantom: 1, lowCut: [60, SLOPE_12],
        eq: [
            [LOW_SHELF, 120, -2, 1], [PEQ, 350, -2, 2], [PEQ, 3000, 3, 2],
            [HIGH_SHELF, 10000, 3, 1],
        ],
        mix: { [REVERB]: -10 },
    },
    '26': {
        name: 'Violin 1', family: 'strings', icon: ICON.violin,
        fader: -4, pan: -70, gain: 44, phantom: 1, lowCut: [150, SLOPE_12],
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 1000, -2, 2], [PEQ, 3500, 2, 2],
            [HIGH_SHELF, 10000, 3, 1],
        ],
        mix: { [REVERB]: -12 },
    },
    '27': {
        name: 'Violin 2', family: 'strings', icon: ICON.violin,
        fader: -5, pan: -40, gain: 44, phantom: 1, lowCut: [150, SLOPE_12],
        eq: [
            [LOW_SHELF, 200, -2, 1], [PEQ, 1100, -2, 2], [PEQ, 3200, 2, 2],
            [HIGH_SHELF, 10000, 2, 1],
        ],
        mix: { [REVERB]: -12 },
    },
    '28': {
        name: 'Viola', family: 'strings', icon: ICON.violin,
        fader: -6, pan: 24, gain: 44, phantom: 1, lowCut: [120, SLOPE_12],
        eq: [
            [LOW_SHELF, 150, -2, 1], [PEQ, 600, -2, 2], [PEQ, 2500, 2, 2],
            [HIGH_SHELF, 9000, 2, 1],
        ],
        mix: { [REVERB]: -12 },
    },
    '29': {
        name: 'Cello', family: 'strings', icon: ICON.cello,
        fader: -5, pan: 50, gain: 42, phantom: 1, lowCut: [60, SLOPE_12],
        eq: [[LOW_SHELF, 80, 2, 1], [PEQ, 300, -3, 2], [PEQ, 1500, 1, 2], [HIGH_SHELF, 8000, 1, 1]],
        mix: { [REVERB]: -12 },
    },
    '30': {
        name: 'Double Bass', family: 'doubleBass', icon: ICON.contrabass,
        fader: -7, pan: 70, gain: 40, phantom: 1, lowCut: null,
        compressor: {
            threshold: -20, ratio: RATIO_2_5, knee: 3, gain: 2, attack: 20, release: 250,
            determination: RMS,
        },
        eq: [[LOW_SHELF, 60, 3, 1], [PEQ, 200, -2, 2], [PEQ, 800, 2, 2], [HIGH_SHELF, 5000, -3, 1]],
        mix: { [REVERB]: -16 },
    },
    '31': {
        name: 'Choir L', family: 'choir', icon: ICON.choir,
        fader: -3, pan: -60, gain: 46, phantom: 1, lowCut: [120, SLOPE_12],
        compressor: {
            threshold: -26, ratio: RATIO_2, knee: 4, gain: 2, attack: 30, release: 300,
            determination: RMS,
        },
        eq: [
            [LOW_SHELF, 180, -3, 1], [PEQ, 500, -2, 2], [PEQ, 3000, 2, 2],
            [HIGH_SHELF, 12000, 4, 1],
        ],
        mix: { [IEM]: -10, [REVERB]: -6 },
    },
    '32': {
        name: 'Choir R', family: 'choir', icon: ICON.choir,
        fader: -3, pan: 60, gain: 46, phantom: 1, lowCut: [120, SLOPE_12],
        compressor: {
            threshold: -26, ratio: RATIO_2, knee: 4, gain: 2, attack: 30, release: 300,
            determination: RMS,
        },
        eq: [
            [LOW_SHELF, 180, -3, 1], [PEQ, 500, -2, 2], [PEQ, 3000, 2, 2],
            [HIGH_SHELF, 12000, 4, 1],
        ],
        mix: { [IEM]: -10, [REVERB]: -6 },
    },
};

// A gate or compressor nobody switched on, and the band of an untouched EQ
const GATE_OFF = {
    mode: GATE, threshold: -80, range: 60, attack: 0, hold: 50, release: 200,
};

const COMPRESSOR_OFF = {
    threshold: 0, ratio: RATIO_3, knee: 2, gain: 0, attack: 10, release: 150,
};

const EQ_FLAT = [
    [LOW_SHELF, 80, 0, 2], [PEQ, 400, 0, 2], [PEQ, 2500, 0, 2], [HIGH_SHELF, 10000, 0, 2],
];

// What the desk leaves in a sidechain nobody set up
const SIDECHAIN = { keysrc: 0, 'filter/on': 0, 'filter/type': 4, 'filter/f': 0.5 };


// Internal
const pad = number => `${number}`.padStart(2, '0');

const gateValues = (gate) => {
    const on = !!gate;
    const g = gate || GATE_OFF;
    return {
        on: on ? 1 : 0,
        mode: g.mode,
        thr: gateThreshold(g.threshold),
        range: gateRange(g.range),
        attack: attack(g.attack),
        hold: hold(g.hold),
        release: release(g.release),
        ...SIDECHAIN,
    };
};

const compressorValues = (compressor) => {
    const on = !!compressor;
    const c = compressor || COMPRESSOR_OFF;
    return {
        on: on ? 1 : 0,
        mode: 0,
        det: c.determination ?? 0,
        env: 1,
        thr: compressorThreshold(c.threshold),
        ratio: c.ratio,
        knee: compressorKnee(c.knee),
        mgain: compressorGain(c.gain),
        attack: attack(c.attack),
        hold: hold(10),
        release: release(c.release),
        mix: 1,
        auto: 0,
        pos: 0,
        ...SIDECHAIN,
    };
};

const eqValues = (eq) => {
    const values = { on: 1 };
    (eq || EQ_FLAT).forEach(([type, frequency, gain, q], i) => {
        const band = i + 1;
        values[`${band}/type`] = type;
        values[`${band}/on`] = 1;
        values[`${band}/f`] = eqFrequency(frequency);
        values[`${band}/g`] = eqGain(gain);
        values[`${band}/q`] = eqQ(q);
    });
    return values;
};

const under = (values, root, entries) => {
    Object.entries(entries).forEach(([key, value]) => { values[`${root}/${key}`] = value; });
};


// Exported
export {
    COLOR, DCA, ICON, MUTE_GROUP, SLOPE_12, SUBGROUP,
};


// One entry per channel, with its family resolved, for the files that build the sends, the
// Dcas and the mute groups
export const channels = Object.entries(CHANNELS).map(([number, channel]) => ({
    number: Number(number),
    ...channel,
    family: channel.family ? { name: channel.family, ...FAMILIES[channel.family] } : null,
}));


export const channelsValues = () => {
    const values = {};

    channels.forEach((channel) => {
        const osc = `/ch/${pad(channel.number)}`;
        // The headamp that shares the channel's number, counted from zero
        const headamp = `/headamp/${`${channel.number - 1}`.padStart(3, '0')}`;

        values[`${osc}/config/name`] = channel.name;
        values[`${osc}/config/color`] = channel.family ? channel.family.color : 0;
        values[`${osc}/config/icon`] = channel.icon || 0;
        values[`${osc}/mix/fader`] = fader(channel.fader);
        values[`${osc}/mix/on`] = channel.muted ? 0 : 1;

        values[`${headamp}/gain`] = headampGain(channel.gain ?? 0);
        values[`${headamp}/phantom`] = channel.phantom || 0;

        under(values, `${osc}/gate`, gateValues(channel.gate));
        under(values, `${osc}/dyn`, compressorValues(channel.compressor));
        under(values, `${osc}/eq`, eqValues(channel.eq));
    });

    return values;
};
