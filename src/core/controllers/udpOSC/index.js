// Requirements
import { getLocalAddressForIP, getLANInterfaces } from '../../helpers/lan.js';
import { cacheNew } from './cache.js';
import { oscMessageSend, oscMessageReceived } from './osc.js';
import { fetchPacerNew } from './fetchPacer.js';
import { fetchQueueNew } from './fetchQueue.js';
import { sendQueueNew } from './sendQueue.js';
import {
    udpSetProvider, udpSocketOpen, udpSocketRetarget, udpSocketClose, udpMessageSend,
    udpOnSocketError,
} from './udp.js';


// Constants
const DELAY_BETWEEN_MESSAGES = 5; // milliseconds for device not to choke

// Search rounds in a row whose send failed before the network counts as blocked
const SEARCH_BLOCKED_ROUNDS = 3;

// Subscriptions carry meters in dB; a smaller move is not worth a redraw
const METER_STEP_DB = 0.2;


// Internal
const randomInt = maximum => Math.floor(Math.random() * maximum);


const getCallbackKey = (e) => {
    const random = `r${randomInt(1000000)}`;
    if (e === undefined || !e.callbacks || !e.callbacks[random]) return random;
    return getCallbackKey(e);
};


const meterSame = (a, b) => {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < METER_STEP_DB;
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
        return a.every((v, i) => meterSame(v, b[i]));
    }
    return false;
};


const getBindAddressCandidates = (bindAddress, targetIp) => {
    const candidates = new Set();
    if (bindAddress) candidates.add(bindAddress);
    const inferred = getLocalAddressForIP(targetIp);
    if (inferred) candidates.add(inferred);
    getLANInterfaces()?.forEach(({ localAddress }) => {
        if (localAddress && localAddress !== '127.0.0.1') candidates.add(localAddress);
    });
    return [...candidates];
};


const openBoundSocket = async (onMessageReceived, bindAddress, targetIp, enableBroadcast = false) => {
    const candidates = getBindAddressCandidates(bindAddress, targetIp);

    const tryCandidate = async (index) => {
        if (index >= candidates.length) {
            throw new Error(`Unable to bind UDP socket for ${targetIp || bindAddress || 'LAN'}`);
        }
        try {
            return await udpSocketOpen(onMessageReceived, candidates[index], enableBroadcast);
        } catch (error) {
            return tryCandidate(index + 1);
        }
    };

    return tryCandidate(0);
};


// Variables
let cacheMaxEntries = null;

let metersTimeFactor = 1;

const controllersOpen = new Set();


// Exported
export const udpOSCSetProvider = udpSetProvider;


export const udpOSCSetCacheConfig = ({ maxEntries } = {}) => {
    cacheMaxEntries = maxEntries ?? null;
};


export const udpOSCSetMetersTimeFactor = (timeFactor) => {
    if (timeFactor === metersTimeFactor) return;
    metersTimeFactor = timeFactor;
    controllersOpen.forEach(c => c._subscriptionsAskAgain());
};


