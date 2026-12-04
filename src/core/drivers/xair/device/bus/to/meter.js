// Requirements
import { inputPostSubscription } from '../../input/gain.js';
import { preEqualizerSubscription } from '../equalizer.js';
import { busSourceIdGet, busSourceIdHas } from '../source.js';
import { postLevelSubscription, preLevelSubscription } from '../level.js';
import { busGet } from '../options.js';
import { panAndLevelApply } from '../../../../../helpers/panLevel.js';
import { muteGet, muteHas } from '../mute.js';
import {
    monitorChannelLineEffectTapGet, monitorChannelLineEffectTapIsPostLevel,
    monitorSecondaryTapGet, monitorSecondaryTapIsPostLevel,
} from '../monitor.js';
import { dbAbsoluteMinimum } from '../../../../../helpers/values.js';
import {
    toPanGet, toPanHas, toPanMaximum, toPanMinimum,
} from './pan.js';
import {
    toTapIsInput, toTapIsPostEqualizer, toTapIsPostLevel,
    toTapIsPreEqualizer, toTapIsPreLevel, toTapIsSameLevel,
    toTapGet,
} from './tap.js';
import { toLevelGet, toLevelHas } from './level.js';


// Internal
const meterHas = (busIdFrom, busIdTo, callback) => {
    const from = busGet(busIdFrom);
    const to = busGet(busIdTo);

    if (from.type === 'main') {
        if (to.type === 'main') callback(false);
        if (to.type === 'monitor') callback(true);
        if (to.type === 'secondary') callback(false);
        if (to.type === 'effect') callback(false);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }
    if (from.type === 'monitor') {
        if (to.type === 'main') callback(false);
        if (to.type === 'monitor') callback(false);
        if (to.type === 'secondary') callback(false);
        if (to.type === 'effect') callback(false);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }
    if (from.type === 'secondary') {
        if (to.type === 'main') callback(true);
        if (to.type === 'monitor') callback(true);
        if (to.type === 'secondary') callback(false);
        if (to.type === 'effect') callback(false);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }
    if (from.type === 'effect') {
        if (to.type === 'main') callback(true);
        if (to.type === 'monitor') callback(true);
        if (to.type === 'secondary') callback(true);
        if (to.type === 'effect') callback(true);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }
    if (from.type === 'line') {
        if (to.type === 'main') callback(true);
        if (to.type === 'monitor') callback(true);
        if (to.type === 'secondary') callback(true);
        if (to.type === 'effect') callback(true);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }
    if (from.type === 'channel') {
        if (to.type === 'main') callback(true);
        if (to.type === 'monitor') callback(true);
        if (to.type === 'secondary') callback(true);
        if (to.type === 'effect') callback(true);
        if (to.type === 'line') callback(false);
        if (to.type === 'channel') callback(false);
    }

    return undefined;
};


