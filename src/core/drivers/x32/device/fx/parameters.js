// Requirements
import { scaleLinear, scaleLog } from '../../../../helpers/scale.js';
import { ONE } from '../shared.js';
import { fxOsc } from './options.js';
import { types } from './type/index.js';


// Variables
const scalesAvailable = {};


// Internal
// A parameter's id is its place in the type's list
const parameterGet = (typeId, parameterId) => types[typeId]?.parameters[parameterId];


const scalesGet = (typeId, parameterId) => {
    const p = parameterGet(typeId, parameterId);
    if (!p) return { normal: undefined, inverted: undefined };

    const id = `${p.type}-${p.scale || ''}-${p.minimum ?? ''}-${p.maximum ?? ''}`;
    if (scalesAvailable[id]) return scalesAvailable[id];

    scalesAvailable[id] = { normal: undefined, inverted: undefined };

    if (p.type === 'double' && p.scale === 'linear') {
        const s = scaleLinear().domain([0, ONE]).range([p.minimum, p.maximum]);
        scalesAvailable[id] = { normal: s, inverted: s.invert };
    } else if (p.type === 'double' && p.scale === 'log') {
        const s = scaleLog().domain([p.minimum, p.maximum]).range([0, ONE]);
        scalesAvailable[id] = { normal: s.invert, inverted: s };
    } else if (p.type === 'boolean') {
        scalesAvailable[id] = {
            normal: v => v === 1,
            inverted: v => (v ? 1 : 0),
        };
    } else if (p.type === 'select') {
        scalesAvailable[id] = { normal: v => v, inverted: v => v };
    }

    return scalesAvailable[id];
};


const osc = (fxId, typeId, parameterId) => {
    const p = parameterGet(typeId, parameterId);
    if (!p) return ''; // An empty address sends nothing
    return `${fxOsc(fxId)}par/${p.number}`;
};


const cacheKey = (fxId, typeId, parameterId) => `fxpar-${fxId}-${typeId}-${parameterId}`;


// The cache keeps the wire value, so both read and get translate it on the way out
const fromWire = (typeId, parameterId) => (wire) => {
    const { normal } = scalesGet(typeId, parameterId);
    return wire === undefined || !normal ? wire : normal(wire);
};


// Exported
export const parameters = ({ read, get, set }) => ({
    has: (fxId, typeId, c) => { c(!!types[typeId]); },
    options: (fxId, typeId) => types[typeId]?.parameters ?? [],
    parameter: {
        has: (fxId, typeId, parameterId, c) => { c(!!parameterGet(typeId, parameterId)); },
        read: (fxId, typeId, parameterId) => {
            const wire = read(osc(fxId, typeId, parameterId), cacheKey(fxId, typeId, parameterId));
            return fromWire(typeId, parameterId)(wire);
        },
        get: (fxId, typeId, parameterId, c) => {
            const translate = fromWire(typeId, parameterId);
            const key = cacheKey(fxId, typeId, parameterId);
            return get(osc(fxId, typeId, parameterId), wire => c(translate(wire)), undefined, key);
        },
        set: (fxId, typeId, parameterId, v) => set(
            osc(fxId, typeId, parameterId),
            v,
            scalesGet(typeId, parameterId).inverted,
            undefined,
            cacheKey(fxId, typeId, parameterId)
        ),
    },
});
