// An X Air desk as a demo, laid over the X18 capture in data.json. The capture stays as the
// desk answered it, because it is what tells us how real hardware replies.
//
// Each desk passes its own layout: which captured channel goes on each of its channels, in
// stage plot order. A channel moves with everything the engineer set on it: name, headamp,
// EQ, gate, compressor and sends. Its source stays on the input that shares its new number,
// which is where the desk ships. A few leftovers of the capture that would only confuse are
// put right, and the colors, Dcas and mute groups follow the families.


// Constants
// Bound to the input, not to what is plugged into it
const STAYS = ['/config/insrc'];

const COLOR = {
    red: 1, green: 2, yellow: 3, blue: 4, magenta: 5, cyan: 6, white: 7, gray: 8,
};

// Dca and mute group numbers, the same four on both
const GROUP = {
    drums: 1, band: 2, vocals: 3, fx: 4,
};

const FAMILIES = {
    drums: { color: COLOR.red, group: GROUP.drums },
    bass: { color: COLOR.yellow, group: GROUP.band },
    guitars: { color: COLOR.green, group: GROUP.band },
    keys: { color: COLOR.cyan, group: GROUP.band },
    sax: { color: COLOR.magenta, group: GROUP.band },
    vocals: { color: COLOR.white, group: GROUP.vocals },
};

// Name, color and level of each Dca
const DCA = {
    [GROUP.drums]: ['Drums', COLOR.red, 0.75],
    [GROUP.band]: ['Band', COLOR.green, 0.7],
    [GROUP.vocals]: ['Vocals', COLOR.white, 0.75],
    [GROUP.fx]: ['FX', COLOR.blue, 0.65],
};

// Every X Air has four wedge buses; the X18 and XR16 have two more
const WEDGES = ['01', '02', '03', '04'];

const EFFECT_RETURNS = [1, 2, 3, 4];

// Positions on the desk's fader law
const UNITY = 0.75; // 0 dB
const SILENT = 0;

// Send taps, in the order the desk lists them
const SAME_LEVEL = 5;

// The X18's drum subgroup: buses 5 and 6, linked
const SUBGROUP = ['05', '06'];


// Internal
const pad = number => `${number}`.padStart(2, '0');

const bit = group => 2 ** (group - 1);

// Layout entries with their channel number, from 1
const numbered = layout => layout.map((entry, i) => ({ ...entry, channel: i + 1 }));


// Every captured address of a channel and of its headamp, under the new number
const moved = (capture, layout) => {
    const values = {};
    numbered(layout).forEach(({ channel, from }) => {
        const target = `/ch/${pad(channel)}`;
        const source = `/ch/${pad(from)}`;
        Object.keys(capture)
            .filter(address => address.startsWith(`${source}/`))
            .forEach((address) => {
                const rest = address.slice(source.length);
                if (STAYS.includes(rest)) return;
                values[`${target}${rest}`] = capture[address];
            });
        values[`/headamp/${pad(channel)}/gain`] = capture[`/headamp/${pad(from)}/gain`];
    });
    return values;
};


// What the capture left that a demo should not show, and the stereo pairs of this layout
const tidied = (values, layout) => {
    numbered(layout).forEach(({
        channel, family, condenser, fix = {},
    }) => {
        const osc = `/ch/${pad(channel)}`;
        // The captured phantom follows no microphone; only the condensers need it
        values[`/headamp/${pad(channel)}/phantom`] = condenser ? 1 : 0;
        // A channel with nothing on it sends nowhere
        if (!family) WEDGES.forEach((bus) => { values[`${osc}/mix/${bus}/level`] = SILENT; });
        Object.entries(fix).forEach(([rest, value]) => { values[`${osc}/${rest}`] = value; });
    });

    for (let odd = 1; odd < layout.length; odd += 2) {
        const pair = `${odd}-${odd + 1}`;
        values[`/config/chlink/${pair}`] = layout[odd - 1].linked ? 1 : 0;
    }
};


