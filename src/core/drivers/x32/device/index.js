// Requirements
import { udpOSCControllerNew } from '../../../controllers/udpOSC/index.js';
import { getLocalAddressForIP } from '../../../helpers/lan.js';
import { bus } from './bus/index.js';
import { input } from './input/index.js';
import { talkback } from './talkback/index.js';
import { scene } from './scene/index.js';
import { snippet } from './snippet/index.js';
import { show } from './show/index.js';
import { patchbay } from './patchbay/index.js';
import { mg } from './mg/index.js';
import { dca } from './dca/index.js';
import { output } from './output/index.js';
import { card } from './card/index.js';
import { aes50 } from './aes50/index.js';
import { automix } from './automix/index.js';
import { configuration } from './configuration/index.js';
import { fx } from './fx/index.js';


// Constants
// The desk drops a remote client that stops renewing, so the subscription is resent on a
// fixed loop well inside that window.
const DEVICE_KEEP_ALIVE_DELAY = 3 * 1000;

// Renews the update subscription. The desk sends no acknowledgement for it.
const SUBSCRIBE_ADDRESS = '/xremote';

// Answered immediately, so it doubles as the ping that proves the desk is still there.
const PING_ADDRESS = '/xinfo';


// Exported
export const x32DeviceNew = (data) => {
    const n = {};

    n._keepAliveListenerRemove = null;


    n.connect = async () => {
        n._udpOSC.sendImmediate(SUBSCRIBE_ADDRESS);
    };


    n.halt = async () => {
        await n._udpOSC.halt();
    };


    n.resume = async () => {
        await n._udpOSC.resume();
        n._udpOSC.sendImmediate(SUBSCRIBE_ADDRESS);
        n._udpOSC.sendImmediate(PING_ADDRESS);
    };


    n.keepAlive = () => {
        n._udpOSC.sendImmediate(SUBSCRIBE_ADDRESS);
        n._udpOSC.sendImmediate(PING_ADDRESS);
    };


    n.keepAliveDelay = DEVICE_KEEP_ALIVE_DELAY;


    n.disconnect = async () => {};


    n.dispose = async () => {
        if (n._keepAliveListenerRemove) {
            n._keepAliveListenerRemove();
        }
        await n._udpOSC.close();
    };


    n.initialize = async (onKeepAlive, initData = data) => {
        const {
            ip, port, model, firmware, localAddress, searchSocket,
        } = initData;
        const bindAddress = localAddress || getLocalAddressForIP(ip) || undefined;

        n._udpOSC = udpOSCControllerNew(ip, port, bindAddress);
        if (searchSocket) {
            const socket = await searchSocket.detachSocket();
            if (socket) await n._udpOSC.adoptSocket(socket);
            else throw new Error('Search socket unavailable');
        } else {
            await n._udpOSC.open();
        }
        n._keepAliveListenerRemove = n._udpOSC.addListener(PING_ADDRESS, onKeepAlive);

        const {
            cacheRefetch, cacheClear, cacheSnapshot, cacheRestore, cacheDirty,
            read, readFresh, get, set, setBatch, setLocal, send, subscribe,
            sendQueueDrained, sendQueueOutstanding, drawnWaitingKeys, fetchPacerState,
        } = n._udpOSC;

        n.features = {
            cacheRefetch,
            cacheClear,
            cacheSnapshot,
            cacheRestore,
            cacheDirty,
            sendQueueDrained,
            sendQueueOutstanding,
            drawnWaitingKeys,
            fetchPacerState,
            bus: bus({
                read, readFresh, get, set, model, subscribe,
            }),
            input: input({
                read, get, set, model, subscribe,
            }),
            talkback: talkback({
                read, readFresh, get, set, model,
            }),
            // Scenes take whole commands rather than a value at an address, so this is
            // the one concept that needs the raw send.
            scene: scene({
                read, readFresh, get, set, setLocal, send,
            }),
            snippet: snippet({
                read, readFresh, get, set, setLocal, send,
            }),
            show: show({
                read, readFresh, get, set, send,
            }),
            patchbay: patchbay({
                read, get, set, model, firmware, subscribe,
            }),
            output: output({
                read, get, set, model, subscribe,
            }),
            card: card({ read, get }),
            aes50: aes50({ read, get }),
            mg: mg({ read, get, set }),
            dca: dca({
                read, get, set, subscribe,
            }),
            automix: automix({ read, get, set }),
            configuration: configuration({
                read, readFresh, get, set, setBatch,
            }),
            fx: fx({
                read, get, set, setBatch, model,
            }),
        };
    };


    n.capture = options => n._udpOSC.capture(options);


    return n;
};
