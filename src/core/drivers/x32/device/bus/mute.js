// Requirements
import {
    binaryToBoolean, booleanToBinary, notBinaryToBoolean, notBooleanToBinary,
} from '../../../../helpers/values.js';
import { busOsc, busIsOfType } from './options.js';


// Internal
// Every bus but the monitor stores "on", so an unmuted one reads 1 and the domain value
// inverts it. The monitor bus stores its own mute, which does not invert.
const osc = (busId) => {
    if (busIsOfType(busId, 'monitor')) return `${busOsc(busId)}/mute`;
    return `${busOsc(busId)}/mix/on`;
};

const getTranslate = busId => (busIsOfType(busId, 'monitor') ? binaryToBoolean : notBinaryToBoolean);

const setTranslate = busId => (busIsOfType(busId, 'monitor') ? booleanToBinary : notBooleanToBinary);


// Exported
export const mute = ({ read, get, set }) => ({
    has: (busId, c) => { c(!!busOsc(busId)); },
    read: busId => read(osc(busId)),
    get: (busId, c) => {
        const onGotten = () => { c(read(osc(busId))); };
        return get(osc(busId), onGotten, getTranslate(busId));
    },
    set: (busId, v) => set(osc(busId), v, setTranslate(busId)),
});
