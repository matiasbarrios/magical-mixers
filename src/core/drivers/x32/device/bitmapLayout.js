// What each run of switches is made of, shared by a snippet's four maps and the show's ten
// safe bitmaps, which cover the same ground. The feature that reads one says only which map
// holds it and from which bit.
//
// Entries use this project's vocabulary, so a screen reads "Bus | Channel 1" as it does
// everywhere else.


// Internal
// A run of numbered entries. `first` is there because the desk splits the thirty two
// channels across two maps, and the second one starts at seventeen.
const run = (count, category, type, first = 1) => Array.from({
    length: count,
}, (unused, i) => ({
    category, subcategory: '', type, number: `${first + i}`,
}));


const area = category => ({ category, subcategory: '', type: '' });


// Exported
// Lays a run onto one of the desk's bitmaps. The entry keeps its label and gains the two
// things that make it addressable: which map holds it, and which bit inside that map.
export const mapOnto = (field, firstBit, entries) => entries.map((entry, i) => ({
    ...entry, field, bit: firstBit + i,
}));


// What can be reached inside a channel. The desk's channel safes stop at the eighth of
// these; a snippet carries the send groups after them as well.
export const parameterAreas = [
    'preamp', 'configuration', 'equalizer', 'dynamics', 'insert', 'groups',
    'fader and pan', 'mute', 'sends 1-8', 'sends 9-12', 'sends 13-16',
    'sends to the mains', 'sends to the matrices',
].map(area);


// The same list for a secondary bus, which differs in both ends: it has sends of its own
// where a channel has a preamp, and a compressor where a channel has a gate beside it.
export const secondaryBusAreas = [
    'sends', 'configuration', 'equalizer', 'compressor', 'insert', 'groups',
    'fader and pan', 'mute',
].map(area);


// The desk has two entries it calls Config, one for a bus and one for the desk itself.
// They are named apart here, because on screen they would be the same word twice.
export const consoleAreas = [
    'console configuration', 'solo', 'patchbay', 'output patch',
].map(area);


export const effects = run(8, 'fx', '');


export const channels = (count = 32, first = 1) => run(count, 'bus', 'channel', first);


// The Effect buses carry their own label, 1L to 4R, so a safe reads the way the bus does
export const auxinAndEffectBuses = [
    ...run(8, 'bus', 'auxin'),
    ...run(8, 'bus', 'effect').map((entry, i) => ({
        ...entry, number: `${Math.floor(i / 2) + 1}${i % 2 ? 'R' : 'L'}`,
    })),
];


export const secondaryBuses = run(16, 'bus', 'secondary');


// The two mains sit between the matrices and the groups, which is the order the desk
// counts them in and not an order of ours.
export const matricesMainsAndGroups = [
    ...run(6, 'bus', 'matrix'),
    { category: 'bus', subcategory: '', type: 'main', number: 'LR' },
    { category: 'bus', subcategory: '', type: 'main', number: 'M' },
    ...run(8, 'dca', ''),
];
