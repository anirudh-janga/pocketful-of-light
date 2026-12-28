// The nine places on the island. x, y are where they stand on the pixel map.
export const PLACES9 = [
  { id: 'edelbrook', name: 'Edelbrook', kind: 'village', x: 206, y: 124, open: true, about: 'Lakes, tea gardens and chalets under the snow' },
  { id: 'marigold', name: 'Port Marigold', kind: 'city', x: 84, y: 186, open: true, about: 'A harbour city in sunny colours' },
  { id: 'highcrown', name: 'Highcrown', kind: 'city', x: 160, y: 204, about: 'A castle city on a great rock' },
  { id: 'lanternfall', name: 'Lanternfall', kind: 'town', x: 298, y: 92, about: 'Tea houses and lanterns above a gorge' },
  { id: 'windmere', name: 'Windmere', kind: 'town', x: 296, y: 184, open: true, about: 'Windmills, canals and tulips' },
  { id: 'coppermill', name: 'Coppermill', kind: 'town', x: 106, y: 110, open: true, about: 'Copper roofs in an autumn forest' },
  { id: 'snowbell', name: 'Snowbell', kind: 'village', x: 200, y: 46, open: true, about: 'Log cabins under the northern lights' },
  { id: 'saltwhistle', name: 'Saltwhistle', kind: 'village', x: 364, y: 142, open: true, about: 'Painted huts beside the sea' },
  { id: 'lavender', name: 'Lavender End', kind: 'village', x: 232, y: 212, open: true, about: 'Honey stone farms in purple fields' },
];
// the main line, place by place, with the bends between them
export const LINE = [[84, 180], [72, 148], [104, 116], [132, 78], [168, 58], [200, 52], [246, 60], [298, 98], [338, 116], [360, 142], [340, 170], [296, 190], [264, 210], [232, 220], [196, 224], [160, 212], [120, 206]];
export const BRANCHES = [[[200, 52], [214, 74], [222, 96]], [[160, 212], [176, 186], [184, 146]]];
