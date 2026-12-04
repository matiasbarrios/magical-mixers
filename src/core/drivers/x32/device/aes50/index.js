// Requirements
import { connected } from './connected.js';
import { name } from './name.js';
import { PORTS } from './options.js';


// Exported
// The two AES50 ports: whether anything is connected, and what. Their 48 slots are Inputs
// and Outputs either way, so this is what says one leads nowhere.
export const aes50 = ({ read, get }) => ({
    has: (c) => { c(true); },
    options: PORTS.map(id => ({ id })),
    connected: connected({ read, get }),
    name: name({ read, get }),
});
