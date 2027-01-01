// The films: each changes the tone in its own way
// how each film answers light: how it mixes colors, its curve in red, green and blue (bend, contrast, deepest shadow, brightest white), its grain (strength, size) and how lamps bleed into it
const sat = (k, [a, b, c] = [1, 1, 1]) => { const l = [.26, .62, .12], m = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = (l[i] * (1 - k) + (i === j ? k : 0)) * [a, b, c][j]; return m; };   // by columns
export const FILMS = [
  { id: 'plain', name: 'Plain', look: 'linear-gradient(#8fc1e0,#7fa858)', mix: sat(1), bend: [1, 1, 1], snap: [0, 0, 0], low: [0, 0, 0], top: [1, 1, 1], grain: [0, 1.2], halo: 0 },
  { id: 'alpine', name: 'Alpine', look: 'linear-gradient(#2f8fe0,#3f9a2c)', note: 'A slide film. Deep skies, rich greens, fine grain', mix: sat(1.36, [1.01, .985, 1.03]), bend: [1.07, 1.05, .99], snap: [.38, .38, .34], low: [-.018, -.016, -.004], top: [1, 1, 1.01], grain: [.018, 1.1], halo: .05 },
  { id: 'honey', name: 'Honey', look: 'linear-gradient(#f2d79a,#c98b45)', note: 'A portrait film. Soft contrast, warm skin, creamy whites', mix: sat(.93, [1.04, 1, .93]), bend: [.89, .94, 1.0], snap: [.22, .20, .12], low: [.032, .027, .036], top: [1, .985, .925], grain: [.028, 1.5], halo: .12 },
  { id: 'station', name: 'Old station', look: 'linear-gradient(#9fb3a8,#6b6a55)', note: 'A holiday film left in a drawer. Green shadows, yellowed whites', mix: sat(.72, [1, 1, .96]), bend: [.99, .91, .97], snap: [.34, .30, .24], low: [.034, .062, .052], top: [.99, .97, .86], grain: [.05, 1.9], halo: .16 },
  { id: 'night', name: 'Night train', look: 'linear-gradient(#274a78,#f08a5a)', note: 'A cinema film for lamplight. Blue shadows, red glow round lamps', mix: sat(1.04, [.86, .99, 1.20]), bend: [1.02, .97, .89], snap: [.36, .34, .28], low: [.010, .020, .046], top: [1, .98, .96], grain: [.045, 1.7], halo: 1 },
  { id: 'ink', name: 'Ink', look: 'linear-gradient(#ddd,#333)', note: 'Black and white, pushed. Strong contrast, coarse grain', mix: [.34, .34, .34, .50, .50, .50, .16, .16, .16], bend: [1.03, 1.03, 1.04], snap: [.66, .66, .66], low: [.012, .012, .014], top: [.99, .98, .955], grain: [.085, 2.0], halo: .2 },
];

