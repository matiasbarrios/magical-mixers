// Requirements
import { chainPartParameter } from './options.js';


// Exported
export const name = ({ read, get }) => chainPartParameter(read, get, boxes => boxes.join(', '));
