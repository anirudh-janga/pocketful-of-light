import { CARS as EXPRESS } from './trains/express.js';
import { CARS as LOCAL } from './trains/local.js';
import { CARS as GOODS } from './trains/goods.js';
import { CARS as RAILCAR } from './trains/railcar.js';
import { CARS as SLEEPER } from './trains/sleeper.js';
// The five trains: what each is called and which carriages it has, and how to build them.
export const CARS = { ...EXPRESS, ...LOCAL, ...GOODS, ...RAILCAR, ...SLEEPER };
export const GAP = 0.2; // between one carriage and the next
export const TRAINS = [
  { id: 'express', name: 'Lakeside Express', kind: 'passenger', livery: 'crimson', cars: ['express', 'expressTender', 'expressCoach', 'expressCoach', 'expressDining', 'expressCoach', 'expressTail'], speed: 3.7 },
  { id: 'local', name: 'Meadow Local', kind: 'passenger', livery: 'brunswick', cars: ['local', 'localLuggage', 'localCarriage', 'localMilk'], speed: 3.3 },
  { id: 'goods', name: 'Mountain Goods', kind: 'goods', livery: 'black', cars: ['goods', 'goodsTender', 'goodsLogs', 'goodsBarrels', 'goodsBoat', 'goodsHay', 'goodsStone', 'goodsVan'], speed: 3.1 },
  { id: 'railcar', name: 'Tea Garden Railcar', kind: 'passenger', livery: 'teal', cars: ['arrow', 'arrowTrailer'], speed: 3.5 },
  { id: 'sleeper', name: 'Moonlight Sleeper', kind: 'passenger', livery: 'moonlight', cars: ['sleeper', 'sleeperTender', 'sleeperCar', 'sleeperSaloon', 'sleeperLast'], speed: 3.4 },
];
