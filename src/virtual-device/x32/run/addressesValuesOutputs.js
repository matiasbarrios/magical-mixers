// What the virtual X32 sends out: the signal each Out, P16 and Aux carries, and AES/EBU and
// Rec, which pick their own.
//
// A desk that does not hold an address answers 0, which reads as every choice snapping back
// to Off, so every one is held here.
//
// The main mix on Out 1–2, AES/EBU and Rec; mix buses 1–6 on Out 3–8, Aux 1–6 and P16 1–6.
// Demo values, not a capture — see addressesValues.js.


// Constants
// The mixer's own indexes in its list of signals
const OFF = 0;

const MAIN_LEFT = 1;

const MIX_ONE = 4;

// The mixer's own index for the tap after the fader
const POST = 8;

// Out 1–2 carry the main mix, Out 3–8 the first six mix buses, the rest nothing
const outSignal = (n) => {
    if (n <= 2) return MAIN_LEFT + n - 1;
    if (n <= 8) return MIX_ONE + n - 3;
    return OFF;
};

const FAMILIES = [
    { osc: 'main', count: 16, signal: outSignal },
    { osc: 'p16', count: 16, signal: n => (n <= 6 ? MIX_ONE + n - 1 : OFF) },
    { osc: 'aux', count: 6, signal: n => MIX_ONE + n - 1 },
    { osc: 'aes', count: 2, signal: n => MAIN_LEFT + n - 1 },
    { osc: 'rec', count: 2, signal: n => MAIN_LEFT + n - 1 },
];


// Exported
export const outputsValues = () => {
    const values = {};
    FAMILIES.forEach(({ osc, count, signal }) => {
        for (let n = 1; n <= count; n += 1) {
            const base = `/outputs/${osc}/${String(n).padStart(2, '0')}`;
            values[`${base}/src`] = signal(n);
            values[`${base}/pos`] = POST;
            if (osc !== 'rec') values[`${base}/invert`] = 0;
            if (osc === 'main') {
                values[`${base}/delay/on`] = 0;
                values[`${base}/delay/time`] = 0;
            }
        }
    });
    return values;
};
