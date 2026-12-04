// The desk's own settings for the virtual X32.
//
// The emulator's values where it answers, as the integers and 0 to 1 floats the desk sends.
// Filled in here: the confirmations, Go to the next scene, safe main levels and show
// control, plus a display, lamp and network a desk could be at.
//
// Demo values, not a capture — see addressesValues.js.


// Exported
export const configurationValues = () => ({
    // Display and lamp, each one on a step of its range: the screen at 70 %, the channel
    // displays at 50 % contrast, the LEDs and the lamp at 50 %, and the lamp off.
    '/-prefs/bright': 0.666667,
    '/-prefs/lcdcont': 0.5,
    '/-prefs/ledbright': 0.444444,
    '/-prefs/lampon': 0,
    '/-prefs/lamp': 0.444444,

    // Audio, with the oscillator off, at the bottom of its level and on 20 Hz, as the
    // emulator has it
    '/-prefs/clockrate': 0,
    '/-prefs/clocksource': 0,
    '/config/linkcfg/hadly': 0,
    '/config/linkcfg/eq': 0,
    '/config/linkcfg/dyn': 0,
    '/config/linkcfg/fdrmute': 0,
    '/config/mono/mode': 0,
    '/config/mono/link': 0,
    '/-stat/osc/on': 0,
    '/config/osc/level': 0,
    '/config/osc/f1': 0,
    '/config/osc/f2': 0,
    '/config/osc/fsel': 0,
    '/config/osc/type': 0,
    '/config/osc/dest': 0,

    // Mute system
    '/-prefs/hardmute': 0,
    '/-prefs/dcamute': 0,
    '/-prefs/invertmutes': 0,

    // Preferences. Not answered by the emulator: the three confirmations, on, Go staying
    // on the scene, main levels not kept, and show control on scenes.
    '/-prefs/scene_advance': 0,
    '/-prefs/safe_masterlevels': 0,
    '/-prefs/show_control': 1,
    '/-prefs/clockmode': 0,
    '/-prefs/confirm_general': 1,
    '/-prefs/confirm_overwrite': 1,
    '/-prefs/confirm_sceneload': 1,
    '/-prefs/viewrtn': 0,
    '/-prefs/selfollowsbank': 0,
    '/-prefs/autosel': 0,

    // Preamps: no bit set
    '/-prefs/haflags': 0,

    // A fixed address on a home network. The emulator answers 192.168.1.33 with a zero
    // mask and gateway, which no desk could be reached at.
    '/-prefs/ip/dhcp': 0,
    '/-prefs/ip/addr/0': 192,
    '/-prefs/ip/addr/1': 168,
    '/-prefs/ip/addr/2': 1,
    '/-prefs/ip/addr/3': 33,
    '/-prefs/ip/mask/0': 255,
    '/-prefs/ip/mask/1': 255,
    '/-prefs/ip/mask/2': 255,
    '/-prefs/ip/mask/3': 0,
    '/-prefs/ip/gateway/0': 192,
    '/-prefs/ip/gateway/1': 168,
    '/-prefs/ip/gateway/2': 1,
    '/-prefs/ip/gateway/3': 1,

    // MIDI: remote off, Mackie Control over the MIDI jacks, nothing enabled
    '/-prefs/remote/enable': 0,
    '/-prefs/remote/protocol': 0,
    '/-prefs/remote/port': 0,
    '/-prefs/remote/ioenable': 0,

    // Card. The demo has an X-USB, so only USBmode shows; its value lives in the flat
    // table with the card type. The rest are the emulator's, for a card swapped in.
    '/-prefs/card/UFifc': 0,
    '/-prefs/card/UFmode': 0,
    '/-prefs/card/ADATwc': 0,
    '/-prefs/card/ADATsync': 0,
    '/-prefs/card/MADImode': 0,
    '/-prefs/card/MADIin': 0,
    '/-prefs/card/MADIout': 0,
    '/-prefs/card/MADIsrc': 0,
    '/-prefs/card/URECsdsel': 0,
    '/-prefs/card/URECtracks': 0,
    '/-prefs/card/URECplayb': 0,
    '/-prefs/card/URECrout': 0,
});
