// Requirements
import { name } from './name.js';
import { inputs } from './inputs.js';
import { outputs } from './outputs.js';


// Exported
// The expansion card: which one is in the slot, and how many of the 32 Card Inputs and Card
// Outputs it carries. Every model has the slot; an empty one answers an empty name and no
// channels.
export const card = ({ read, get }) => ({
    has: (c) => { c(true); },
    name: name({ read, get }),
    inputs: inputs({ read, get }),
    outputs: outputs({ read, get }),
});
