// Requirements
import { nodePlatform } from '../platforms/index.js';
import { cacheStoreSetProvider } from './helpers/cacheStore.js';
import { lanSetProvider } from './helpers/lan.js';
import {
    udpOSCSetProvider, udpOSCSetCacheConfig, udpOSCSetMetersTimeFactor,
} from './controllers/udpOSC/index.js';


// Exported
export { searchNew } from './devices/search.js';


export const metersTimeFactorSet = udpOSCSetMetersTimeFactor;


export const initialize = (platform, { cacheMaxEntries, cacheLoad, cacheSave } = {}) => {
    const p = platform || nodePlatform;
    cacheStoreSetProvider({ cacheLoad, cacheSave });
    lanSetProvider({
        getLANBroadcastAddress: p.getLANBroadcastAddress,
        getLocalAddressForIP: p.getLocalAddressForIP,
    });
    udpOSCSetProvider({
        udpSocketOpen: p.udpSocketOpen,
        udpSocketClose: p.udpSocketClose,
        udpMessageSend: p.udpMessageSend,
        onUDPMessageReceived: p.onUDPMessageReceived,
        onUDPError: p.onUDPError,
    });
    if (cacheMaxEntries != null) {
        udpOSCSetCacheConfig({ maxEntries: cacheMaxEntries });
    }
};
