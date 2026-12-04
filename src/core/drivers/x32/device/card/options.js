// Constants
const TYPE_ADDRESS = '/-stat/xcardtype';

const USB_MODE_ADDRESS = '/-prefs/card/USBmode';

const UF_MODE_ADDRESS = '/-prefs/card/UFmode';

const MADI_OUT_ADDRESS = '/-prefs/card/MADIout';

// Every card moves 32 channels each way at most, which is also how many Card Inputs and
// Card Outputs the mixer lists.
const FULL = 32;

// Modes are written as the desk names them, A in / B out, from the computer's side: 8 in /
// 32 out is thirty two tracks into the desk. So A counts Card Outputs and B counts Card
// Inputs.
const mode = (toCard, fromCard) => ({ outputs: toCard, inputs: fromCard });

const USB_MODES = [
    mode(32, 32), mode(16, 16), mode(32, 8), mode(8, 32), mode(8, 8), mode(2, 2),
];

const UF_MODES = [mode(32, 32), mode(16, 16), mode(32, 8), mode(8, 32)];

// The MADI card always takes 32 of its 56 or 64 channels in. Out it can be switched off.
const MADI_OUT_OFF = 0;

const madi = {
    address: MADI_OUT_ADDRESS,
    channels: out => mode(Number(out) === MADI_OUT_OFF ? 0 : FULL, FULL),
};

const fromModes = (address, modes) => ({ address, channels: v => modes[Number(v)] });

const usb = fromModes(USB_MODE_ADDRESS, USB_MODES);

const uf = fromModes(UF_MODE_ADDRESS, UF_MODES);

const fixed = { address: null, channels: () => mode(FULL, FULL) };

const empty = { address: null, channels: () => mode(0, 0) };


// Listed by the value /-stat/xcardtype reports, with how to tell how many channels the card
// carries. Only the X-USB and X-UF modes are in the manual. The other USB cards are assumed
// to share the X-USB modes, and the network cards to carry 32 both ways.
const CARDS = [
    { name: '', ...empty },
    { name: 'X-UF', ...uf },
    { name: 'X-USB', ...usb },
    { name: 'X-DANTE', ...fixed },
    { name: 'X-ADAT', ...fixed },
    { name: 'X-MADI', ...madi },
    { name: 'DN32-USB', ...usb },
    { name: 'DN32-DANTE', ...fixed },
    { name: 'DN32-ADAT', ...fixed },
    { name: 'DN32-MADI', ...madi },
    { name: 'X-LIVE', ...usb },
    { name: 'X-WSG', ...fixed },
];


// A type this table does not know is still a card, a newer one. It keeps its number as a
// name and is taken to carry all 32, rather than hiding channels that may well be there.
const cardOf = type => CARDS[Number(type)] || { name: `${type}`, ...fixed };


// Exported
export { TYPE_ADDRESS };


// The one other address the card in the slot depends on, if any. Only that one is asked
// for: a desk without a MADI card has no reason to answer for one.
export const cardModeAddress = (read) => {
    const type = read(TYPE_ADDRESS);
    if (type === undefined || type === null) return null;
    return cardOf(type).address;
};


// The name of the card a type stands for: empty for an empty slot, and undefined while the
// mixer has not said.
export const cardNameOf = (type) => {
    if (type === undefined || type === null) return undefined;
    return cardOf(type).name;
};


export const cardRead = (read) => {
    const type = read(TYPE_ADDRESS);
    if (type === undefined || type === null) return undefined;
    const card = cardOf(type);
    const v = card.address ? read(card.address) : null;
    if (v === undefined) return undefined;
    const channels = card.channels(v);
    if (!channels) return undefined;
    return { name: card.name, ...channels };
};


// One part of what the card says about itself, shared by `name`, `inputs` and `outputs`.
// Some cards need one more address that only the type names, so that listener moves with
// the type. A part is passed on only when it changed.
export const cardPartParameter = (read, get, key) => {
    const value = () => cardRead(read)?.[key];
    return {
        has: (c) => { c(true); },
        read: value,
        get: (c) => {
            let last;
            let modeAddress = null;
            let modeOff = null;
            const answer = () => {
                const address = cardModeAddress(read);
                if (address !== modeAddress) {
                    if (modeOff) modeOff();
                    modeAddress = address;
                    modeOff = address ? get(address, answer) : null;
                }
                const v = value();
                if (v === undefined || v === last) return;
                last = v;
                c(v);
            };
            const typeOff = get(TYPE_ADDRESS, answer);
            answer();
            return () => {
                if (typeOff) typeOff();
                if (modeOff) modeOff();
            };
        },
    };
};
