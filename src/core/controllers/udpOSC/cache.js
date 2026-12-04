// Constants
const VALUE_TTL_MIN = 30 * 1000;
const VALUE_TTL_MAX = 180 * 1000;

const FETCH_RETRY_DELAY_MIN = 500;
const FETCH_RETRY_DELAY_MAX = 600;
const FETCH_RETRY_ATTEMPTS_MAXIMUM = 2;

// A ceiling against a leak, not a working set: one screen on a large desk is a couple of
// thousand entries, and the operator comes back to the ones they left. Twenty thousand
// small objects are a few megabytes.
const CACHE_MAX_ENTRIES_DEFAULT = 20000;

// Ignore inbound GET/fetch values that disagree with a recent local set (desk may lag).
// Covers paced send + background GET round-trip after remount; keep short for multi-operator sync.
const SET_STALE_GRACE_MS = 300;

// keepFresh is the backstop for a desk update lost on the way here. Reads are paced (~5ms
// apart), so READS_PER_TICK is a traffic budget, not a rotation target: a bigger cache
// costs nothing.
//
// TICK_MS is how often the scheduler runs, not the OSC spacing. Paused on app halt.
const CACHE_KEEP_FRESH_TICK_MS = 10 * 1000;
const CACHE_KEEP_FRESH_READS_PER_TICK = 35;


// Internal
const ttlGetRandom = () => Math.floor(Math.random()
    * (VALUE_TTL_MAX - VALUE_TTL_MIN + 1) + VALUE_TTL_MIN);


const fetchRetryDelayRandom = () => Math.floor(Math.random()
    * (FETCH_RETRY_DELAY_MAX - FETCH_RETRY_DELAY_MIN + 1) + FETCH_RETRY_DELAY_MIN);


const retryClear = (c) => {
    if (c.retryTimer) {
        clearTimeout(c.retryTimer);
    }
    c.retryTimer = null;
    c.attempts = 0;
    c.trying = false;
};


const entryAge = c => c.when ?? c.createdAt ?? 0;


const isPrimitive = v => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean';


const isPersistable = v => (
    (isPrimitive(v) && (typeof v !== 'number' || Number.isFinite(v)))
    || (Array.isArray(v) && v.every(isPrimitive))
);


