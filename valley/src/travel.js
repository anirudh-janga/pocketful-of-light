// Going from one place to another. Each place is a page of its own (ride.html),
// so everything the last one drew is given back before the next is built. The
// page round it (index.html, shell.js) keeps the sound and shows the tunnel.
const q = new URLSearchParams(location.search), shell = parent !== window && parent.railway;
export const ticket = q.has('train') ? { train: +q.get('train') || 0, way: /^(side|front|window|inside|line|sky|walk)$/.test(q.get('way')) ? q.get('way') : 'side', hour: Math.min(24, Math.max(0, +q.get('hour') || 9)), passing: q.get('passing') !== '0', tour: q.get('tour') || '' } : null;
export function depart({ at, name, picture, train, way, hour, passing, tour = '' }) {
  const to = 'ride.html?' + new URLSearchParams({ at, train, way, hour: hour.toFixed(2), passing: passing ? 1 : 0, tour });
  if (shell) shell.travel(to, name, picture); else location.href = to;
}
export const arrived = () => shell && shell.arrived();
