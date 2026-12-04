// Requirements
import {
    auxinAndEffectBuses, channels, consoleAreas, effects, mapOnto,
    matricesMainsAndGroups, parameterAreas, secondaryBusAreas, secondaryBuses,
} from '../bitmapLayout.js';


// Constants
// The ten bitmaps the show keeps, in the order the desk reports them under one node. They
// are two screens' worth: the first four say which parameters a scene recall may change,
// the last six say which buses it may change at all.
//
// `console` holds seven bits and only four of them are named here. The other three are
// the desk's own surface state, which this project has no concept for.
const MAPS = [
    { field: 'inputs', entries: parameterAreas.slice(0, 8) },
    { field: 'mxsends', entries: secondaryBuses },
    { field: 'mxbuses', entries: secondaryBusAreas },
    { field: 'console', entries: consoleAreas },
    { field: 'chan16', entries: channels(16, 1) },
    { field: 'chan32', entries: channels(16, 17) },
    { field: 'return', entries: auxinAndEffectBuses },
    { field: 'buses', entries: secondaryBuses },
    { field: 'lrmtxdca', entries: matricesMainsAndGroups },
    { field: 'effects', entries: effects },
];


// Exported
export const scopeFields = MAPS.map(m => m.field);


export const scopeOptions = MAPS
    .flatMap(({ field, entries }) => mapOnto(field, 0, entries))
    .map((e, i) => ({ id: i, ...e }));


export const scopeGet = scopeId => scopeOptions.find(o => o.id === Number(scopeId));
