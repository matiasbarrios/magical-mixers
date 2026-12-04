// Requirements
import { xAirSearchNew } from './xair/search.js';
import { x32SearchNew } from './x32/search.js';


// Exported
export const driversNew = (onFound, onBlocked) => {
    const n = {};


    // Internal
    n._drivers = [];
    n._blockedByDriver = [];


    n._onBlocked = i => (blocked) => {
        n._blockedByDriver[i] = blocked;
        onBlocked?.([...new Set(n._blockedByDriver.flat())]);
    };


    // Exported
    n.searchStart = async (ip, port) => {
        await Promise.all(n._drivers.map(d => d.searchStart(ip, port)));
    };


    n.searchStop = async () => {
        await Promise.all(n._drivers.map(d => d.searchStop()));
    };


    n.searchInIPPortStart = async (ip, port) => {
        await Promise.all(n._drivers.map(d => d.searchInIPPortStart(ip, port)));
    };


    n.searchInIPPortStop = async (ip, port) => {
        await Promise.all(n._drivers.map(d => d.searchInIPPortStop(ip, port)));
    };


    n._drivers.push(xAirSearchNew(onFound, n._onBlocked(0)));
    n._drivers.push(x32SearchNew(onFound, n._onBlocked(1)));


    return n;
};
