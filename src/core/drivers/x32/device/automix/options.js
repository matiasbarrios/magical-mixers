// Exported
// The two groups, and the none a channel takes when it is in neither. The id is also what
// the desk stores in a channel's automix/group: 0 OFF, 1 X, 2 Y.
export const noneOption = { id: 0, name: 'None' };


export const options = [
    noneOption,
    { id: 1, name: 'X' },
    { id: 2, name: 'Y' },
];


export const automixExists = automixId => !!options[automixId] && automixId !== noneOption.id;


export const automixGet = (automixId) => {
    if (!options[automixId]) throw new Error('Unknown automix option');
    return options[automixId];
};
