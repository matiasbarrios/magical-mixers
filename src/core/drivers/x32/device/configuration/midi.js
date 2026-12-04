// Requirements
import { bitSetting, selectSetting, switchSetting } from './setting.js';


// Constants
const IO_ADDRESS = '/-prefs/remote/ioenable';

// In bit order. The first three are the ports MIDI goes through, the rest what travels.
const IO_BITS = [
    ['midiPorts', 'MIDI in and out'],
    ['cardMidi', 'Card MIDI'],
    ['rtpMidi', 'RTP MIDI'],
    ['rxProgramChange', 'Receive program changes'],
    ['txProgramChange', 'Send program changes'],
    ['rxFaderCc', 'Receive fader CC'],
    ['txFaderCc', 'Send fader CC'],
    ['rxMuteCc', 'Receive mute CC'],
    ['txMuteCc', 'Send mute CC'],
    ['rxPanCc', 'Receive pan CC'],
    ['txPanCc', 'Send pan CC'],
    ['oscOverSysex', 'OSC over MIDI SysEx'],
    ['xTouchMidi', 'X-Touch over MIDI'],
    ['xTouchEthernet', 'X-Touch over Ethernet'],
];


// Exported
// What the desk calls Remote: MIDI in general, and the desk as a DAW controller.
export const midi = (io) => {
    const bit = bitSetting(io);
    return {
        remote: switchSetting(io)('/-prefs/remote/enable', 'Remote control of a DAW'),
        remoteProtocol: selectSetting(io)('/-prefs/remote/protocol', 'Remote protocol', ['Mackie Control', 'HUI', 'Generic CC']),
        remotePort: selectSetting(io)('/-prefs/remote/port', 'Remote port', ['MIDI in and out', 'Card MIDI', 'RTP MIDI']),
        ...Object.fromEntries(IO_BITS.map(([id, name], i) => [id, bit(IO_ADDRESS, i, name)])),
    };
};
