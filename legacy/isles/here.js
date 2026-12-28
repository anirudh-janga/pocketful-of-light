import { edelbrook } from './edelbrook/index.js';
import { marigold } from './marigold/index.js';
import { snowbell } from './snowbell/index.js';
import { windmere } from './windmere/index.js';
import { lavender } from './lavender/index.js';
import { saltwhistle } from './saltwhistle/index.js';
import { coppermill } from './coppermill/index.js';
// Which place on the island this page is showing: ?at=<id>, or Edelbrook.
export const ISLES = { edelbrook, marigold, snowbell, windmere, lavender, saltwhistle, coppermill };
export const HERE = (() => { const id = new URLSearchParams(globalThis.location?.search || '').get('at'); return ISLES[id] ? id : 'edelbrook'; })();
export const isle = ISLES[HERE];
// how a building is written in the journal. Edelbrook's keep their first, short names, so old journals still count
export const homeId = (i, type) => (i === edelbrook ? type : `${i.id}-${type}`);
