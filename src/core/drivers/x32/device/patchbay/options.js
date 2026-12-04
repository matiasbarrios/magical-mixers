// What the patchbay can patch, and what each point may be fed from.
//
// The desk patches at two grains: most points move a run of connectors together (eight
// input slots, four output jacks), and a handful carry one signal each. Both answer the
// same way.
//
// `playback` says which of the two input patches a point belongs to. Only one feeds the
// desk at a time; see playback.js.


// Constants
const BLOCK_OSC = '/config/routing';

// The signal by signal layer: what the runs point at when set to a Custom source, which
// makes the patchbay editable past the grain the desk imposes.
const CUSTOM_OSC = '/config/userrout';

// Where each run starts. The desk's input and port runs are eight wide; its output jacks
// are four wide and come in two interleaved sets, so a four wide run starting on an odd
// eighth is offered a different list than one starting halfway through.
const EIGHTS = [1, 9, 17, 25];

const PORT_EIGHTS = [1, 9, 17, 25, 33, 41];

const FOURS_ODD = [1, 9, 17, 25];

const FOURS_EVEN = [5, 13, 21, 29];

const PORT_FOURS_ODD = [1, 9, 17, 25, 33, 41];

const PORT_FOURS_EVEN = [5, 13, 21, 29, 37, 45];

// Our ids, not the desk's indexes. Every list is numbered from zero on the wire, so a
// translation missed in one direction would still read right. A thousand per list puts a
// value from the wrong list outside it instead.
const SOURCE_BASE = {
    inputRun: 1000,
    auxRun: 2000,
    portRun: 3000,
    outRunOdd: 4000,
    outRunEven: 5000,
    customIn: 6000,
    customOut: 7000,
};


// Internal
const span = (label, first, size, prefix = '') => (size > 1
    ? `${label} ${prefix}${first}-${first + size - 1}`
    : `${label} ${prefix}${first}`);


// A source carries its family (the connector's name without its numbers), so a list of a
// hundred and seventy can be walked a family at a time, and its AES50 port, so the app can
// tell when nothing is plugged in.
// What the desk sends out is a PatchOutIn and says so, so Aux does not read like the Aux In
// connectors.
const PATCH_OUT_IN = 'patchOutIn';

const PATCH_OUT_IN_LABELS = ['Out', 'Aux'];

const family = (label, prefix = '') => ({
    category: `${label} ${prefix}`.trim(),
    ...(label === 'AES' ? { port: prefix.trim() } : {}),
    ...(PATCH_OUT_IN_LABELS.includes(label) ? { kind: PATCH_OUT_IN } : {}),
});


// A run of the signal by signal layer is itself a set of points of this patchbay, so it
// says which: that is how the app shows the Custom points a run leans on next to it.
const CUSTOM_POINT_FIRST = {
    'Custom in': 500,
    'Custom out': 600,
};


const customPointIds = (label, first, size) => (label in CUSTOM_POINT_FIRST
    ? { pointIds: Array.from({ length: size }, (unused, i) => CUSTOM_POINT_FIRST[label] + first - 1 + i) }
    : {});


// Every run and signal also says which connectors of its family it covers, first to last,
// so the app can tell when the card in the slot does not carry them.
const runs = (label, firsts, size, prefix = '') => firsts
    .map(first => ({
        name: span(label, first, size, prefix),
        ...family(label, prefix),
        ...customPointIds(label, first, size),
        first,
        last: first + size - 1,
    }));


// The aux run's choices all start on the first connector and differ in how many they take
const widths = (label, sizes, prefix = '') => sizes.flatMap(size => runs(label, [1], size, prefix));


const signals = (label, count, prefix = '') => Array
    .from({ length: count }, (unused, i) => ({
        name: `${label} ${prefix}${i + 1}`,
        ...family(label, prefix),
        first: i + 1,
        last: i + 1,
    }));


// A source that answers to no family, such as one that mixes two of them
const alone = name => ({ name });


const inCategory = (category, names) => names.map(name => ({ name, category }));


// What an eight wide input run may be fed from: any eight of the local connectors, of
// either AES50 port, of the card, or of the signal by signal layer.
const inputRunSources = [
    ...runs('Preamp', EIGHTS, 8),
    ...runs('AES', PORT_EIGHTS, 8, 'A '),
    ...runs('AES', PORT_EIGHTS, 8, 'B '),
    ...runs('Card', EIGHTS, 8),
    ...runs('Custom in', EIGHTS, 8),
];


