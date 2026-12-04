// The desk's own scales, so the demo values can be written in dB, Hz and ms. Each result is
// rounded to the steps the desk itself moves in: a value between two steps is one the desk
// never sends.


// Internal
const snap = (decimal, steps) => Number((Math.round(decimal * steps) / steps).toFixed(6));

const linear = (minimum, maximum, steps) => v => snap((v - minimum) / (maximum - minimum), steps);

const logarithmic = (minimum, maximum, steps) => (v) => {
    const decimal = Math.log(v / minimum) / Math.log(maximum / minimum);
    return snap(decimal, steps);
};

// Piecewise linear over four segments, the same law the driver reads back
const faderDecimal = (db) => {
    if (db <= -90) return 0;
    if (db < -60) return (db + 90) / 480;
    if (db < -30) return (db + 70) / 160;
    if (db < -10) return (db + 50) / 80;
    if (db < 10) return (db + 30) / 40;
    return 1;
};


// Exported
export const fader = db => snap(faderDecimal(db), 1023);

// -100 is hard left, 100 hard right, in steps of two
export const pan = linear(-100, 100, 100);

export const headampGain = linear(-12, 60, 144);

export const lowCutFrequency = logarithmic(20, 400, 100);

export const eqFrequency = logarithmic(20, 20000, 200);

export const eqGain = linear(-15, 15, 120);

// The desk runs Q downwards: the widest sits at the bottom of the wire
export const eqQ = logarithmic(10, 0.3, 71);

export const gateThreshold = linear(-80, 0, 160);

export const gateRange = linear(3, 60, 57);

export const compressorThreshold = linear(-60, 0, 120);

export const compressorKnee = linear(0, 5, 5);

export const compressorGain = linear(0, 24, 48);

export const attack = linear(0, 120, 120);

export const hold = logarithmic(0.02, 2000, 100);

export const release = logarithmic(5, 4000, 100);
