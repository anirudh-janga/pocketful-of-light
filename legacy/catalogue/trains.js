import * as THREE from 'three';
import { TRAINS, CARS, GAP } from '../roster.js';
import { Steam } from '../lib/steam.js';
import { LAMP_GAP } from '../track.js';
import { Inside, ROOM_NAMES } from '../inside.js';
import { group } from './make.js';
// The five trains: whole, one vehicle at a time, and the rooms inside. They run
// on the spot, on rails you cannot see.
const NAMES = {
  express: 'Engine', expressTender: 'Tender', expressCoach: 'Coach', expressDining: 'Dining car',
  expressTail: 'Observation car',
  local: 'Engine', localLuggage: 'Luggage van', localCarriage: 'Carriage', localMilk: 'Milk wagon',
  goods: 'Engine', goodsTender: 'Tender', goodsLogs: 'Log wagon', goodsBarrels: 'Barrel wagon',
  goodsBoat: 'Boat wagon', goodsHay: 'Hay wagon', goodsStone: 'Stone wagon', goodsVan: "Guard's van",
  arrow: 'Front car', arrowTrailer: 'Back car',
  sleeper: 'Engine', sleeperTender: 'Tender', sleeperCar: 'Sleeping car', sleeperSaloon: 'Saloon',
  sleeperLast: 'Last car',
};
export const vehicleName = (id) => NAMES[id];

const RUNNING = [['', 'Run'], ['slow', 'Creep into the station'], ['stand', 'Stand at the platform']];
// builds the vehicles in a row, front first, and keeps their wheels, bells and steam going
function run(train, ids) {
  const cars = ids.map((id) => ({ ...CARS[id].build(), length: CARS[id].length }));
  const long = cars.reduce((sum, c) => sum + c.length + GAP, -GAP);
  let front = long / 2;
  for (const c of cars) {
    c.group.position.x = front - c.length / 2;
    front -= c.length + GAP;
  }
  const object = group(...cars.map((c) => c.group));
  const steam = new Steam(), engine = cars.find((c) => c.steam && c.smoke);
  steam.mesh.userData.air = true;
  if (engine) object.add(steam.mesh);
  let want = train.speed;
  const driver = { v: train.speed, speed: train.speed, run: 0, wait: 0, cars };
  let due = 0;
  return {
    object,
    act(id) { want = id === 'stand' ? 0 : id === 'slow' ? 1 : train.speed; },
    update(t, dt) {
      driver.v += Math.min(dt * 0.9, Math.max(-dt * 1.6, want - driver.v)); // as gently as in the game
      driver.run += driver.v * dt;
      for (const c of cars) {
        for (const w of c.wheels || []) w.mesh.rotation.z = -driver.run / (w.r || 0.2);
        c.animate?.(driver.run, driver, dt);
      }
      if (!engine) return;
      due -= dt;
      if (due <= 0 && dt > 0) {
        due = driver.v > 0.4 ? 0.13 : 0.6;
        const chimney = engine.smoke[0].clone().add(engine.group.position);
        steam.puff(chimney, driver.v > 0.4, -driver.v); // left behind, as if the train moved on
      }
      steam.update(dt);
    },
  };
}
export const trains = TRAINS.map((T) => ({
  id: `train-${T.id}`, name: T.name, from: [0.5, 0.2], acts: RUNNING, make: () => run(T, T.cars),
}));
export const carriages = TRAINS.flatMap((T) => [...new Set(T.cars)].map((id) => ({
  id: `car-${id}`, name: NAMES[id], shelf: T.name, from: [0.5, 0.2], acts: RUNNING, make: () => run(T, [id]),
})));

export const rooms = TRAINS.map((T) => ({
  id: `room-${T.id}`, name: ROOM_NAMES[`room-${T.id}`], shelf: T.name, inside: true, ground: false,
  acts: [['', 'Out in the open'], ['tunnel', 'Through a tunnel']],
  make() {
    const inside = new Inside(), stand = group(), scene = group();
    // the room only needs to know where its carriage is and how fast it goes
    const car = { group: stand, hidden: false };
    inside.enter({ id: T.id, v: T.speed, cars: T.cars.map(() => car) }, scene);
    const eye = new THREE.Vector3();
    inside.update(0, 0.016, 0, 0);
    inside.seat(eye);
    const { yaw, pitch } = inside.now.o;
    let dark = 0, want = 0;
    return {
      object: scene, eye, look: [Math.PI / 2 + yaw, pitch],
      act(id) { want = id === 'tunnel' ? 1 : 0; },
      update(t, dt) {
        dark += (want - dark) * (1 - Math.exp(-dt * 2));
        inside.update(t, dt, dark, LAMP_GAP - ((t * T.speed) % LAMP_GAP)); // the lamps on the wall go by
      },
    };
  },
}));
