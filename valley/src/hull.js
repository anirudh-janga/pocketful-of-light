import * as THREE from 'three';
// The space each engine, carriage and wagon takes up, so that the camera knows
// when it has come up against one.
const point = new THREE.Vector3();
const inverse = new THREE.Matrix4();
const step = new THREE.Matrix4();
const part = new THREE.Box3();
const boxes = new WeakMap();

// the box round a vehicle, measured once from what is drawn
export function hullOf(vehicle) {
  const known = boxes.get(vehicle);
  if (known) return known;
  const box = new THREE.Box3();
  vehicle.group.updateMatrixWorld(true);
  inverse.copy(vehicle.group.matrixWorld).invert();
  vehicle.group.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.union(part.copy(o.geometry.boundingBox).applyMatrix4(step.multiplyMatrices(inverse, o.matrixWorld)));
  });
  boxes.set(vehicle, box);
  return box;
}

// the vehicle this spot is in, or almost touching. `margin` says how near counts, for each
export function vehicleAt(vehicles, spot, margin = () => 0.16) {
  for (const vehicle of vehicles) {
    const { group } = vehicle;
    if (!group.visible || group.position.distanceToSquared(spot) > 36) continue;
    group.updateMatrixWorld();
    const box = hullOf(vehicle);
    if (box.distanceToPoint(group.worldToLocal(point.copy(spot))) < margin(vehicle)) return vehicle;
  }
  return null;
}