// Drums out of the main and into buses 5-6, linked, which go to the main at unity. A
// subgroup takes the channel at its own level, so the tap is the same level.
const drumSubgroup = (values, layout) => {
    values['/config/buslink/5-6'] = 1;
    values['/bus/5/config/name'] = 'Drums L';
    values['/bus/6/config/name'] = 'Drums R';
    ['5', '6'].forEach((bus) => {
        values[`/bus/${bus}/config/color`] = COLOR.red;
        values[`/bus/${bus}/mix/fader`] = UNITY;
        values[`/bus/${bus}/mix/lr`] = 1;
        values[`/bus/${bus}/mix/on`] = 1;
    });

    numbered(layout).forEach(({ channel, family }) => {
        const osc = `/ch/${pad(channel)}`;
        const isDrum = family === 'drums';
        if (isDrum) values[`${osc}/mix/lr`] = 0;
        SUBGROUP.forEach((bus) => {
            values[`${osc}/mix/${bus}/level`] = isDrum ? UNITY : SILENT;
            values[`${osc}/mix/${bus}/tap`] = SAME_LEVEL;
        });
        // The pair takes its pan from the odd bus, as the channel sits in the main
        values[`${osc}/mix/${SUBGROUP[0]}/pan`] = values[`${osc}/mix/pan`];
    });
};


// Colors by family: wedges in gray, the FX in blue, the main in white
const colored = (values, layout) => {
    numbered(layout).forEach(({ channel, family }) => {
        values[`/ch/${pad(channel)}/config/color`] = family ? FAMILIES[family].color : 0;
    });
    [1, 2, 3, 4].forEach((bus) => { values[`/bus/${bus}/config/color`] = COLOR.gray; });
    EFFECT_RETURNS.forEach((rtn) => { values[`/rtn/${rtn}/config/color`] = COLOR.blue; });
    values['/lr/config/color'] = COLOR.white;
};


// One Dca and one mute group per family, all four released
const grouped = (values, layout) => {
    Object.entries(DCA).forEach(([dca, [name, color, level]]) => {
        values[`/dca/${dca}/config/name`] = name;
        values[`/dca/${dca}/config/color`] = color;
        values[`/dca/${dca}/fader`] = level;
        values[`/dca/${dca}/on`] = 1;
        values[`/config/mute/${dca}`] = 0;
    });
    numbered(layout).forEach(({ channel, family }) => {
        const bits = family ? bit(FAMILIES[family].group) : 0;
        values[`/ch/${pad(channel)}/grp/dca`] = bits;
        values[`/ch/${pad(channel)}/grp/mute`] = bits;
    });
    EFFECT_RETURNS.forEach((rtn) => {
        values[`/rtn/${rtn}/grp/dca`] = bit(GROUP.fx);
        values[`/rtn/${rtn}/grp/mute`] = bit(GROUP.fx);
    });
};


// Exported
// `subgroup` sends the drums through buses 5-6, which only the X18 and XR16 have
export const demoValues = (capture, { layout, subgroup = false }) => {
    const values = { ...capture, ...moved(capture, layout) };
    tidied(values, layout);
    if (subgroup) drumSubgroup(values, layout);
    colored(values, layout);
    grouped(values, layout);
    return values;
};


// The captured channels as the band uses them. A desk picks from these for its layout.
// The kick's EQ was left off and the overheads carried a gate; the snare sat at -56 dB in a
// wedge; the drummer did not hear the kit.
export const CAPTURED = {
    kick: {
        from: 6, family: 'drums', fix: { 'eq/on': 1, 'mix/04/level': 0.65 },
    },
    snare: {
        from: 9, family: 'drums', fix: { 'mix/02/level': SILENT, 'mix/04/level': 0.6 },
    },
    ohLeft: {
        from: 7, family: 'drums', condenser: true, linked: true,
        fix: { 'config/name': 'OH L', 'gate/on': 0 },
    },
    ohRight: {
        from: 8, family: 'drums', condenser: true, fix: { 'config/name': 'OH R', 'gate/on': 0 },
    },
    congas: { from: 13, family: 'drums' },
    tambourine: { from: 12, family: 'drums', condenser: true },
    bass: { from: 5, family: 'bass' },
    guitar1: { from: 3, family: 'guitars' },
    guitar2: { from: 4, family: 'guitars' },
    synth: { from: 10, family: 'keys' },
    sax: { from: 11, family: 'sax' },
    vocal1: { from: 1, family: 'vocals' },
    vocal2: { from: 2, family: 'vocals' },
    unused14: { from: 14 },
    unused15: { from: 15 },
    unused16: { from: 16 },
};
