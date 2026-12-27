// Just enough of a browser for the layout modules to load in Node. The place is
// chosen with AT=<id>, as the page chooses it with ?at=<id>.
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.location ??= { search: process.env.AT ? `?at=${process.env.AT}` : '', hash: '' };
