// Requirements
import { Buffer } from 'buffer';
import { fromBuffer as oscFromBuffer, toBuffer as oscToBuffer } from '../../core/helpers/osc.js';
import { scaleLinear } from '../../core/helpers/scale.js';


// Constants
const listeningIpDefault = '127.0.0.1';

const listeningPortDefault = 10024;

const subscriptionInterval = 200;

const keepAliveTimeout = 10 * 1000;

const knownAddresses = ['/-snap/save', '/-snap/load'];

const floodingMaxMessages = 2;

const floodingTimeWindow = 1000;

const METER_REQUESTS = ['/meters', '/batchsubscribe', '/renew'];

const subscriptionLengths = {
    '/meters/0': (8 * 2) + 4,
    '/meters/1': (40 * 2) + 4,
    '/meters/2': (36 * 2) + 4,
    '/meters/3': (56 * 2) + 4,
    '/meters/4': (100 * 2) + 4,
    '/meters/5': (44 * 2) + 4,
    '/meters/6': (39 * 2) + 4,
    '/meters/7': (16 * 2) + 4,
    '/meters/8': (4 * 2) + 4,
};


// Internal
// How the X Air family asks for meters: /meters names the bank and the answer comes back on
// it. The desk packs short integers of dB times 256; one simulated byte of dB per position
// reads back close enough through that.
const xAirMeters = {
    request: (oscAddress, args) => {
        if (oscAddress === '/meters') return { reply: args[0].value, bank: args[0].value };
        const bank = `/${args[0].value}`;
        return { reply: bank, bank };
    },
    size: bank => subscriptionLengths[bank],
    payload: (bank, values) => Buffer.from(values),
};