// The aux run is six wide and takes its own list. The desk's label for the first choice
// says four, kept for older files according to the reference; ours says six.
const auxRunSources = [
    ...inCategory('Aux In', ['Aux In 1-6']),
    ...widths('Preamp', [2, 4, 6]),
    ...widths('AES', [2, 4, 6], 'A '),
    ...widths('AES', [2, 4, 6], 'B '),
    ...widths('Card', [2, 4, 6]),
    ...widths('Custom in', [2, 4, 6]),
];


// A run leaving on an AES50 port or on the card can also carry what the mixer produces: a
// PatchOutIn (Out, P16, Aux) or the monitor.
const portRunSources = [
    ...runs('Preamp', EIGHTS, 8),
    ...runs('AES', PORT_EIGHTS, 8, 'A '),
    ...runs('AES', PORT_EIGHTS, 8, 'B '),
    ...runs('Card', EIGHTS, 8),
    ...runs('Out', [1, 9], 8),
    ...runs('P16', [1, 9], 8),
    { ...alone('Aux 1-6 & Monitor'), kind: PATCH_OUT_IN },
    alone('Aux In 1-6 & Talkback'),
    ...runs('Custom out', PORT_EIGHTS, 8),
    ...runs('Custom in', EIGHTS, 8),
];


// The same families again, four wide. The two sets differ only in where each run starts,
// and the mixed runs split down the middle: the first four of the eight, or the last four
// (see P38).
const outRunSources = (firsts, portFirsts) => [
    ...runs('Preamp', firsts, 4),
    ...runs('AES', portFirsts, 4, 'A '),
    ...runs('AES', portFirsts, 4, 'B '),
    ...runs('Card', firsts, 4),
    ...runs('Out', firsts.slice(0, 2), 4),
    ...runs('P16', firsts.slice(0, 2), 4),
    firsts[0] === 1
        ? { name: 'Aux 1-4', ...family('Aux') }
        : { ...alone('Aux 5-6 & Monitor'), kind: PATCH_OUT_IN },
    firsts[0] === 1 ? { name: 'Aux In 1-4', category: 'Aux In' } : alone('Aux In 5-6 & Talkback'),
    ...runs('Custom out', portFirsts, 4),
    ...runs('Custom in', firsts, 4),
];


// One signal at a time, so these are single connectors rather than runs. A point of the
// signal layer is the only one in the patchbay that can carry nothing at all.
const customInSources = [
    alone('Off'),
    ...signals('Preamp', 32),
    ...signals('AES', 48, 'A '),
    ...signals('AES', 48, 'B '),
    ...signals('Card', 32),
    ...signals('Aux In', 6),
    ...inCategory('Talkback', ['Talkback internal', 'Talkback external']),
];


// The outgoing half starts with everything the incoming half offers and adds what the desk
// produces, which is why the two lists share a head and differ only in the tail.
const customOutSources = [
    ...customInSources,
    ...signals('Out', 16),
    ...signals('P16', 16),
    ...signals('Aux', 6),
    ...inCategory('Monitor', ['Monitor L', 'Monitor R']),
];


const listed = (sources, base) => sources.map((source, i) => ({ id: base + i, ...source }));


const SOURCES = {
    inputRun: listed(inputRunSources, SOURCE_BASE.inputRun),
    auxRun: listed(auxRunSources, SOURCE_BASE.auxRun),
    portRun: listed(portRunSources, SOURCE_BASE.portRun),
    outRunOdd: listed(outRunSources(FOURS_ODD, PORT_FOURS_ODD), SOURCE_BASE.outRunOdd),
    outRunEven: listed(outRunSources(FOURS_EVEN, PORT_FOURS_EVEN), SOURCE_BASE.outRunEven),
    customIn: listed(customInSources, SOURCE_BASE.customIn),
    customOut: listed(customOutSources, SOURCE_BASE.customOut),
};


// The desk ships with its own connectors feeding its own slots in order. The reference says
// so for the input runs and the aux run only; elsewhere the head of the list is as far as
// this can go.
const inputRunPoints = playback => EIGHTS.map((first, i) => ({
    id: (playback ? 10 : 0) + i,
    type: 'input',
    number: `${first}-${first + 7}`,
    size: 8,
    direction: 'in',
    playback,
    osc: `${BLOCK_OSC}/${playback ? 'PLAY' : 'IN'}/${first}-${first + 7}`,
    sources: 'inputRun',
    defaultIndex: i,
}));


const auxRunPoint = playback => ({
    id: playback ? 14 : 4,
    type: 'auxin',
    number: '1-6',
    size: 6,
    direction: 'in',
    playback,
    osc: `${BLOCK_OSC}/${playback ? 'PLAY' : 'IN'}/AUX`,
    sources: 'auxRun',
    defaultIndex: 0,
});


