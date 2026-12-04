// Requirements
import { binaryToBoolean, booleanToBinary } from '../../../../helpers/values.js';
import { isOwn, outputGet, outputOwnOsc } from './options.js';


// Internal
// Of the Outputs that pick their own signal, AES/EBU can invert it and Rec cannot. The
// rest are inverted at the Out, P16 or Aux that feeds them.
const hasPolarity = outputId => isOwn(outputId) && outputGet(outputId)?.type === 'aes';

const osc = outputId => `${outputOwnOsc(outputId)}/invert`;


// Exported
export const polarity = ({ read, get, set }) => ({
    has: (outputId, c) => { c(hasPolarity(outputId)); },
    read: (outputId) => {
        const v = read(osc(outputId));
        return v === undefined || v === null ? undefined : binaryToBoolean(v);
    },
    get: (outputId, c) => get(osc(outputId), c, binaryToBoolean),
    set: (outputId, v) => { if (hasPolarity(outputId)) set(osc(outputId), v, booleanToBinary); },
});
