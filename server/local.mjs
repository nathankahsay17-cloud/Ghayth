await import('./restore.mjs');
import {start} from './runtime.mjs';
import {install} from './farm.mjs';
start({app:'ghayth',install});
