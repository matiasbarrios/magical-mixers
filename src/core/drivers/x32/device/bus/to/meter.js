// Requirements
import { panAndLevelApply } from '../../../../../helpers/panLevel.js';
import { dbAbsoluteMinimum, pad } from '../../../../../helpers/values.js';
import { mute as busMute } from '../mute.js';
import { monitorTapIsPostLevel, monitorTapOsc } from '../monitor.js';
import { busGet, busOsc } from '../options.js';
import { level as toLevel } from './level.js';
import { on as toOn } from './on.js';
import { pan as toPan } from './pan.js';
import { levelShared, route, routeHas } from './options.js';


// Constants
// The send taps, by the id the desk stores. Only after the fader is a reading of its own;
// every tap ahead of it is read before the fader, which the desk measures right after the
// trim. The same level tap is the source's own fader.
const TAP_POST_LEVEL = 4;

const TAP_SAME_LEVEL = 5;


// Internal
// The tap of a numbered send sits on the odd destination of its pair and governs both
const tapOsc = (busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r || r.kind !== 'numbered') return null;
    const number = Number(busGet(busIdTo).number);
    const head = number % 2 === 1 ? number : number - 1;
    return `${busOsc(busIdFrom)}/mix/${pad(head)}/type`;
};


// Which reading the send starts from, and whether it already carries the send's level
//   pre       before the fader
//   post      after the fader
//   sameLevel after the fader, which already is the send's level
const readingOf = (read, busIdFrom, busIdTo) => {
    const r = route(busIdFrom, busIdTo);
    if (!r) return null;
    if (r.kind === 'monitor') {
        return monitorTapIsPostLevel(read(monitorTapOsc(busIdFrom))) ? 'post' : 'pre';
    }
    // Sending to a main is the source's own fader and pan, which `received` puts back
    if (r.kind === 'main' || r.kind === 'mono') return 'pre';
    const tap = read(tapOsc(busIdFrom, busIdTo));
    if (tap === TAP_SAME_LEVEL) return 'sameLevel';
    if (tap === TAP_POST_LEVEL) return 'post';
    return 'pre';
};


// Keeps the latest value of a parameter for as long as it says it has one
const follow = (feature, args, initial) => {
    let value = initial;
    let offGet = null;
    const offHas = feature.has(...args, (has) => {
        if (offGet) offGet();
        offGet = null;
        value = initial;
        if (has) offGet = feature.get(...args, (v) => { value = v; });
    });
    return {
        value: () => value,
        off: () => {
            if (typeof offHas === 'function') offHas();
            if (offGet) offGet();
        },
    };
};


const meterHas = (busIdFrom, busIdTo) => routeHas(busIdFrom, busIdTo)
    && (route(busIdFrom, busIdTo).kind !== 'monitor' || monitorTapOsc(busIdFrom) !== null);


const silence = v => (Array.isArray(v) ? v.map(() => dbAbsoluteMinimum) : dbAbsoluteMinimum);


// `received` picks what the meter answers. False is the signal the source carries, as the
// tap delivers it. True is the share that lands on the destination: the send's switch,
// level and pan, and the source's mute, applied on top.
const meterGet = ({
    read, get, set, subscribe, received,
}) => {
    // A screen of sends shows many sources at once, so they share one subscription
    const levels = levelShared({
        read, get, set, subscribe,
    });
    const mute = busMute({ read, get, set });
    const on = toOn({ read, get, set });
    const sendLevel = toLevel({ read, get, set });
    const sendPan = toPan({ read, get, set });
    const apply = panAndLevelApply(sendPan.minimum, sendPan.maximum);

    return (busIdFrom, busIdTo, callback) => {
        if (!meterHas(busIdFrom, busIdTo)) return () => {};
        const toMonitor = route(busIdFrom, busIdTo).kind === 'monitor';
        const args = [busIdFrom, busIdTo];

        // The monitor hears a solo as it is, whatever the source's mute
        const followers = (received && !toMonitor) ? {
            muted: follow(mute, [busIdFrom], false),
            on: follow(on, args, true),
            level: follow(sendLevel, args, 0),
            pan: follow(sendPan, args, 0),
        } : null;

        let reading = null;
        let offReading = null;

        const answer = (v) => {
            if (!followers) {
                callback(v);
                return;
            }
            if (followers.muted.value() || !followers.on.value()) {
                callback(silence(v));
                return;
            }
            if (reading === 'sameLevel') {
                callback(v);
                return;
            }
            callback(apply(followers.pan.value(), followers.level.value(), v));
        };

        const choose = () => {
            const next = readingOf(read, busIdFrom, busIdTo);
            if (next === reading) return;
            reading = next;
            if (offReading) offReading();
            const after = reading === 'post' || (reading === 'sameLevel' && received);
            offReading = (after ? levels.post : levels.pre).get(busIdFrom, answer);
        };

        const watched = toMonitor ? monitorTapOsc(busIdFrom) : tapOsc(busIdFrom, busIdTo);
        const offWatch = watched ? get(watched, choose) : null;
        choose();

        return () => {
            if (offWatch) offWatch();
            if (offReading) offReading();
            if (followers) Object.values(followers).forEach(f => f.off());
        };
    };
};


// Exported
export const meter = ({
    read, get, set, subscribe,
}) => {
    const has = (busIdFrom, busIdTo, c) => { c(meterHas(busIdFrom, busIdTo)); };
    return {
        has,
        source: {
            has,
            get: meterGet({
                read, get, set, subscribe, received: false,
            }),
        },
        received: {
            has,
            get: meterGet({
                read, get, set, subscribe, received: true,
            }),
        },
    };
};
