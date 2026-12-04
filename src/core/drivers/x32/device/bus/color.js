// Requirements
import { busIsOfType, busOsc } from './options.js';


// Constants
// The desk's sixteen colors are the hues the app already paints, then the same hues
// inverted on the scribble. The inverted row uses the border names, which the screen
// already draws as the plain hue. Inverted off has no hue of its own, so it uses gray.
const options = [
    { id: 0, name: 'none' },
    { id: 1, name: 'red' },
    { id: 2, name: 'green' },
    { id: 3, name: 'yellow' },
    { id: 4, name: 'blue' },
    { id: 5, name: 'magenta' },
    { id: 6, name: 'cyan' },
    { id: 7, name: 'white' },
    { id: 8, name: 'gray' },
    { id: 9, name: 'red border' },
    { id: 10, name: 'green border' },
    { id: 11, name: 'yellow border' },
    { id: 12, name: 'blue border' },
    { id: 13, name: 'magenta border' },
    { id: 14, name: 'cyan border' },
    { id: 15, name: 'white border' },
];


// Internal
const osc = busId => `${busOsc(busId)}/config/color`;

const colorHas = busId => !!busOsc(busId) && !busIsOfType(busId, 'monitor');


// Exported
export const color = ({ read, get, set }) => ({
    has: (busId, c) => { c(colorHas(busId)); },
    read: busId => read(osc(busId)),
    get: (busId, c) => get(osc(busId), c),
    set: (busId, v) => set(osc(busId), v),
    options: _busId => options,
    defaultOption: _busId => options[0],
});


export { options as colorOptions };
