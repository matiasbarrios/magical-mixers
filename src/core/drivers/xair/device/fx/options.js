// Exported
export const options = [
    {
        id: 0, name: 'FX 1', number: '1', busIds: [17],
    },
    {
        id: 1, name: 'FX 2', number: '2', busIds: [18],
    },
    {
        id: 2, name: 'FX 3', number: '3', busIds: [19],
    },
    {
        id: 3, name: 'FX 4', number: '4', busIds: [20],
    },
];


export const fxGet = (fxId) => {
    if (!options[fxId]) throw new Error('Unknown fx');
    return options[fxId];
};


export const fxOsc = (fxId) => {
    const fx = fxGet(fxId);
    return `/fx/${fx.number}/`;
};
