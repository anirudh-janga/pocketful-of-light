import * as THREE from 'three';
/** The greens of the plant being drawn, and how finely it is drawn. */
export interface Helpers {
  LEAF: THREE.Color;
  STEM: THREE.Color;
  isFar: () => boolean;
  fine: number;
}

export type LeafShape = 'lance' | 'ovate' | 'strap' | 'paddle' | 'blade';
/** A leaf's outline: stations along its midrib, each [how far along, how wide there] (both 0…1). */
export type Outline = [number, number][];
export const OUTLINE: Record<LeafShape, Outline> = {
  // (A leaf widens quickly from its stalk, runs full, and draws out to a point.)
  lance: [
    [0, 0.16],
    [0.22, 0.82],
    [0.5, 1],
    [0.8, 0.6],
    [1, 0],
  ],
  ovate: [
    [0, 0.2],
    [0.15, 0.78],
    [0.4, 1],
    [0.68, 0.86],
    [0.9, 0.4],
    [1, 0],
  ],
  // (A stiff pointed blade: an aloe's leaf, a bird of paradise's beak.)
  blade: [
    [0, 0.12],
    [0.42, 1],
    [1, 0],
  ],
  strap: [
    [0, 0.7],
    [0.3, 1],
    [0.72, 0.8],
    [1, 0],
  ],
  paddle: [
    [0, 0.12],
    [0.22, 0.86],
    [0.6, 1],
    [0.88, 0.6],
    [1, 0],
  ],
};

// --- Leaves by habit -----------------------------------------------------------------------------


/** Does this species use one of the shapes in this file? */
