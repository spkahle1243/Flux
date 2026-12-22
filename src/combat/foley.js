// Renders the sounds away from the game's own thread, so a sound heard for the first time never costs a frame.
import { render } from './synth.js';
onmessage = (e) => { const { id, name, v, q, voice } = e.data, a = render(name, v + 1, q, voice); postMessage({ id, a }, [a.buffer]); };