export const udpOSCControllerNew = (ip, port, bindAddress) => {
    const n = {};


    // Variables
    n._ip = ip;
    n._port = port;
    n._bindAddress = bindAddress;
    n._socket = null;
    n._listeners = {};
    n._subscriptions = {};
    n._halted = false;
    n._doCapture = false;
    n._capturedValues = {};
    n._sendQueue = sendQueueNew(DELAY_BETWEEN_MESSAGES);
    n._fetchPacer = fetchPacerNew();
    n._fetchQueue = fetchQueueNew(n._fetchPacer);


    // Internal
    n._messageReceived = (message, { origin = 'network' } = {}) => {
        if (n._halted) return;

        const { address, values } = message;

        if (n._doCapture) n._capturedValues[address] = values?.length ? values[0] : null;

        // Only what came off the wire. A local echo of our own set() says nothing about
        // how the desk is keeping up, and a push the desk sent on its own answers no read.
        if (origin === 'network') n._fetchPacer.answered(address);

        const l = n._listeners[address];
        if (l) {
            const wire = values?.length ? values[0] : null;

            if (origin === 'local' || !n._cache.valueRejectStaleInbound(address, wire)) {
                if (l.cacheKey !== undefined) n._cache.valueSet(l.cacheKey, wire);
                Object.values(l.callbacks).forEach(({ onGotten, translate }) => {
                    onGotten(translate ? translate(wire) : wire);
                });
            }
        }

        const s = n._subscriptions[address];
        if (s) {
            const v = s.processMessage(values[0] || []);
            Object.values(s.callbacks).forEach(c => c(v));
        }
    };


    n._onUDPMessageReceived = (buffer) => {
        oscMessageReceived(buffer, n._messageReceived);
    };


    n._stopSubscriptions = () => {
        Object.values(n._subscriptions).forEach((listener) => {
            if (listener.renewalInterval) {
                clearInterval(listener.renewalInterval);
                listener.renewalInterval = null;
            }
            if (n._socket && listener.unsubscribe) {
                n.send(listener.unsubscribe.address, ...listener.unsubscribe.args);
            }
        });
        n._subscriptions = {};
    };


    n._canSend = () => !!n._socket && !n._halted;

    n._doSend = (address, ...args) => {
        const udpSend = buffer => udpMessageSend(n._socket.socketId, n._ip, n._port, buffer);
        oscMessageSend(udpSend, address, ...args);
    };

    n._teardown = () => {
        n._stopSubscriptions();
        n._listeners = {};
        n._cache.dispose();
        n._fetchQueue.dispose();
        n._fetchPacer.reset();
        n._sendQueue.dispose();
    };


    n._removeListenerIfIdle = (address) => {
        const listener = n._listeners[address];
        if (!listener || Object.keys(listener.callbacks).length > 0) return;
        delete n._listeners[address];
    };


    // Exported
    // A listener added by get() keeps the address cached, always in its wire form: each
    // reader translates for itself, so two screens reading one address differently do not
    // overwrite each other.
    n.addListener = (address, onGotten, translate, cacheKey) => {
        if (!n._listeners[address]) {
            n._listeners[address] = {
                callbacks: {},
            };
        }
        if (cacheKey !== undefined) n._listeners[address].cacheKey = cacheKey;

        const key = getCallbackKey(n._listeners[address]);
        n._listeners[address].callbacks[key] = { onGotten, translate };

        return () => {
            // Callbacks are removed, listeners are not: every get() writes into the cache,
            // which has to stay up to date.
            delete n._listeners[address].callbacks[key];
            // No screen listens to the address any more: the entry keeps its value, unwatched
            if (Object.keys(n._listeners[address].callbacks).length === 0) {
                n._cache.entryUnwatch(cacheKey || address);
            }
        };
    };


    n.open = async () => {
        if (n._socket) return;
        n._socket = await openBoundSocket(n._onUDPMessageReceived, n._bindAddress, n._ip, false);
        controllersOpen.add(n);
    };


    n.adoptSocket = async (socketWrapper) => {
        if (n._socket) return;
        n._socket = await udpSocketRetarget(socketWrapper, n._onUDPMessageReceived);
        controllersOpen.add(n);
    };


    n.close = async () => {
        controllersOpen.delete(n);
        if (!n._socket) {
            n._teardown();
            return;
        }
        const socketIdToClose = n._socket.socketId;
        n._stopSubscriptions();
        await n._sendQueue.drained();
        n._listeners = {};
        n._cache.dispose();
        n._fetchQueue.dispose();
        n._fetchPacer.reset();
        n._sendQueue.dispose();
        await udpSocketClose(socketIdToClose);
        n._socket = null;
    };


    n.send = (address, ...args) => (
        n._sendQueue.enqueue(n._canSend, n._doSend, address, ...args)
    );


    // Reads ride their own paced queue, one outstanding GET per OSC address. isLive is
    // asked again at the front of the queue, and a read nobody wants any more is dropped.
    // See fetchQueue.
    n.sendFetch = (address, isLive, ...args) => (
        n._fetchQueue.enqueue(
            n._canSend, n._doSend, address, isLive, ...args
        )
    );


    // Bypass the paced queue (session keepalive, etc.). Drivers choose when to use this.
    n.sendImmediate = (address, ...args) => {
        if (!n._canSend()) return undefined;
        n._doSend(address, ...args);
        return 0;
    };


    // Translated like get(): a value not received yet stays undefined, not false or 0
    const translateKnown = (value, translateValue) => (
        (value === undefined || translateValue === undefined) ? value : translateValue(value)
    );


    n.read = (address, translateValue, cacheKey) => {
        if (!address) return undefined;
        return translateKnown(n._cache.valueGet(cacheKey || address), translateValue);
    };


    n.readFresh = (address, translateValue, cacheKey) => {
        if (!address) return undefined;
        return translateKnown(n._cache.valueGetFresh(cacheKey || address), translateValue);
    };


    n.get = (address, onGotten, translateValue, cacheKey) => {
        if (!n._socket || !address) return () => {};
        const ck = cacheKey || address;

        const listenerRemoval = n.addListener(address, onGotten, translateValue, ck);

        n._cache.entryBindAddress(ck, address);
        n._cache.entryWatch(ck);
        const fetchHow = (isLive, ...args) => n.sendFetch(address, isLive, ...args);
        const value = n._cache.valueGet(ck);
        if (value !== undefined) {
            // Stale-while-revalidate: show cache, then one background GET (does not clear cache).
            onGotten((translateValue !== undefined) ? translateValue(value) : value);
            n._cache.valueFetch(ck, fetchHow, { background: true });
        } else {
            n._cache.valueFetch(ck, fetchHow);
        }

        return listenerRemoval;
    };


    n.set = (
        address, value, translateValue, omitCache, cacheKey
    ) => {
        if (!n._socket || !address) return;

        const wireValue = (translateValue !== undefined) ? translateValue(value) : value;
        if (wireValue === undefined) return;
        const ck = cacheKey || address;

        // Pace outbound sets like get/fetch — immediate send bursts choke the desk
        n.send(address, wireValue);

        // Cache stores wire (native OSC). Drivers translate at read/get/set boundaries.
        if (!omitCache) {
            n._cache.valueSet(ck, wireValue, { fromSet: true });
        }

        n._messageReceived({ address, values: [wireValue] }, { origin: 'local' });
    };


    // A command the desk carries out (save, rename, delete) changes addresses it does not
    // echo back: this records them as the command left them, and sends nothing.
    n.setLocal = (address, value) => {
        if (!address) return;
        n._cache.valueSet(address, value, { fromSet: true });
        n._messageReceived({ address, values: [value] }, { origin: 'local' });
    };


    // Multi-address set: update all cache entries before notifying listeners so composite
    // reads (e.g. bus input id from rtnsw + insrc) stay coherent.
    n.setBatch = (entries) => {
        if (!n._socket || !entries?.length) return;

        const prepared = entries.map(({
            address, value, translateValue, omitCache, cacheKey,
        }) => {
            const wireValue = (translateValue !== undefined) ? translateValue(value) : value;
            const ck = cacheKey || address;
            if (!omitCache) {
                n._cache.valueSet(ck, wireValue, { fromSet: true });
            }
            return { address, wireValue };
        });

        prepared.forEach(({ address, wireValue }) => {
            n.send(address, wireValue);
        });

        prepared.forEach(({ address, wireValue }) => {
            n._messageReceived({ address, values: [wireValue] }, { origin: 'local' });
        });
    };


    n.sendQueueDrained = () => n._sendQueue.drained();

    n.sendQueueOutstanding = () => n._sendQueue.outstanding;


    n.drawnWaitingKeys = () => n._cache.drawnWaitingKeys();


    n.fetchPacerState = () => n._fetchPacer.state();


    n.subscribe = (subscription, onValueGotten, translateValue) => {
        const {
            address, args, addressToListenTo,
            onResponse, unsubscribe, renewal, renew, timeFactorAt,
        } = subscription;

        const translate = (translateValue !== undefined) ? translateValue : (v => v);
        let lastGotten;
        let gottenOnce = false;
        const valueGet = (v) => {
            const value = translate(v);
            if (gottenOnce && meterSame(lastGotten, value)) return;
            gottenOnce = true;
            lastGotten = value;
            onValueGotten(value);
        };

        const key = getCallbackKey(n._subscriptions[addressToListenTo]);

        let listener = n._subscriptions[addressToListenTo];
        if (!listener) {
            const argsNow = () => (timeFactorAt === undefined ? args
                : args.map((a, i) => (i === timeFactorAt ? a * metersTimeFactor : a)));
            const subscriptionMessage = () => n.send(address, ...argsNow());
            // A desk that names its subscriptions renews them by that name rather than by
            // asking again. Without one, asking again is the renewal.
            const renewalMessage = renew
                ? () => n.send(renew.address, ...renew.args)
                : subscriptionMessage;
            listener = {
                args,
                subscriptionMessage,
                renewalMessage,
                renewal,
                processMessage: onResponse,
                unsubscribe,
                callbacks: { [key]: valueGet },
                renewalInterval: setInterval(renewalMessage, renewal),
            };
            n._subscriptions[addressToListenTo] = listener;
            subscriptionMessage(); // Trigger the subscription
        } else if (!listener.callbacks[key]) {
            listener.callbacks[key] = valueGet;
            // There was already a listener, so the address to listen to is the same,
            // But if arg one is different, the other subscription should have been cancelled
            if (listener.args?.length > 1 && args?.length > 1 && listener.args[1] !== args[1]) {
                console.error('The address to listen to of the subscription is the same, but the first argument is different', {
                    subscribed: listener.args[1],
                    new: args[1],
                });
            }
        }

        return () => {
            delete listener.callbacks[key];

            if (Object.keys(listener.callbacks).length) return;
            clearInterval(listener.renewalInterval);
            listener.renewalInterval = null;
            n.send(unsubscribe.address, ...unsubscribe.args);
            delete n._subscriptions[addressToListenTo];
        };
    };


    n._subscriptionsAskAgain = () => {
        if (n._halted) return;
        Object.values(n._subscriptions).forEach((l) => {
            if (l.unsubscribe) n.send(l.unsubscribe.address, ...l.unsubscribe.args);
            l.subscriptionMessage();
        });
    };


    n.halt = async () => {
        Object.values(n._subscriptions).forEach((l) => {
            if (!l.renewalInterval) return;
            clearInterval(l.renewalInterval);
            l.renewalInterval = null;
            if (l.unsubscribe) n.send(l.unsubscribe.address, ...l.unsubscribe.args);
        });
        await n._sendQueue.drained();
        n._halted = true;
        n._cache.pauseKeepFresh();
        n._sendQueue.dispose();
    };


    n.resume = async () => {
        n._halted = false;
        n._cache.resumeKeepFresh();
        if (!n._socket) await n.open();
        Object.values(n._subscriptions).forEach((l) => {
            if (l.renewalInterval) return;
            // Asked again in full: the desk forgets a subscription that went unrenewed
            l.subscriptionMessage();
            l.renewalInterval = setInterval(l.renewalMessage, l.renewal);
        });
    };


    n.cacheRefetch = (options) => {
        n._cache.refetch(options);
    };


    n.cacheClear = () => {
        n._cache.clearAll();
    };


    n.cacheSnapshot = () => n._cache.snapshot();


    n.cacheRestore = values => n._cache.restore(values);


    n.cacheDirty = () => n._cache.dirty();


    n.capture = (options) => {
        if (options?.start) {
            n._capturedValues = {};
            n._doCapture = true;
        } else if (options?.stop) {
            n._doCapture = false;
        }
        return n._capturedValues;
    };


    n._cache = cacheNew({
        maxEntries: cacheMaxEntries ?? undefined,
        onEvict: (_key, entry) => {
            n._removeListenerIfIdle(entry.oscAddress || _key);
        },
    });
    n._cache.keepFresh();


    return n;
};


