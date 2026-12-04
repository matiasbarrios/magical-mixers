// Requirements
import { sourceOptions } from './options.js';


// Constants
const ADDRESS = '/config/talk/source';


// Exported
export const source = ({ read, get, set }) => ({
    has: (c) => { c(true); },
    read: () => read(ADDRESS),
    get: c => get(ADDRESS, c),
    set: v => set(ADDRESS, v),
    options: () => sourceOptions,
    defaultOption: () => sourceOptions[0],
});
