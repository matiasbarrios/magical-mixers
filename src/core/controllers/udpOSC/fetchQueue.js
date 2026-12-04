// Exported
// Reads are paced like writes, but a read is only worth sending while something still wants
// it: when one reaches the front and nobody does, it is dropped without spending its slot.
// Otherwise the next screen waits out the thousands of reads of the last one.
//
// The gap comes from the pacer and is measured from the turn that just ran. It is never won
// back: a late setTimeout must not fire the missed slots as a burst.
export const fetchQueueNew = (pacer) => {
    const queue = [];
    const queued = new Set();
    let drainTimer = null;
    let draining = false;

    const cancelDrain = () => {
        if (drainTimer === null) return;
        clearTimeout(drainTimer);
        drainTimer = null;
    };

    const clear = () => {
        queue.length = 0;
        queued.clear();
    };

    const scheduleNext = (sendItem) => {
        drainTimer = setTimeout(() => {
            drainTimer = null;
            sendItem();
        }, pacer.paceMs());
    };

    // Dropping costs nothing: only a read somebody still wants takes a slot on the wire.
    const takeNextLive = () => {
        while (queue.length) {
            const item = queue.shift();
            queued.delete(item.address);
            if (!item.isLive || item.isLive()) return item;
        }
        return null;
    };

    const drainStep = (canSend, doSend) => {
        if (!canSend()) {
            clear();
            cancelDrain();
            draining = false;
            return;
        }

        const item = takeNextLive();
        if (item) {
            doSend(item.address, ...item.args);
            pacer.sent(item.address);
        }

        if (queue.length > 0) {
            scheduleNext(() => drainStep(canSend, doSend));
        } else {
            draining = false;
        }
    };

    const startDrain = (canSend, doSend) => {
        if (draining) return;
        draining = true;
        scheduleNext(() => drainStep(canSend, doSend));
    };

    return {
        // One read in flight per OSC address: a remount or a keepFresh tick that asks for a
        // path already queued rides on the read that is already waiting its turn.
        enqueue(
            canSend, doSend, address, isLive, ...args
        ) {
            if (!canSend()) return undefined;
            if (queued.has(address)) return undefined;

            queued.add(address);
            queue.push({ address, isLive, args });
            startDrain(canSend, doSend);

            return queue.length * pacer.paceMs();
        },
        dispose() {
            cancelDrain();
            clear();
            draining = false;
        },
        get pending() {
            return queue.length;
        },
    };
};
