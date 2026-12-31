// Keeps the game on this device for the next visit. The work is done by public/sw.js.

/** Once the game is running: starts the keeper, and tells it which files this visit used. */
export async function keepForNextTime(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('./sw.js');
    const { active } = await navigator.serviceWorker.ready;
    const used = performance.getEntriesByType('resource').map((r) => r.name).filter((name) => /\/assets\/[^/]+\.(js|css)$/.test(name));
    active?.postMessage(used);
  } catch { /* it is only quicker with it */ }
}
