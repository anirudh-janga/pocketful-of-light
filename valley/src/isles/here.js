import { edelbrook } from './edelbrook/index.js';
// Which place on the island this page is showing: ?at=<id>, or Edelbrook.
export const ISLES = { edelbrook };
export const HERE = (() => { const id = new URLSearchParams(globalThis.location?.search || '').get('at'); return ISLES[id] ? id : 'edelbrook'; })();
export const isle = ISLES[HERE];