const cacheNew = ({ maxEntries = CACHE_MAX_ENTRIES_DEFAULT, onEvict } = {}) => {
    const n = {};


    n._cache = {};
    // Kept by hand because the cap is checked on every new entry: counting the keys there
    // made the first load of a large screen walk the whole cache once per value it drew.
    n._size = 0;
    n._keepFreshInterval = null;
    n._keepFreshPaused = false;
    n._maxEntries = maxEntries;
    n._onEvict = onEvict;
    n._dirty = false;


    n._oldestUnwatchedKey = () => {
        let oldestKey = null;
        let oldestTime = Infinity;
        Object.keys(n._cache).forEach((key) => {
            const c = n._cache[key];
            if (!c.unwatched) return;
            const t = entryAge(c);
            if (t < oldestTime) {
                oldestTime = t;
                oldestKey = key;
            }
        });
        return oldestKey;
    };


    n._entryRemove = (key) => {
        const c = n._cache[key];
        if (!c) return;
        retryClear(c);
        delete n._cache[key];
        n._size -= 1;
        if (n._onEvict) n._onEvict(key, c);
    };


    // Only on the way in. An entry going unwatched must never evict: at the cap it would be
    // the only unwatched one, so leaving a screen would destroy it row by row.
    n._enforceCap = () => {
        while (n._size >= n._maxEntries) {
            const victim = n._oldestUnwatchedKey();
            if (!victim) break;
            n._entryRemove(victim);
        }
    };


    n._entryGet = (key) => {
        if (!n._cache[key]) {
            n._enforceCap();
            n._cache[key] = { createdAt: Date.now() };
            n._size += 1;
        }
        return n._cache[key];
    };


    n.entryBindAddress = (key, address) => {
        const c = n._entryGet(key);
        if (!c.oscAddress) c.oscAddress = address;
    };


    // howToFetch queues a paced GET (udpOSC sendFetch) and is handed the liveness test the
    // read queue asks again when the read reaches the front. Options:
    //   background — do not clear cache; one GET to verify UDP did not miss an update (get() remount).
    n.valueFetch = (key, howToFetch, { background = false } = {}) => {
        const c = n._entryGet(key);
        if (c.trying) return;

        c.howToFetch = howToFetch;
        c.trying = true;
        c.retryTimer = null;
        c.attempts = 0;
        c.stopKeepingFresh = false;

        // Asked at the front of the read queue, seconds later on a full screen. An entry
        // unwatched meanwhile is dropped: leaving a screen must not cost the next one its
        // place in line.
        const isLive = () => {
            const current = n._cache[key];
            return !!current && !current.unwatched;
        };

        const fetchWithRetry = () => {
            // Give up after too many failures, or once nothing on screen is waiting for it.
            if (c.attempts > FETCH_RETRY_ATTEMPTS_MAXIMUM || c.unwatched) {
                retryClear(c);

                if (c.attempts > FETCH_RETRY_ATTEMPTS_MAXIMUM) {
                    c.stopKeepingFresh = true;
                }

                return;
            }

            // Stale-while-revalidate: cached value stays; listener still shows it until desk replies.
            if (background && !c.restored) {
                if (c.attempts > 0) {
                    retryClear(c);
                    return;
                }
                c.howToFetch(isLive);
                retryClear(c);
                return;
            }

            // Initial fetch: wait until value arrives (listener valueSet) or retries exhaust.
            // A restored value is on screen but nobody has asked the desk about it yet, so
            // it gets the full read with its retries, not the single background check.
            if (c.value !== undefined && !c.restored) {
                retryClear(c);
                return;
            }

            // Nothing was queued (the socket cannot send, or the address is already
            // waiting), so this is not an attempt: the entry keeps its retries and comes
            // back through keepFresh or the next screen that asks.
            const sendDelay = c.howToFetch(isLive);
            if (sendDelay === undefined) {
                retryClear(c);
                return;
            }

            c.retryTimer = setTimeout(() => {
                c.attempts += 1;
                fetchWithRetry();
            }, sendDelay + fetchRetryDelayRandom());
        };

        fetchWithRetry();
    };


    n.valueGet = (key) => {
        const { value } = n._entryGet(key);
        return value;
    };


    // Only what the desk sent or the app set this session. A restored value, from disk or
    // kept across a refetch, may no longer be the desk's.
    n.valueGetFresh = (key) => {
        const c = n._cache[key];
        if (!c || c.restored) return undefined;
        return c.value;
    };


    n.valueSet = (key, value, { fromSet = false } = {}) => {
        const c = n._entryGet(key);
        c.value = value;
        c.when = Date.now();
        c.refreshIn = ttlGetRandom();
        c.stopKeepingFresh = false;
        c.restored = false;
        n._dirty = true;

        if (fromSet) {
            c.setAt = c.when;
            c.setWireValue = value;
        }

        retryClear(c);
    };


    n.valueRejectStaleInbound = (key, inboundWire) => {
        const c = n._cache[key];
        if (!c?.setAt) return false;
        if (Date.now() - c.setAt > SET_STALE_GRACE_MS) {
            delete c.setAt;
            delete c.setWireValue;
            return false;
        }
        return c.setWireValue !== undefined && inboundWire !== c.setWireValue;
    };


    // Whether anything on screen is still waiting for its first value, from the flags this
    // file already keeps:
    //   watched    — a screen is showing it
    //   no value   — first load, not the background check get() makes on a remount
    //   trying     — a read is queued or in flight
    //
    // `trying` is what lets it go quiet with the desk unreachable, or an address that never
    // answers.
    n.drawnWaitingKeys = () => Object.keys(n._cache).filter((key) => {
        const c = n._cache[key];
        return !c.unwatched && c.trying && c.value === undefined;
    });


    // No get() listens any more. The value stays for read() and for the screen coming back;
    // keepFresh leaves it alone, and only the cap may drop it, oldest first.
    n.entryUnwatch = (key) => {
        const c = n._cache[key];
        if (!c) return;
        c.unwatched = true;
    };


    n.entryWatch = (key) => {
        const c = n._entryGet(key);
        c.unwatched = false;
    };


    // Bulk refresh. What is unwatched keeps its value and is marked restored, as if loaded
    // from disk. Thrown away, every screen left behind would be a first load again; left as
    // it is, the single background check would stand in for a value the desk has likely
    // changed.
    //
    // What is on screen is cleared and read again with retries. With keepValues it is marked
    // restored instead: same read, still drawn, and not counted by drawnWaitingKeys.
    n.refetch = ({ keepValues = false } = {}) => {
        Object.keys(n._cache).forEach((key) => {
            const c = n._cache[key];
            if (c.unwatched) {
                retryClear(c);
                if (c.value !== undefined) c.restored = true;
                return;
            }
            if (keepValues && c.value !== undefined) {
                c.restored = true;
            } else {
                delete c.value;
                delete c.when;
                delete c.refreshIn;
                c.restored = false;
            }
            if (!c.howToFetch) return;
            n.valueFetch(key, c.howToFetch);
        });
    };


    n.clearAll = () => {
        Object.keys(n._cache).forEach((key) => {
            const c = n._cache[key];
            retryClear(c);
            delete c.value;
            delete c.when;
            delete c.refreshIn;
            c.restored = false;
        });
    };


    // What survives the app closing: the value and when it arrived. Only what JSON carries
    // back unchanged, so a restored value is the one the driver stored.
    n.snapshot = () => {
        const values = {};
        Object.keys(n._cache).forEach((key) => {
            const c = n._cache[key];
            if (!isPersistable(c.value)) return;
            values[key] = [c.value, c.when ?? 0];
        });
        n._dirty = false;
        return values;
    };


    n.dirty = () => !!n._dirty;


    // Restored entries arrive unwatched. The next screen shows the value at once and reads
    // it from the desk anyway, since the desk may have moved. What is already here is newer
    // than any file and is left alone.
    n.restore = (values) => {
        if (!values || typeof values !== 'object') return;
        Object.keys(values).forEach((key) => {
            const [value, when] = values[key] ?? [];
            if (!isPersistable(value)) return;
            if (n._cache[key]?.value !== undefined) return;
            const c = n._entryGet(key);
            c.value = value;
            c.when = when || Date.now();
            c.refreshIn = ttlGetRandom();
            c.unwatched = true;
            c.restored = true;
        });
    };


    // An entry earns a read only when all three hold:
    //   on a screen  — an unwatched one is verified by get() when it comes back
    //   has a value  — this keeps values fresh, it does not chase one that never arrived
    //   time is up   — refreshIn is drawn per entry, 30 to 180 s, so a screen does not come due at once
    //
    // Stalest first, so a screen too big for one tick still comes round in order.
    n._keepFreshTick = () => {
        if (n._keepFreshPaused) return;

        const now = Date.now();
        const due = Object.keys(n._cache)
            .filter((key) => {
                const c = n._cache[key];
                if (!c.howToFetch || c.trying || c.stopKeepingFresh) return false;
                if (c.unwatched) return false;
                if (c.value === undefined || c.when === undefined) return false;
                return now - c.when >= c.refreshIn;
            })
            .sort((a, b) => n._cache[a].when - n._cache[b].when);

        due.slice(0, CACHE_KEEP_FRESH_READS_PER_TICK).forEach((key) => {
            const c = n._cache[key];
            n.valueFetch(key, c.howToFetch, { background: true });
        });
    };


    n.keepFresh = () => {
        if (n._keepFreshInterval) return;
        n._keepFreshPaused = false;
        n._keepFreshInterval = setInterval(n._keepFreshTick, CACHE_KEEP_FRESH_TICK_MS);
    };


    // Paired with udpOSC halt/resume — no background GETs while inbound OSC is ignored.
    n.pauseKeepFresh = () => {
        n._keepFreshPaused = true;
    };


    n.resumeKeepFresh = () => {
        n._keepFreshPaused = false;
    };


    n.dispose = () => {
        n._keepFreshPaused = true;
        if (n._keepFreshInterval) {
            clearInterval(n._keepFreshInterval);
            n._keepFreshInterval = null;
        }
        Object.keys(n._cache).forEach((key) => {
            retryClear(n._cache[key]);
        });
    };


    return n;
};


export { cacheNew };
