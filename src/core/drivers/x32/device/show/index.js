// Requirements
import { cue } from './cue/index.js';
import { name } from './name.js';
import { position } from './position.js';
import { scope } from './scope.js';


// Exported
// What the showfile is, as opposed to what is inside it (`scene`, `snippet`).
//
// `scope` is the show's answer to what a recall may change; a scene's own scope narrows it.
//
// `cue` is the running order, and `position` is where the operator stands in it, or in the
// scenes or the snippets.
export const show = ({
    read, readFresh, get, set, send,
}) => ({
    has: (c) => { c(true); },
    name: name({ read, get, set }),
    position: position({ read, get }),
    scope: scope({
        read, readFresh, get, set,
    }),
    cue: cue({
        read, get, set, send,
    }),
});
