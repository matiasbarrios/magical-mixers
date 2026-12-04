// Requirements
import { getLANInterfaces } from '../../helpers/lan.js';
import { udpOSCSearchNew } from '../../controllers/udpOSC/index.js';
import { xAirDeviceNew } from './device/index.js';
import { modelBrand, modelResolve } from './model.js';


// Constants
// Not derivable from brand or model: each family covers several of both.
const FAMILY = 'xair';

const PORT = 10024;

const DEVICES_SEARCH_INTERVAL = 2 * 1000;

const discoveryAddresses = ['/info'];


// Exported
export const xAirSearchNew = (onFound, onBlocked) => {
    const n = {};

    // Internal
    n._searchInterval = null;
    n._manualTarget = null;
    n._blocked = [];


    n._makeOnDeviceFound = (localAddress, searchSocket) => (ip, port, ...values) => {
        // Only process messages with expected number of parameters
        // This avoids processing our own broadcast messages
        if (values?.length !== 4) return;

        const [, name, reportedModel, firmware] = values;

        // Channel count is the only distinction the driver uses.
        const model = modelResolve(reportedModel);
        if (!model) return;

        if (n._manualTarget) {
            const targetPort = n._manualTarget.port || PORT;
            if (ip !== n._manualTarget.ip || Number(port) !== Number(targetPort)) return;
        }

        const brand = modelBrand(model);

        const data = {
            deviceId: `${name}_${brand}_${model}`,
            ip,
            port,
            localAddress,
            searchSocket,
            name: name || `${brand} ${model}`,
            model,
            brand,
            family: FAMILY,
            firmware,
        };

        onFound(data, xAirDeviceNew(data));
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
            const onFound = n._makeOnDeviceFound(localAddress, searchSocket);
            discoveryAddresses.forEach(address => searchSocket.addListener(address, onFound));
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
                discoveryAddresses.forEach(address => e.send(address));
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
