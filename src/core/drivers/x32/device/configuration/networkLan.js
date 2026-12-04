// Requirements
import { isValidIP } from '../../../../helpers/values.js';
import { switchSetting } from './setting.js';


// Constants
const OCTETS = [0, 1, 2, 3];


// Internal
// The desk keeps each address as four integers, one per octet.
const readIp = (read, part) => () => OCTETS
    .map(i => read(`/-prefs/ip/${part}/${i}`) ?? 0).join('.');


const getIp = (read, get, part) => (c) => {
    const offs = OCTETS.map(i => get(`/-prefs/ip/${part}/${i}`, () => { c(readIp(read, part)()); }));
    return () => { offs.forEach(off => off && off()); };
};


const setIp = (set, setBatch, part) => (v) => {
    const octets = v.split('.').map(p => parseInt(p, 10));
    if (octets.length !== 4 || !octets.every(o => o >= 0 && o <= 255)) return;
    const writes = octets.map((value, i) => ({ address: `/-prefs/ip/${part}/${i}`, value }));
    if (setBatch) setBatch(writes);
    else writes.forEach(({ address, value }) => set(address, value));
};


const address = ({
    read, get, set, setBatch,
}, part, name) => ({
    name,
    type: 'string',
    isValid: isValidIP,
    minLength: 1,
    maxLength: 15,
    hideIf: values => values['networkLan-dhcp'] === true,
    has: (c) => { c(true); },
    read: readIp(read, part),
    get: getIp(read, get, part),
    set: setIp(set, setBatch, part),
});


// Exported
// Only the wired network: the desk has no wifi.
export const networkLan = io => ({
    dhcp: switchSetting(io)('/-prefs/ip/dhcp', 'DHCP'),
    ip: address(io, 'addr', 'IP'),
    mask: address(io, 'mask', 'Subnet mask'),
    gateway: address(io, 'gateway', 'Gateway'),
});
