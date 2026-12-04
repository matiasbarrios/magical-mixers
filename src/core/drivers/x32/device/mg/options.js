// Exported
// Six groups, numbered the way the desk numbers them. Ids start at 0, so group 1 is id 0
// and also bit 0 of a bus's mute map.
export const options = [
    { id: 0, number: '1' },
    { id: 1, number: '2' },
    { id: 2, number: '3' },
    { id: 3, number: '4' },
    { id: 4, number: '5' },
    { id: 5, number: '6' },
];


export const mgExists = mgId => !!options[mgId];


export const mgGet = (mgId) => {
    if (!options[mgId]) throw new Error('Unknown mute group option');
    return options[mgId];
};
