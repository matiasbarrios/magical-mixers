// The send grid for the virtual X32, built rather than listed: 48 sources by 16
// destinations. Six wedges, a stereo in-ear pair, two FX sends and their Effect buses, a
// stereo drum subgroup, four orchestra subgroups, and a stereo matrix feed off the main.
//
// What each channel sends where is in its own entry in addressesValuesChannels.js.
//
// Demo values, not a capture — see addressesValues.js.


// Requirements
import { channels } from './addressesValuesChannels.js';
import { fader, pan } from './wire.js';


// Constants
const AUX_INS = 8;

const EFFECT_RETURNS = 8;

// The reverb and the delay, as left and right halves: 1L, 1R, 2L, 2R
const EFFECT_RETURNS_USED = 4;

const SECONDARY_BUSES = 16;

const MATRICES = 6;

// Positions on the desk's fader law, which is piecewise linear
const SILENT = 0; // -90 dB

const UNITY = 0.75; // 0 dB

const CENTRE = 0.5; // pan dead centre

// Tap ids, in the order the driver lists them
const PRE_LEVEL = 3;

const POST_LEVEL = 4;

const SAME_LEVEL = 5;

// What each pair of secondary buses is for on this desk. A wedge or an in-ear is fed before
// the fader so the house mix cannot move it; a subgroup is taken at the channel's own
// level, which is what makes it a subgroup.
const WEDGES = [1, 2, 3, 4, 5, 6];

const IN_EARS = [7, 8];

const SUBGROUPS = [11, 12, 13, 14, 15, 16];

const busTap = (number) => {
    if (WEDGES.includes(number) || IN_EARS.includes(number)) return PRE_LEVEL;
    if (SUBGROUPS.includes(number)) return SAME_LEVEL;
    return POST_LEVEL;
};

// The reverb send, and the stereo drum subgroup, so the image follows the main pan
const PAN_FOLLOWS = [9, 11];

// The aux inputs that reach a secondary bus: the click, for the drummer and the in-ears
const CLICK = 4;

const AUX_SENDS = {
    [CLICK]: { '4': -6, '7': 0, '8': 0 },
};

// Where each subgroup sits in the main. The drum pair is stereo and stays centred; the
// orchestra subgroups are mono, so their place on stage is their pan here.
const SUBGROUP_PAN = {
    '11': 0, '12': 0, '13': -16, '14': 0, '15': 24, '16': 0,
};

// Each half of the in-ear pair carries the same send, as one stereo bus does
const pairOf = (mix, number) => {
    if (mix[number] !== undefined) return mix[number];
    if (number === 8) return mix[7];
    return undefined;
};


// Internal
const pad = number => `${number}`.padStart(2, '0');


// Every send that lands somewhere gets a level; the rest sit switched off and silent, which
// is also what an untouched desk looks like.
const numberedSends = (
    values, osc, count, tapOf, levelOf, panOf = CENTRE
) => {
    for (let number = 1; number <= count; number += 1) {
        const level = levelOf(number);
        const prefix = `${osc}/mix/${pad(number)}`;
        values[`${prefix}/on`] = level === null ? 0 : 1;
        values[`${prefix}/level`] = level === null ? SILENT : level;
        // Pan, tap and pan following live on the odd half of each destination pair
        if (number % 2 === 1) {
            values[`${prefix}/type`] = tapOf(number);
            values[`${prefix}/pan`] = panOf;
            values[`${prefix}/panFollow`] = PAN_FOLLOWS.includes(number) ? 1 : 0;
        }
    }
};


// Where a source sits in the two mains. The mono main is unused on this desk, so every
// source is switched out of it and left at the bottom.
const mainSends = (values, osc, { inMain, pan }) => {
    values[`${osc}/mix/st`] = inMain ? 1 : 0;
    values[`${osc}/mix/pan`] = pan;
    values[`${osc}/mix/mono`] = 0;
    values[`${osc}/mix/mlevel`] = SILENT;
};


// Exported
export const sendsValues = () => {
    const values = {};

    channels.forEach(({
        number, name, family, mix = {}, pan: position = 0,
    }) => {
        const osc = `/ch/${pad(number)}`;
        const subgroup = family?.subgroup || [];
        // A channel in a subgroup reaches the main through it, never twice
        mainSends(values, osc, {
            inMain: !!name && subgroup.length === 0,
            pan: pan(position),
        });
        numberedSends(
            values, osc, SECONDARY_BUSES, busTap, (bus) => {
                if (subgroup.includes(bus)) return UNITY;
                const db = pairOf(mix, bus);
                return db === undefined ? null : fader(db);
            },
            pan(position)
        );
    });

    for (let auxIn = 1; auxIn <= AUX_INS; auxIn += 1) {
        const osc = `/auxin/${pad(auxIn)}`;
        const isLeft = auxIn % 2 === 1;
        mainSends(values, osc, { inMain: auxIn <= 2, pan: isLeft ? 0 : 1 });
        numberedSends(
            values, osc, SECONDARY_BUSES, busTap, (bus) => {
                const db = (AUX_SENDS[auxIn] || {})[bus];
                return db === undefined ? null : fader(db);
            }
        );
    }

    // The reverb and the delay come back into the house mix only, each half to its own
    // side. Sending an Effect bus on to a wedge is a choice a real desk would make per show.
    for (let fxReturn = 1; fxReturn <= EFFECT_RETURNS; fxReturn += 1) {
        const osc = `/fxrtn/${pad(fxReturn)}`;
        const isLeft = fxReturn % 2 === 1;
        mainSends(values, osc, {
            inMain: fxReturn <= EFFECT_RETURNS_USED,
            pan: isLeft ? 0 : 1,
        });
        numberedSends(
            values, osc, SECONDARY_BUSES, busTap, () => null
        );
    }

    // A wedge, an in-ear or an FX send has no business in the house mix; a subgroup does.
    for (let bus = 1; bus <= SECONDARY_BUSES; bus += 1) {
        const osc = `/bus/${pad(bus)}`;
        const isSubgroup = SUBGROUPS.includes(bus);
        mainSends(values, osc, {
            inMain: isSubgroup,
            pan: isSubgroup ? pan(SUBGROUP_PAN[bus]) : CENTRE,
        });
        numberedSends(
            values, osc, MATRICES, () => POST_LEVEL, () => null
        );
    }

    // The matrices carry a stereo feed off the main: a recording, or a delay tower
    ['st', 'm'].forEach((main) => {
        const osc = `/main/${main}`;
        numberedSends(
            values, osc, MATRICES, () => POST_LEVEL, (number) => {
                if (main === 'st' && [1, 2].includes(number)) return UNITY;
                return null;
            }
        );
    });
    values['/main/st/mix/pan'] = CENTRE;

    return values;
};
