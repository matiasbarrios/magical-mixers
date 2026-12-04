// Internal
// Every model in the family speaks the same OSC tree. They differ in physical I/O, which
// is expressed with `models` in the options tables.
const normalize = (model) => {
    if (typeof model !== 'string') return null;
    const trimmed = model.trim().toUpperCase().replace(/[\s_]+/g, '-');
    return trimmed.length ? trimmed : null;
};


// A reported name may carry a suffix, a revision or no separator at all. Known names win,
// anything else falls back to the base model of its brand.
const aliases = {
    X32: 'X32',
    'X32-COMPACT': 'X32-COMPACT',
    'X32-RACK': 'X32-RACK',
    'X32-PRODUCER': 'X32-PRODUCER',
    'X32-CORE': 'X32-CORE',
    X32C: 'X32-COMPACT',
    X32P: 'X32-PRODUCER',
    X32RACK: 'X32-RACK',
    X32CORE: 'X32-CORE',
    M32: 'M32',
    'M32-LIVE': 'M32',
    M32R: 'M32R',
    'M32-R': 'M32R',
    M32C: 'M32C',
    'M32-C': 'M32C',
};

// Longest first, so X32RACK is not taken for X32
const aliasesLongestFirst = Object.keys(aliases).sort((a, b) => b.length - a.length);


// Exported
export const modelsX32 = ['X32', 'X32-COMPACT', 'X32-RACK', 'X32-PRODUCER', 'X32-CORE'];


export const modelsM32 = ['M32', 'M32R', 'M32C'];


export const modelsSupported = [...modelsX32, ...modelsM32];


export const modelResolve = (model) => {
    const normalized = normalize(model);
    if (!normalized) return null;
    const alias = aliasesLongestFirst.find(name => normalized.startsWith(name));
    if (alias) return aliases[alias];
    if (normalized.startsWith('X32')) return 'X32';
    if (normalized.startsWith('M32')) return 'M32';
    return null;
};


export const modelIsSupported = model => modelResolve(model) !== null;


export const modelBrand = model => (model.startsWith('X') ? 'Behringer' : 'Midas');