// Exported
export const createVirtualDesk = ({
    deviceName,
    deviceModel,
    deviceFirmware,
    addressesValues,
    // Families differ in how they are discovered and kept alive. Defaults are X Air.
    keepAliveAddress = '/xremotenfb',
    infoAddresses = ['/info'],
    infoReply = ({ ip, name, model, firmware }) => [ip, name, model, firmware],
    // Addresses that are commands rather than values. A desk that stores scenes needs
    // them: /save does not write to /save, it changes something else entirely.
    commands = {},
    // How meters are asked for and packed. `request` says where the answers go and which
    // bank they come from; `size` is how many values a bank simulates; `payload` packs them.
    meters = xAirMeters,
}) => {
    let provider = null;
    let socketId = null;
    let unlistenMessageReceived = null;
    let listeningAddress = null;
    let metersValues = {};
    const metersValuesSubscriptions = {};
    let subscriptions = {};
    let changeListeners = {};
    const flood = {};

    const dbScale = scaleLinear()
        .domain([-1, 1])
        .range([-90, 0]);

    const createRadioVolumeSimulator = ({
        smoothness = 0.9,
        volatility = 0.1,
    } = {}) => {
        let x = 0;

        return function getDb() {
            const w = (Math.random() * 2 - 1) * volatility;
            x = smoothness * x + w;
            x = Math.max(-1, Math.min(1, x));
            return dbScale(x);
        };
    };

    const floodingCheck = (address) => {
        if (!flood[address]) flood[address] = [];
        const now = Date.now();
        flood[address] = flood[address]
            .filter(t => now - t < floodingTimeWindow);
        flood[address].push(Date.now());
        if (flood[address].length > floodingMaxMessages) {
            console.warn(`${address} ${flood[address].length} times / ${floodingTimeWindow} ms`);
        }
    };

    const initializeSimulatedWave = (bank) => {
        const length = meters.size(bank);
        if (!length) {
            throw new Error(`No subscription length for ${bank}`);
        }

        const simulators = Array(length).fill(0).map(() => createRadioVolumeSimulator({
            smoothness: 0.85,
            volatility: 0.55,
        }));
        const r = { values: simulators.map(s => s()) };
        r.interval = setInterval(() => {
            r.values = simulators.map(s => s());
        }, subscriptionInterval);
        return r;
    };

    // The number in the path is 1-based and bit 0 is group 1.
    const busesInGroupAddresses = (groupAddress, groupNumber) => {
        const bit = Number(groupNumber) - 1;
        return Object.keys(addressesValues).filter((address) => {
            if (!address.endsWith(groupAddress)) return false;
            const n = Number(addressesValues[address]);
            if (!Number.isFinite(n)) return false;
            return ((n >> bit) & 1) === 1;
        });
    };

    const doWrite = (
        oscAddress, args, ip, port, force = false
    ) => {
        addressesValues[oscAddress] = args[0].value;

        Object.keys(changeListeners).forEach((sIp) => {
            Object.keys(changeListeners[sIp]).forEach((sPort) => {
                const nSPort = parseInt(sPort, 10);
                if (!force && sIp === ip && nSPort === port) return;
                provider.udpMessageSend(socketId, sIp, nSPort, oscToBuffer({
                    address: oscAddress,
                    args,
                }));
            });
        });
    };

    const processOSCMessage = (buffer, ip, port) => {
        try {
            const decodedMessage = oscFromBuffer(buffer);
            const { address: oscAddress, args } = decodedMessage;

            // A client asks for and renews one meter subscription per bus it shows, so meter
            // requests come in bulk on purpose
            if (!METER_REQUESTS.includes(oscAddress)) floodingCheck(oscAddress);

            if (oscAddress === '/status') {
                provider.udpMessageSend(socketId, ip, port, oscToBuffer({
                    address: '/status',
                    args: ['active', listeningAddress, deviceName],
                }));
                return;
            }

            if (oscAddress === keepAliveAddress) {
                if (!changeListeners[ip]) changeListeners[ip] = {};
                if (!changeListeners[ip][port]) {
                    changeListeners[ip][port] = {};
                } else {
                    clearTimeout(changeListeners[ip][port].expiration);
                }
                changeListeners[ip][port].expiration = setTimeout(() => {
                    delete changeListeners[ip][port];
                }, keepAliveTimeout);
                return;
            }

            if (METER_REQUESTS.includes(oscAddress)) {
                const request = args?.length ? meters.request(oscAddress, args) : null;
                if (!request) {
                    console.log('No meters address provided');
                    return;
                }

                const subscriptionId = `${ip}:${port}:${request.reply}`;

                // A renewal names the subscription, not the bank, and renews nothing the desk
                // has already forgotten
                const bank = request.bank || subscriptions[subscriptionId]?.bank;
                if (!bank) return;

                if (!metersValues[bank]) {
                    try {
                        metersValues[bank] = initializeSimulatedWave(bank);
                    } catch (error) {
                        console.log(error);
                        return;
                    }
                }
                if (!metersValuesSubscriptions[bank]) {
                    metersValuesSubscriptions[bank] = {};
                }
                metersValuesSubscriptions[bank][subscriptionId] = true;

                if (!subscriptions[subscriptionId]) {
                    subscriptions[subscriptionId] = {
                        bank,
                        interval: setInterval(() => {
                            provider.udpMessageSend(socketId, ip, port, oscToBuffer({
                                address: request.reply,
                                args: meters.payload(bank, metersValues[bank].values),
                            }));
                        }, subscriptionInterval),
                    };
                } else {
                    clearTimeout(subscriptions[subscriptionId].expiration);
                }
                subscriptions[subscriptionId].expiration = setTimeout(() => {
                    if (!subscriptions[subscriptionId]) return;
                    if (subscriptions[subscriptionId].interval) {
                        clearInterval(subscriptions[subscriptionId].interval);
                    }
                    delete subscriptions[subscriptionId];
                }, keepAliveTimeout);

                return;
            }

            if (oscAddress === '/unsubscribe') {
                if (!args?.length) return;

                const subscriptionId = `${ip}:${port}:${args[0].value}`;
                const subscription = subscriptions[subscriptionId];
                if (!subscription) return;

                clearTimeout(subscription.expiration);
                clearInterval(subscription.interval);
                delete subscriptions[subscriptionId];

                const { bank } = subscription;
                if (metersValuesSubscriptions[bank]) {
                    delete metersValuesSubscriptions[bank][subscriptionId];
                    if (!Object.keys(metersValuesSubscriptions[bank]).length && metersValues[bank]) {
                        clearInterval(metersValues[bank].interval);
                        delete metersValues[bank];
                    }
                }

                return;
            }

            if (oscAddress === '/-snap/delete') {
                const sceneId = args[0].value || 0;
                provider.udpMessageSend(socketId, ip, port, oscToBuffer({
                    address: `/-snap/${sceneId.toString().padStart(2, '0')}/name`,
                    args: '',
                }));
                return;
            }

            if (oscAddress.startsWith('/dca/') && oscAddress.endsWith('/fader') && args?.length) {
                const dcaNumber = oscAddress.replace('/dca/', '').replace('/fader', '');
                doWrite(oscAddress, args, ip, port);
                busesInGroupAddresses('/grp/dca', dcaNumber).forEach((a) => {
                    doWrite(
                        a.replace('/grp/dca', '/mix/fader'), args, ip, port, true
                    );
                });
                return;
            }

            if (commands[oscAddress] && args?.length) {
                commands[oscAddress](args.map(a => a.value), addressesValues);
                return;
            }

            if (!oscAddress || addressesValues[oscAddress] === undefined) {
                if (!knownAddresses.includes(oscAddress)) {
                    console.log('OSC message with no value:', oscAddress, args);
                }
                provider.udpMessageSend(socketId, ip, port, oscToBuffer({
                    address: oscAddress,
                    args: 0,
                }));
                return;
            }

            if (!args || !args.length) {
                provider.udpMessageSend(socketId, ip, port, oscToBuffer({
                    address: oscAddress,
                    args: addressesValues[oscAddress],
                }));
                return;
            }

            doWrite(oscAddress, args, ip, port);
        } catch (err) {
            console.error('Error processing OSC message:', err);
        }
    };

    const run = async ({ ip, port, platform }) => {
        provider = platform;
        const listeningIp = ip || listeningIpDefault;
        const listeningPort = port || listeningPortDefault;
        if (!listeningIp) {
            console.error('No listening address found');
            return;
        }

        infoAddresses.forEach((address) => {
            addressesValues[address] = infoReply({
                address,
                ip: listeningIp,
                name: deviceName,
                model: deviceModel,
                firmware: deviceFirmware,
            });
        });

        socketId = await provider.udpSocketOpen(listeningIp, listeningPort);
        console.log(`Virtual ${deviceModel} listening on`, listeningIp, listeningPort);
        unlistenMessageReceived = provider.onUDPMessageReceived((buffer, ipReceived, portReceived) => {
            processOSCMessage(buffer, ipReceived, portReceived);
        }, socketId);
    };

    const stop = async () => {
        console.log(`Virtual ${deviceModel} stopped`);
        if (unlistenMessageReceived) unlistenMessageReceived();
        Object.values(metersValues).forEach((m) => {
            clearInterval(m.interval);
        });
        metersValues = {};
        Object.values(changeListeners).forEach((c1) => {
            Object.values(c1).forEach((c2) => {
                clearTimeout(c2.expiration);
            });
        });
        changeListeners = {};
        Object.values(subscriptions).forEach((s) => {
            if (s.expiration) clearTimeout(s.expiration);
            if (s.interval) clearInterval(s.interval);
        });
        subscriptions = {};
        if (provider && socketId) await provider.udpSocketClose(socketId);
        provider = null;
        listeningAddress = null;
        socketId = null;
    };

    return { run, stop };
};
