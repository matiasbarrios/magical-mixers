// Exported
// The name the desk answers /xinfo with, and the one the app lists it by.
export const device = ({ read, get, set }) => ({
    name: {
        name: 'Name',
        type: 'string',
        has: (c) => { c(true); },
        read: () => read('/-prefs/name'),
        get: c => get('/-prefs/name', c),
        set: v => set('/-prefs/name', v),
    },
});
