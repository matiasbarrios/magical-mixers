// Exported
// Eight groups, numbered the way the desk numbers them. Ids start at 0, so DCA 1 is
// id 0 and also bit 0 of a bus's DCA map.
export const options = [
    { id: 0, number: '1' },
    { id: 1, number: '2' },
    { id: 2, number: '3' },
    { id: 3, number: '4' },
    { id: 4, number: '5' },
    { id: 5, number: '6' },
    { id: 6, number: '7' },
    { id: 7, number: '8' },
];


export const dcaExists = dcaId => !!options[dcaId];


export const dcaGet = (dcaId) => {
    if (!options[dcaId]) throw new Error('Unknown DCA option');
    return options[dcaId];
};


export const dcaOsc = dcaId => `/dca/${dcaGet(dcaId).number}`;
