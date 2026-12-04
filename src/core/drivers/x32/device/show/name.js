// Constants
// The desk holds one show at a time, so there is nothing to index here.
const ADDRESS = '/-show/showfile/show/name';


// Exported
export const name = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    read: () => read(ADDRESS),
    get: c => get(ADDRESS, c),
    set: v => set(ADDRESS, v),
});
