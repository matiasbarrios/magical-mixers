// Requirements
import { absentMeter, absentOption, absentParameter } from '../../../helpers/absent.js';


// Constants
const emptyArray = [];


// Internal
// For a parameter the schema declares read only: answering a `set` it does not declare is
// drift too.
const absentReadOnly = () => {
    const { has, read, get } = absentParameter();
    return { has, read, get };
};


// Exported
export const absentFeatures = () => ({
    aes50: {
        has: (c) => { c(false); },
        options: emptyArray,
        connected: absentReadOnly(),
        name: absentReadOnly(),
    },
    card: {
        has: (c) => { c(false); },
        name: absentReadOnly(),
        inputs: absentReadOnly(),
        outputs: absentReadOnly(),
    },
    patchbay: {
        has: (c) => { c(false); },
        options: emptyArray,
        source: absentOption(),
        playback: absentParameter(),
        patchInOut: {
            has: (c) => { c(false); },
            options: emptyArray,
            input: absentReadOnly(),
            talkback: absentReadOnly(),
        },
        patchOutIn: {
            has: (c) => { c(false); },
            options: emptyArray,
            source: absentOption(),
            tap: absentOption(),
            outputs: absentReadOnly(),
            volume: absentMeter(),
            polarity: absentParameter(),
            delay: {
                has: absentParameter().has,
                on: absentParameter(),
                time: { ...absentParameter(), minimum: 0, maximum: 0 },
            },
        },
    },
    show: {
        has: (c) => { c(false); },
        name: absentParameter(),
        position: absentReadOnly(),
        scope: {
            has: (c) => { c(false); },
            on: absentParameter(),
            options: emptyArray,
        },
        cue: {
            has: (c) => { c(false); },
            options: emptyArray,
            name: absentParameter(),
            order: absentParameter(),
            skip: absentParameter(),
            scene: absentParameter(),
            snippet: absentParameter(),
            active: absentReadOnly(),
            erase: () => {},
            load: () => {},
        },
    },
    snippet: {
        has: (c) => { c(false); },
        options: emptyArray,
        name: absentParameter(),
        scope: {
            has: (snippetId, c) => { c(false); },
            on: absentParameter(),
            options: () => emptyArray,
        },
        active: absentReadOnly(),
        save: () => {},
        erase: () => {},
        load: () => {},
    },
    talkback: {
        has: (c) => { c(false); },
        options: emptyArray,
        enabled: absentParameter(),
        source: absentOption(),
        on: absentParameter(),
        latch: absentParameter(),
        dim: absentParameter(),
        level: {
            ...absentParameter(),
            minimum: 0,
            maximum: 0,
        },
        to: {
            has: (talkbackId, c) => { c(false); },
            on: absentParameter(),
            options: () => emptyArray,
        },
    },
});
