// Requirements
import { cacheStoreKey, cacheStoreLoad, cacheStoreSave } from '../helpers/cacheStore.js';


// Constants
const TTL = 5 * 1000;
const CHECK_ONLINE_INTERVAL = 1 * 1000;
const RESUME_CHECK_ONLINE_DELAY = 300;
const RECONNECT_REFETCH_DELAY = 500;

// Loading: whether anything on screen still waits for its first value, sampled rather than
// counted. A count would need decrementing in five places, and one missed would leave the
// indicator on forever; sampling reads the flags the cache already keeps.
const LOADING_SAMPLE_INTERVAL = 250;

// Shown only once it has been true this long, so a screen that fills in eighty
// milliseconds never flashes anything.
const LOADING_SHOW_AFTER = 250;

// And hidden only after this much quiet, so a list arriving in waves does not strobe.
const LOADING_HIDE_AFTER = 300;

// A loading that starts this soon after loadingFullArm() is full: everything on screen
// cleared at once. Past it, the arm is spent without one.
const LOADING_FULL_ARM_WINDOW = 2000;

// How often what the cache holds is written out while connected. Halting and disconnecting
// write it too, so this only bounds what a crash or a killed app loses.
const CACHE_SAVE_INTERVAL = 30 * 1000;


// Internal
export const deviceNew = (data, driver) => {
    const n = {};


    n._driver = driver;

    n._nextOnlineListenerId = 1;
    n._onlineListeners = {};

    n._online = true;
    n._halted = false;
    n._connected = false;
    n._ttl = Date.now();
    n._keepAliveInterval = null;
    n._checkOnlineInterval = null;
    n._reconnectRefetchTimer = null;

    n._nextHaltedListenerId = 1;
    n._haltedListeners = {};

    n._loading = false;
    n._loadingBusyAt = null;
    n._loadingQuietAt = null;
    n._loadingSampleInterval = null;
    n._nextLoadingListenerId = 1;
    n._loadingListeners = {};

    n._loadingFull = false;
    n._loadingFullArmedAt = null;
    n._nextLoadingFullListenerId = 1;
    n._loadingFullListeners = {};

    // Keys, not a peak count: one arriving in the same sample another is asked for must still
    // count as two.
    n._loadingSeen = new Set();
    n._loadingProgress = 0;
    n._nextLoadingProgressListenerId = 1;
    n._loadingProgressListeners = {};

    n._cacheSaveInterval = null;
    n._cacheSaving = null;


    n._onOnlineUpdated = () => {
        Object.values(n._onlineListeners).forEach(c => c(n._online));
    };


    n._onHaltedUpdated = () => {
        Object.values(n._haltedListeners).forEach(c => c(n._halted));
    };


    n._onLoadingUpdated = () => {
        Object.values(n._loadingListeners).forEach(c => c(n._loading));
    };


    // Decided as a loading starts and kept through its end, so what shows it can fade out
    // as it came in.
    n._loadingFullDecide = () => {
        const armedAt = n._loadingFullArmedAt;
        n._loadingFullArmedAt = null;
        const full = armedAt !== null && Date.now() - armedAt <= LOADING_FULL_ARM_WINDOW;
        if (n._loadingFull === full) return;
        n._loadingFull = full;
        Object.values(n._loadingFullListeners).forEach(c => c(full));
    };


    n._loadingSet = (loading) => {
        if (n._loading === loading) return;
        if (loading) n._loadingFullDecide();
        n._loading = loading;
        if (!loading) n._loadingSeen.clear();
        n._onLoadingUpdated();
    };


    n._loadingProgressSet = (waitingCount) => {
        const seen = n._loadingSeen.size;
        const progress = seen === 0 ? 0 : Math.floor(((seen - waitingCount) / seen) * 100);
        if (n._loadingProgress === progress) return;
        n._loadingProgress = progress;
        Object.values(n._loadingProgressListeners).forEach(c => c(progress));
    };


    n._sampleLoading = () => {
        if (n._halted || !n._connected || !n.features?.drawnWaitingKeys) {
            n._loadingBusyAt = null;
            n._loadingQuietAt = null;
            n._loadingSet(false);
            return;
        }

        const now = Date.now();
        const waiting = n.features.drawnWaitingKeys();

        if (!n._loading && waiting.length === 0) n._loadingSeen.clear();
        waiting.forEach(key => n._loadingSeen.add(key));
        n._loadingProgressSet(waiting.length);

        if (waiting.length > 0) {
            n._loadingQuietAt = null;
            if (n._loadingBusyAt === null) n._loadingBusyAt = now;
        } else {
            n._loadingBusyAt = null;
            if (n._loadingQuietAt === null) n._loadingQuietAt = now;
        }

        if (n._loading) {
            const quietFor = n._loadingQuietAt === null ? 0 : now - n._loadingQuietAt;
            if (n._loadingQuietAt !== null && quietFor >= LOADING_HIDE_AFTER) n._loadingSet(false);
            return;
        }

        const busyFor = n._loadingBusyAt === null ? 0 : now - n._loadingBusyAt;
        if (n._loadingBusyAt !== null && busyFor >= LOADING_SHOW_AFTER) n._loadingSet(true);
    };


    n._cacheStoreKey = () => cacheStoreKey(n);


    n._cacheRestore = async () => {
        if (!n.features?.cacheRestore) return;
        const values = await cacheStoreLoad(n._cacheStoreKey());
        if (values) n.features.cacheRestore(values);
    };


    // One write at a time: a slow disk must not pile snapshots up behind each other.
    n._cacheSave = async () => {
        if (!n.features?.cacheSnapshot) return;
        if (n._cacheSaving) await n._cacheSaving;
        if (!n.features.cacheDirty()) return;
        n._cacheSaving = cacheStoreSave(n._cacheStoreKey(), n.features.cacheSnapshot());
        await n._cacheSaving;
        n._cacheSaving = null;
    };


    n._cacheSaveStart = () => {
        if (n._cacheSaveInterval) return;
        n._cacheSaveInterval = setInterval(() => {
            if (!n._halted) n._cacheSave();
        }, CACHE_SAVE_INTERVAL);
    };


    n._cacheSaveStop = () => {
        if (!n._cacheSaveInterval) return;
        clearInterval(n._cacheSaveInterval);
        n._cacheSaveInterval = null;
    };


    n._loadingSampleStart = () => {
        if (n._loadingSampleInterval) return;
        n._loadingSampleInterval = setInterval(n._sampleLoading, LOADING_SAMPLE_INTERVAL);
    };


    n._loadingSampleStop = () => {
        if (n._loadingSampleInterval) {
            clearInterval(n._loadingSampleInterval);
            n._loadingSampleInterval = null;
        }
        n._loadingBusyAt = null;
        n._loadingQuietAt = null;
        n._loadingSet(false);
    };


    n._onKeepAlive = () => {
        n._ttl = Date.now();
    };


    n._clearReconnectRefetch = () => {
        if (!n._reconnectRefetchTimer) return;
        clearTimeout(n._reconnectRefetchTimer);
        n._reconnectRefetchTimer = null;
    };


    n._scheduleCacheRefetch = () => {
        n._clearReconnectRefetch();
        n._reconnectRefetchTimer = setTimeout(async () => {
            n._reconnectRefetchTimer = null;
            if (!n._connected || n._halted || !n.features?.cacheRefetch) return;
            if (n.features.sendQueueDrained) await n.features.sendQueueDrained();
            if (!n._connected || n._halted) return;
            n.features.cacheRefetch({ keepValues: true });
        }, RECONNECT_REFETCH_DELAY);
    };


    n._checkOnline = () => {
        if (n._halted) return false;

        const isOnline = n._ttl + TTL >= Date.now();
        const changed = n._online !== isOnline;

        n._online = isOnline;
        if (n._connected && changed) {
            if (isOnline) {
                // Defer refetch until the link is stable and keepalive traffic has drained.
                n._scheduleCacheRefetch();
            } else {
                n._clearReconnectRefetch();
            }
        }

        if (changed) {
            n._onOnlineUpdated();
        }

        return changed;
    };


    n.deviceId = data.deviceId;
    n.ip = data.ip;
    n.port = data.port;
    n.name = data.name;
    n.model = data.model;
    n.brand = data.brand;
    n.family = data.family;
    n.firmware = data.firmware;

    n._initData = data;

    n.features = null;


    n.connect = async () => {
        n._connected = true;
        n.loadingFullArm();
        await n._driver.connect();
    };


    // Called right after something clears what is on screen: the loading it causes is full.
    n.loadingFullArm = () => {
        n._loadingFullArmedAt = Date.now();
    };


    // Imitate features structure
    n.online = {
        has: (callback) => { callback(true); },
        read: () => n._online,
        get: (callback) => {
            const key = `l${n._nextOnlineListenerId}`;
            n._nextOnlineListenerId += 1;
            n._onlineListeners[key] = callback;

            callback(n._online);

            return () => {
                delete n._onlineListeners[key];
            };
        },
    };


    n.halted = {
        has: (callback) => { callback(n._halted); },
        read: () => n._halted,
        get: (callback) => {
            const key = `l${n._nextHaltedListenerId}`;
            n._nextHaltedListenerId += 1;
            n._haltedListeners[key] = callback;

            callback(n._halted);

            return () => {
                delete n._haltedListeners[key];
            };
        },
    };


    n.loading = {
        has: (callback) => { callback(true); },
        read: () => n._loading,
        get: (callback) => {
            const key = `l${n._nextLoadingListenerId}`;
            n._nextLoadingListenerId += 1;
            n._loadingListeners[key] = callback;

            callback(n._loading);

            return () => {
                delete n._loadingListeners[key];
            };
        },
    };


    // Whether the current or last loading is full, as opposed to one screen filling in.
    n.loadingFull = {
        has: (callback) => { callback(true); },
        read: () => n._loadingFull,
        get: (callback) => {
            const key = `l${n._nextLoadingFullListenerId}`;
            n._nextLoadingFullListenerId += 1;
            n._loadingFullListeners[key] = callback;

            callback(n._loadingFull);

            return () => {
                delete n._loadingFullListeners[key];
            };
        },
    };


    // 0–100.
    n.loadingProgress = {
        has: (callback) => { callback(true); },
        read: () => n._loadingProgress,
        get: (callback) => {
            const key = `p${n._nextLoadingProgressListenerId}`;
            n._nextLoadingProgressListenerId += 1;
            n._loadingProgressListeners[key] = callback;

            callback(n._loadingProgress);

            return () => {
                delete n._loadingProgressListeners[key];
            };
        },
    };


    n.halt = async () => {
        if (n._halted) return;

        n._halted = true;
        n._onHaltedUpdated();

        if (n._keepAliveInterval) {
            clearInterval(n._keepAliveInterval);
            n._keepAliveInterval = null;
        }
        if (n._checkOnlineInterval) {
            clearInterval(n._checkOnlineInterval);
            n._checkOnlineInterval = null;
        }
        n._loadingSampleStop();

        // On a phone, halting is the app going to the background, and the system may end
        // it from there without another word.
        await n._cacheSave();

        await n._driver.halt();
    };


    n.resume = async () => {
        if (!n._halted) return;

        n._halted = false;
        n._onHaltedUpdated();

        // Inbound is ignored while halted, so the last answer is from before the pause: the
        // desk gets a full TTL from now. One already offline stays so until it answers.
        if (n._online) n._ttl = Date.now();

        await n._driver.resume();

        n._driver.keepAlive();
        n._keepAliveInterval = setInterval(n._driver.keepAlive, n._driver.keepAliveDelay);
        n._checkOnlineInterval = setInterval(n._checkOnline, CHECK_ONLINE_INTERVAL);
        n._loadingSampleStart();

        setTimeout(n._checkOnline, RESUME_CHECK_ONLINE_DELAY);

        // Needed even when online never flips: updates sent while halted were dropped.
        n._scheduleCacheRefetch();
    };


    n.disconnect = async () => {
        if (!n._connected) return;
        await n._driver.disconnect();
        n._connected = false;
        n._cacheSaveStop();
        await n._cacheSave();
        n.features.cacheClear();
    };


    n.dispose = async () => {
        await n.disconnect();

        n._clearReconnectRefetch();
        n._cacheSaveStop();

        if (n._keepAliveInterval) {
            clearInterval(n._keepAliveInterval);
            n._keepAliveInterval = null;
        }
        if (n._checkOnlineInterval) {
            clearInterval(n._checkOnlineInterval);
            n._checkOnlineInterval = null;
        }
        n._loadingSampleStop();

        await n._driver.dispose();
    };


    n.initialize = async () => {
        await n._driver.initialize(n._onKeepAlive, n._initData);
        n._initData = { ...n._initData, searchSocket: null };
        n.features = n._driver.features;

        // Before anything subscribes, so the first screen already finds the values.
        await n._cacheRestore();
        n._cacheSaveStart();

        n._keepAliveInterval = setInterval(n._driver.keepAlive, n._driver.keepAliveDelay);
        n._checkOnlineInterval = setInterval(n._checkOnline, CHECK_ONLINE_INTERVAL);
        n._loadingSampleStart();

    };


    n.capture = options => n._driver.capture(options);


    return n;
};

