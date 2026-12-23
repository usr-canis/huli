// Works out the trees beside the page, so that he never stutters for them.
import { Trees } from './trees.js';
const trees = new Trees();
onmessage = ({ data: { mask, near, id } }) => { if (mask) trees.mask(...mask); else postMessage({ id, trees: trees.near(...near) }); };
