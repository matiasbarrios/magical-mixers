// Requirements
import {
    udpSocketOpen,
    udpSocketClose,
    udpMessageSend,
    onUDPMessageReceived,
    onUDPError,
} from './node/udp.js';
import { getLANBroadcastAddress, getLocalAddressForIP } from './node/lan.js';


// Exported
export const nodePlatform = {
    udpSocketOpen,
    udpSocketClose,
    udpMessageSend,
    onUDPMessageReceived,
    onUDPError,
    getLANBroadcastAddress,
    getLocalAddressForIP,
};
