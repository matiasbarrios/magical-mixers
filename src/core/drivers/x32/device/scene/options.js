// Constants
// The desk holds one show at a time, and that show carries a hundred scene slots. It
// numbers them from zero, unlike almost everything else it addresses.
const SCENE_COUNT = 100;


// Exported
export const options = Array.from({ length: SCENE_COUNT }, (unused, i) => ({
    id: i,
    number: `${i}`,
}));


export const sceneGet = sceneId => options.find(o => o.id === Number(sceneId));


// Scene slots pad to three digits, unlike the two the buses use
export const sceneOsc = (sceneId) => {
    const scene = sceneGet(sceneId);
    if (!scene) return null;
    return `/-show/showfile/scene/${scene.number.padStart(3, '0')}`;
};


// The type every dataset command takes first, since the same commands move snippets and
// presets around too.
export const DATASET = 'scene';
