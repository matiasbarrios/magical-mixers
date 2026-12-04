// Requirements
import { chainPartParameter } from './options.js';


// Exported
export const connected = ({ read, get }) => chainPartParameter(read, get, boxes => boxes.length > 0);