// `received` picks what the meter answers. False is the signal the source carries, as the tap
// delivers it. True is the share that lands on the destination: this send's level and pan, and
// the source's mute, applied on top. The tap chooses where the signal is taken from either way.
const meterGet = ({
    model, read, get, subscribe, received,
}) => (busIdFrom, busIdTo, callback) => {
    const from = busGet(busIdFrom);
    const to = busGet(busIdTo);

    let toPanHasValue = false;
    let toLevelHasValue = false;
    let fromMuteHasValue = false;

    let toPanUnlistener;
    let toLevelUnlistener;
    let fromMuteUnlistener;

    let toPanHasUnlistener;
    let toLevelHasUnlistener;
    let fromMuteHasUnlistener;

    let toPan = 0;
    let toLevel = 0;
    let fromMute = false;

    if (received) {
        toPanHasUnlistener = toPanHas(read, get)(busIdFrom, busIdTo, (has) => {
            if (toPanHasValue === has) return;
            toPanHasValue = has;
            toPan = 0;
            if (toPanUnlistener) toPanUnlistener();
            toPanUnlistener = toPanGet(read, get)(busIdFrom, busIdTo, (v) => { toPan = v; });
        });

        toLevelHasUnlistener = toLevelHas(read, get)(busIdFrom, busIdTo, (has) => {
            if (toLevelHasValue === has) return;
            toLevelHasValue = has;
            toLevel = 0;
            if (toLevelUnlistener) toLevelUnlistener();
            toLevelUnlistener = toLevelGet(read, get)(busIdFrom, busIdTo, (v) => { toLevel = v; });
        });

        fromMuteHasUnlistener = muteHas(busIdFrom, (has) => {
            if (fromMuteHasValue === has) return;
            fromMuteHasValue = has;
            fromMute = false;
            if (fromMuteUnlistener) fromMuteUnlistener();
            fromMuteUnlistener = muteGet(get)(busIdFrom, (v) => { fromMute = v; });
        });
    }

    const inputPost = inputPostSubscription(subscribe);
    const preEqualizer = preEqualizerSubscription(model, read, get, subscribe);
    const preLevel = preLevelSubscription(subscribe);
    const postLevel = postLevelSubscription(read, get, subscribe);

    let getUnlistener;
    let subscriptionUnlistener;
    let currentSubscription;

    const setCurrent = (subscriptionId, supscriptionCaller, ...subscriptionParams) => {
        if (currentSubscription === subscriptionId) return;
        currentSubscription = subscriptionId;
        if (subscriptionUnlistener) subscriptionUnlistener();
        subscriptionUnlistener = supscriptionCaller(...subscriptionParams);
    };

    const muteApply = c => (v) => {
        if (!fromMute) c(v);
        else c(Array.isArray(v) ? v.map(() => dbAbsoluteMinimum) : dbAbsoluteMinimum);
    };

    const doToPanLevelApply = panAndLevelApply(toPanMinimum, toPanMaximum);

    const sendApply = received
        ? (v) => { muteApply(callback)(doToPanLevelApply(toPan, toLevel, v)); }
        : callback;

    // A send at the same level carries no level or pan of its own, so only the mute is left
    // to apply.
    const sameLevelApply = received ? muteApply(callback) : callback;

    let inputIdHasValue = false;
    const inputIdHas = busSourceIdHas(model);
    const inputIdGet = busSourceIdGet(model, read, get);
    let inputIdHasUnistener;
    let inputIdGetUnistener;

    const setInput = () => {
        inputIdHasUnistener = inputIdHas(busIdFrom, (has) => {
            if (inputIdHasValue === has) return;
            inputIdHasValue = has;
            if (inputIdGetUnistener) inputIdGetUnistener();
            if (!has) return;
            inputIdGetUnistener = inputIdGet(busIdFrom, (inputId) => {
                if (inputId === undefined) return;
                setCurrent(`input-${inputId}`, inputPost, inputId, sendApply);
            });
        });
    };

    if (from.type === 'main') {
        // The main bus has no pre level reading this driver can take without holding
        // subscription 0, which it avoids so that several post levels can be shown at once.
        // Its own level and pan stay inside the reading, so only the mute is left to apply.
        if (to.type === 'monitor') setCurrent('postLevel', postLevel, busIdFrom, sameLevelApply);
    } else if (from.type !== 'monitor') {
        if (to.type === 'main') {
            // These sends have no level or pan of their own: both are the source's fader
            // and pan. Reading the meter before them lets `sendApply` put them back once.
            setCurrent('preLevel', preLevel, busIdFrom, sendApply);
        } else if (to.type === 'monitor') {
            const secondary = from.type === 'secondary';
            const tapGet = secondary ? monitorSecondaryTapGet : monitorChannelLineEffectTapGet;
            const tapIsPostLevel = secondary
                ? monitorSecondaryTapIsPostLevel : monitorChannelLineEffectTapIsPostLevel;
            // The monitor hears a solo as the tap takes it, whatever the send's level and pan
            getUnlistener = tapGet(get)(busIdTo, () => {
                if (tapIsPostLevel(read, busIdTo)) {
                    setCurrent('postLevel', postLevel, busIdFrom, callback);
                } else {
                    setCurrent('preLevel', preLevel, busIdFrom, callback);
                }
            });
        } else {
            getUnlistener = toTapGet(read, get)(busIdFrom, busIdTo, () => {
                if (toTapIsSameLevel(read, busIdFrom, busIdTo)) {
                    // Same level is the send having no level of its own either: it is the
                    // source bus's own fader, already inside the post level reading.
                    if (received) setCurrent('sameLevel', postLevel, busIdFrom, sameLevelApply);
                    else setCurrent('preLevel', preLevel, busIdFrom, sameLevelApply);
                } else if (toTapIsPostLevel(read, busIdFrom, busIdTo)) {
                    setCurrent('postLevel', postLevel, busIdFrom, sendApply);
                } else if (toTapIsPreLevel(read, busIdFrom, busIdTo)) {
                    setCurrent('preLevel', preLevel, busIdFrom, sendApply);
                } else if (toTapIsInput(read, busIdFrom, busIdTo)) {
                    setInput();
                } else if (toTapIsPreEqualizer(read, busIdFrom, busIdTo)) {
                    if (from.type === 'channel') {
                        setCurrent('preEqualizer', preEqualizer, busIdFrom, sendApply);
                    } else if (from.type === 'line' || from.type === 'effect') {
                        setInput();
                    }
                } else if (toTapIsPostEqualizer(read, busIdFrom, busIdTo)) {
                    if (from.type === 'channel') {
                        // THIS IS NOT CORRECT, but is the best approximation
                        setCurrent('preLevel', preLevel, busIdFrom, sendApply);
                    } else if (from.type === 'line' || from.type === 'effect') {
                        setCurrent('preLevel', preLevel, busIdFrom, sendApply);
                    }
                }
            });
        }
    }
    return () => {
        if (toPanHasUnlistener) toPanHasUnlistener();
        if (toPanUnlistener) toPanUnlistener();
        if (toLevelHasUnlistener) toLevelHasUnlistener();
        if (toLevelUnlistener) toLevelUnlistener();
        if (fromMuteHasUnlistener) fromMuteHasUnlistener();
        if (fromMuteUnlistener) fromMuteUnlistener();
        if (getUnlistener) getUnlistener();
        if (subscriptionUnlistener) subscriptionUnlistener();
        if (inputIdHasUnistener) inputIdHasUnistener();
        if (inputIdGetUnistener) inputIdGetUnistener();
    };
};


// Exported
export const meter = ({
    read, get, subscribe, model,
}) => ({
    has: meterHas,
    source: {
        has: meterHas,
        get: meterGet({
            model, read, get, subscribe, received: false,
        }),
    },
    received: {
        has: meterHas,
        get: meterGet({
            model, read, get, subscribe, received: true,
        }),
    },
});
