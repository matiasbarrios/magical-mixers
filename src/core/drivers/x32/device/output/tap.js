// Requirements
import { signalChooser } from '../signalChooser.js';
import { isOwn, outputOwnOsc } from './options.js';


// Exported
// Only an Output that picks its signal itself has a tap. The rest are tapped at the Out,
// P16 or Aux that feeds them.
export const tap = ({ read, get, set }) => signalChooser({ read, get, set }, isOwn, outputOwnOsc).tap;
