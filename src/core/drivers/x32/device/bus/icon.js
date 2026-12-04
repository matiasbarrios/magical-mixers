// Requirements
import { busIsOfType, busOsc } from './options.js';


// Constants
// The desk numbers pictures from 1, and 1 is the empty one; an untouched desk also answers
// 0. Ids here start at 0, so 0 is empty and the desk's number is one higher.
//
// The name is the picture the screen draws. None of them is one of the app's own pictures.
const names = [
    'none',
    'x32-kick-back',
    'x32-kick-front',
    'x32-snare-top',
    'x32-snare-bottom',
    'x32-high-tom',
    'x32-mid-tom',
    'x32-floor-tom',
    'x32-hi-hat',
    'x32-ride',
    'x32-drum-kit',
    'x32-cowbell',
    'x32-bongos',
    'x32-congas',
    'x32-tambourine',
    'x32-vibraphone',
    'x32-electric-bass',
    'x32-acoustic-bass',
    'x32-contrabass',
    'x32-les-paul',
    'x32-ibanez',
    'x32-washburn',
    'x32-acoustic-guitar',
    'x32-bass-amp',
    'x32-guitar-amp',
    'x32-amp-cabinet',
    'x32-piano',
    'x32-organ',
    'x32-harpsichord',
    'x32-keyboard',
    'x32-synthesizer-1',
    'x32-synthesizer-2',
    'x32-synthesizer-3',
    'x32-keytar',
    'x32-trumpet',
    'x32-trombone',
    'x32-saxophone',
    'x32-clarinet',
    'x32-violin',
    'x32-cello',
    'x32-male-vocal',
    'x32-female-vocal',
    'x32-choir',
    'x32-hand-sign',
    'x32-talk-a',
    'x32-talk-b',
    'x32-large-diaphragm-mic',
    'x32-condenser-mic-left',
    'x32-condenser-mic-right',
    'x32-handheld-mic',
    'x32-wireless-mic',
    'x32-podium-mic',
    'x32-headset-mic',
    'x32-xlr',
    'x32-trs',
    'x32-trs-left',
    'x32-trs-right',
    'x32-rca-left',
    'x32-rca-right',
    'x32-reel-to-reel',
    'x32-fx',
    'x32-computer',
    'x32-monitor-wedge',
    'x32-left-speaker',
    'x32-right-speaker',
    'x32-speaker-array',
    'x32-speaker-on-a-pole',
    'x32-amp-rack',
    'x32-controls',
    'x32-faders',
    'x32-mix-bus',
    'x32-matrix',
    'x32-routing',
    'x32-smiley',
];

const options = names.map((name, id) => ({ id, name }));


// Internal
const osc = busId => `${busOsc(busId)}/config/icon`;

const iconHas = busId => !!busOsc(busId) && !busIsOfType(busId, 'monitor');

// 0 on the wire is the empty picture too. Anything outside 1…74 falls back to it.
const toDomain = (wire) => {
    if (wire === undefined || wire === null) return wire;
    const n = Number(wire);
    if (n >= 1 && n <= names.length) return n - 1;
    return 0;
};

const toWire = (id) => {
    const n = Number(id);
    if (n >= 0 && n < names.length) return n + 1;
    return 1;
};


// Exported
export const icon = ({ read, get, set }) => ({
    has: (busId, c) => { c(iconHas(busId)); },
    read: busId => read(osc(busId), toDomain),
    get: (busId, c) => get(osc(busId), c, toDomain),
    set: (busId, v) => set(osc(busId), v, toWire),
    options: _busId => options,
    defaultOption: _busId => options[0],
});


export {
    options as iconOptions,
    toDomain as iconToDomain,
    toWire as iconToWire,
};
