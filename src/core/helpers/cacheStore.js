// Where the host keeps what a desk's cache held, so the next connection to the same desk
// opens with values on screen instead of empty ones. Optional: without a provider nothing
// is loaded or saved and the cache behaves as it always has.


// Constants
// Raised when what an entry holds changes shape, so an older file is left unread
const CACHE_FORMAT = 2;


// Variables
let provider = null;


// Exported
export const cacheStoreSetProvider = (p) => {
    provider = p?.cacheLoad && p?.cacheSave ? p : null;
};


// The firmware is part of the key because an update may change what an address means,
// and a value from the old meaning shown as if it were the new one is worse than nothing.
export const cacheStoreKey = ({ deviceId, firmware }) => (
    `v${CACHE_FORMAT}_${deviceId ?? ''}_${firmware ?? ''}`
);


export const cacheStoreLoad = async (key) => {
    if (!provider) return null;
    try {
        return await provider.cacheLoad(key);
    } catch (error) {
        console.error(`Unable to load the cache for ${key}: ${error.message}`);
        return null;
    }
};


export const cacheStoreSave = async (key, values) => {
    if (!provider) return;
    try {
        await provider.cacheSave(key, values);
    } catch (error) {
        console.error(`Unable to save the cache for ${key}: ${error.message}`);
    }
};
