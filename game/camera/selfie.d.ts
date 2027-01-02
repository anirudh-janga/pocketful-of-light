export const POSES: [id: string, name: string][];
export const MOODS: [id: string, name: string][];
export const REACH: number;
export const BEHIND: number;
export const LENSES: number[];
export function aimAt(drawing: { arm: number; head: number; foot: number }, half: number, wide: boolean): [across: number, up: number];
export function friendAt(half: number, wide: boolean, tall: number): [across: number, up: number];
export function faceNow(mood: string, time: number, taking: boolean, friend: boolean): string | null;
export function selfieTitle(names: string[], place: string): string;