export const udpOSCSearchNew = (ip, port, bindAddress, enableBroadcast = true) => {
    const n = {};

    // Variables
    n._ip = ip;
    n._port = port;
    n._bindAddress = bindAddress;
    n._enableBroadcast = enableBroadcast;
    n._socket = null;
    n._adopted = false;
    n._broadcastListener = {};
    n._unlistenError = null;
    n._sendFailed = false;
    n._failedRounds = 0;


    // Internal
    n._messageReceived = (ipFrom, portFrom) => (message) => {
        n._failedRounds = 0;
        if (!n._broadcastListener[message.address]) return;
        n._broadcastListener[message.address](ipFrom, portFrom, ...message.values);
    };


    n._onUDPMessageReceived = (buffer, ipFrom, portFrom) => {
        oscMessageReceived(buffer, n._messageReceived(ipFrom, portFrom));
    };


    // Exported
    n.addListener = (address, callback) => {
        n._broadcastListener[address] = callback;
    };


    n.open = async () => {
        if (n._socket) return;
        n._socket = await openBoundSocket(n._onUDPMessageReceived, n._bindAddress, n._ip, n._enableBroadcast);
        n._unlistenError = udpOnSocketError(n._socket.socketId, () => { n._sendFailed = true; });
    };


    n._unlistenErrorRun = () => {
        n._unlistenError?.();
        n._unlistenError = null;
    };


    n.detachSocket = async () => {
        if (!n._socket) return null;
        n._unlistenErrorRun();
        n._adopted = true;
        const socket = n._socket;
        n._socket = null;
        if (socket.unlistenMessageReceived) {
            await socket.unlistenMessageReceived();
        }
        return socket;
    };


    n.isLive = () => !!n._socket && !n._adopted;


    n.close = async () => {
        if (n._adopted || !n._socket) return;
        n._unlistenErrorRun();
        if (n._socket.unlistenMessageReceived) {
            await n._socket.unlistenMessageReceived();
        }
        await udpSocketClose(n._socket.socketId);
        n._socket = null;
    };


    n.sendTo = (ip, address, ...args) => {
        if (!n._socket) return;
        oscMessageSend(buffer => udpMessageSend(n
            ._socket.socketId, ip, n._port, buffer), address, ...args);
    };


    n.send = (address, ...args) => n.sendTo(n._ip, address, ...args);


    n.broadcastEnabled = () => n._enableBroadcast;


    n.bindAddress = () => n._bindAddress;


    // Once per search round, before sending: a send error arrives after the send returns
    n.roundStart = () => {
        n._failedRounds = n._sendFailed ? n._failedRounds + 1 : 0;
        n._sendFailed = false;
    };


    n.blocked = () => n._failedRounds >= SEARCH_BLOCKED_ROUNDS;


    return n;
};
