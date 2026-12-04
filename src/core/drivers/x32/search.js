// Requirements
import { getLANInterfaces } from '../../helpers/lan.js';
import { udpOSCSearchNew } from '../../controllers/udpOSC/index.js';
import { x32DeviceNew } from './device/index.js';
import { modelBrand, modelResolve } from './model.js';


// Constants
// Not derivable from brand or model: each family covers several of both.
const FAMILY = 'x32';

const PORT = 10023;

const DEVICES_SEARCH_INTERVAL = 2 * 1000;

// The family answers both, and they do NOT carry the same thing:
//
//   /info   [osc server version, osc server name, model, firmware]
//   /xinfo  [ip, desk name, model, firmware]
//
// Both put the model third and the firmware fourth, but only /xinfo carries the name the
// user gave the desk — the second value of /info names the OSC server, not the console.
const discoveryAddresses = ['/info', '/xinfo'];

const NAMED_DISCOVERY_ADDRESS = '/xinfo';

// The desk ignores subnet broadcasts such as 192.168.0.255 (firmware 4.09): it only
// answers 255.255.255.255 or its own address.
const GLOBAL_BROADCAST = '255.255.255.255';


// Internal
// Trust the position first, then fall back to scanning, so an unexpected ordering in some
// firmware still resolves instead of dropping the desk.
const modelFromValues = (values) => {
    const byPosition = modelResolve(values[2]);
    if (byPosition) return byPosition;
    return values.map(modelResolve).find(Boolean) ?? null;
};


// Exported
export const x32SearchNew = (onFound, onBlocked) => {
    const n = {};

    // Internal
    n._searchInterval = null;
    n._manualTarget = null;
    n._blocked = [];
    // Desk names learned from /xinfo, so a later /info reply for the same desk does not
    // replace the name with a generic one and make the entry flicker in the list.
    n._namesByTarget = {};


    n._makeOnDeviceFound = (localAddress, searchSocket, discoveryAddress) => (ip, port, ...values) => {
        // Only process messages with the expected number of parameters.
        // This avoids processing our own broadcast messages.
        if (values?.length !== 4) return;

        const model = modelFromValues(values);
        if (!model) return;

        if (n._manualTarget) {
            const targetPort = n._manualTarget.port || PORT;
            if (ip !== n._manualTarget.ip || Number(port) !== Number(targetPort)) return;
        }

        const [, second, , firmware] = values;
        const brand = modelBrand(model);
        const target = `${ip}:${port}`;

        if (discoveryAddress === NAMED_DISCOVERY_ADDRESS && second) {
            n._namesByTarget[target] = second;
        }
        const name = n._namesByTarget[target] || `${brand} ${model}`;

        const data = {
            deviceId: `${name}_${brand}_${model}`,
            ip,
            port,
            localAddress,
            searchSocket,
            name,
            model,
            brand,
            family: FAMILY,
            firmware,
        };

        onFound(data, x32DeviceNew(data));
    };


    n._blockedSet = (blocked) => {
        if (blocked.join() === n._blocked.join()) return;
        n._blocked = blocked;
        onBlocked?.(blocked);
    };


    n._blockedReport = () => {
        n._blockedSet(n._udpOSCForSearching
            .filter(e => e.bindAddress() && e.blocked())
            .map(e => e.bindAddress()));
    };


    n._searchIntervalClear = () => {
        if (!n._searchInterval) return;
        clearInterval(n._searchInterval);
        n._searchInterval = null;
    };


    // Exported
    n.searchStart = async (ip, port) => {
        // searchStop clears the manual target; keep it for the unicast socket below
        const manualTarget = n._manualTarget;

        await n.searchStop();
        n._manualTarget = manualTarget;

        n._udpOSCForSearching = [];
        let nextI = 0;
        const addSearchSocket = async (destAddress, portFinal, localAddress, enableBroadcast) => {
            const searchSocket = udpOSCSearchNew(destAddress, portFinal, localAddress, enableBroadcast);
            await searchSocket.open();
            n._udpOSCForSearching[nextI] = searchSocket;
            discoveryAddresses.forEach((address) => {
                searchSocket.addListener(address, n._makeOnDeviceFound(localAddress, searchSocket, address));
            });
            nextI += 1;
        };

        const openSearchSocket = async (destAddress, portFinal, localAddress, enableBroadcast) => {
            try {
                await addSearchSocket(destAddress, portFinal, localAddress, enableBroadcast);
            } catch (error) {
                console.error(`Search socket failed for ${destAddress}: ${error.message}`);
            }
        };

        const interfaces = getLANInterfaces();
        if (Array.isArray(interfaces)) {
            const doIt = async (i = 0) => {
                if (i === interfaces.length) return;
                const { broadcastAddress, localAddress } = interfaces[i];
                // Loopback is the in-app demo. It is unicast and does not need SO_BROADCAST.
                const loopback = localAddress === '127.0.0.1' || broadcastAddress === '127.0.0.1';
                await openSearchSocket(broadcastAddress, port || PORT, localAddress, !loopback);
                await doIt(i + 1);
            };
            await doIt();
        }

        // Manual connect talks to the typed address directly, so it still works
        // when the device cannot send broadcast.
        if (manualTarget) {
            await openSearchSocket(manualTarget.ip, manualTarget.port, null, false);
        }

        if (!n._udpOSCForSearching.length) {
            throw new Error('Unable to bind UDP socket for LAN');
        }

        const broadcast = () => {
            n._udpOSCForSearching.forEach((e) => {
                e.roundStart();
                discoveryAddresses.forEach((address) => {
                    e.send(address);
                    if (e.broadcastEnabled()) e.sendTo(GLOBAL_BROADCAST, address);
                });
            });
            n._blockedReport();
        };
        broadcast();
        n._searchInterval = setInterval(broadcast, DEVICES_SEARCH_INTERVAL);
    };


    n.searchStop = async () => {
        if (!n._udpOSCForSearching) return;

        const doIt = async (i = 0) => {
            if (i === n._udpOSCForSearching.length) return;
            await n._udpOSCForSearching[i].close();
            await doIt(i + 1);
        };
        await doIt();

        n._manualTarget = null;
        n._blockedSet([]);

        if (!n._searchInterval) return;
        n._searchIntervalClear();
    };


    n.searchInIPPortStart = async (ip, port) => {
        n._manualTarget = { ip, port: Number(port) || PORT };
        await n.searchStart(null, port);
    };


    n.searchInIPPortStop = async () => {
        await n.searchStop();
    };


    return n;
};