const portRunPoints = (port, base) => PORT_EIGHTS.map((first, i) => ({
    id: base + i,
    type: 'aes50',
    number: `${port} ${first}-${first + 7}`,
    port,
    size: 8,
    direction: 'out',
    playback: false,
    osc: `${BLOCK_OSC}/AES50${port}/${first}-${first + 7}`,
    sources: 'portRun',
    defaultIndex: 0,
}));


const cardRunPoints = EIGHTS.map((first, i) => ({
    id: 300 + i,
    type: 'card',
    number: `${first}-${first + 7}`,
    size: 8,
    direction: 'out',
    playback: false,
    osc: `${BLOCK_OSC}/CARD/${first}-${first + 7}`,
    sources: 'portRun',
    defaultIndex: 0,
}));


// The sixteen rear jacks are patched four at a time, and the two lists alternate: a run
// starting on 1 or 9 is offered the first quarter of every family, one starting on 5 or 13
// the second.
//
// Each jack is an Output: what reaches it is a PatchOutIn, an Input sent straight out, or a
// Custom out.
const outRunPoints = [1, 5, 9, 13].map((first, i) => ({
    id: 400 + i,
    type: 'xlr',
    number: `${first}-${first + 3}`,
    size: 4,
    direction: 'out',
    playback: false,
    osc: `${BLOCK_OSC}/OUT/${first}-${first + 3}`,
    sources: first % 8 === 1 ? 'outRunOdd' : 'outRunEven',
    defaultIndex: 0,
}));


const customPoints = (direction, count, base) => Array.from({ length: count }, (unused, i) => ({
    id: base + i,
    type: 'custom',
    number: `${i + 1}`,
    size: 1,
    direction,
    playback: false,
    osc: `${CUSTOM_OSC}/${direction}/${String(i + 1).padStart(2, '0')}`,
    sources: direction === 'in' ? 'customIn' : 'customOut',
    defaultIndex: 0,
}));


const points = [
    ...inputRunPoints(false),
    auxRunPoint(false),
    ...inputRunPoints(true),
    auxRunPoint(true),
    ...portRunPoints('A', 100),
    ...portRunPoints('B', 200),
    ...cardRunPoints,
    ...outRunPoints,
    ...customPoints('in', 32, CUSTOM_POINT_FIRST['Custom in']),
    ...customPoints('out', 48, CUSTOM_POINT_FIRST['Custom out']),
];


// The signal by signal layer came with firmware 4.0. Its choices close every run's list,
// so leaving them out keeps the desk's indexes for the rest.
const CUSTOM_FIRST_MAJOR = 4;


const isCustomSource = source => source.category in CUSTOM_POINT_FIRST;


// Exported
// An unknown firmware is taken as current, which is what the reference documents
export const customRoutingHas = (firmware) => {
    const match = /^\D*(\d+)\./.exec(String(firmware ?? ''));
    return !match || Number(match[1]) >= CUSTOM_FIRST_MAJOR;
};


// What the app sees. The address, the list a point draws from and where the desk ships it
// are how this file answers the rest of the driver, not part of the point.
export const pointOptionsFor = custom => points
    .filter(p => custom || p.type !== 'custom')
    .map(({
        osc, sources, defaultIndex, ...rest
    }) => rest);


export const pointGet = pointId => points.find(p => p.id === Number(pointId));


export const pointOsc = (pointId) => {
    const point = pointGet(pointId);
    return point ? point.osc : null;
};


export const sourceOptionsFor = (pointId, custom = true) => {
    const point = pointGet(pointId);
    if (!point) return [];
    return custom ? SOURCES[point.sources] : SOURCES[point.sources].filter(o => !isCustomSource(o));
};


export const sourceDefaultFor = (pointId) => {
    const point = pointGet(pointId);
    return point ? SOURCES[point.sources][point.defaultIndex] : undefined;
};


// The two halves of the translation. The desk numbers each list from zero; we offset by
// list, so neither direction can be skipped without the value landing nowhere.
export const sourceIdForIndex = (pointId, index) => {
    const point = pointGet(pointId);
    if (!point || index === undefined || index === null) return undefined;
    return SOURCES[point.sources][Number(index)]?.id;
};


export const indexForSourceId = (pointId, sourceId) => {
    const point = pointGet(pointId);
    if (!point) return undefined;
    const at = SOURCES[point.sources].findIndex(o => o.id === Number(sourceId));
    return at === -1 ? undefined : at;
};
