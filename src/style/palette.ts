import { hue } from './paint.ts';
// The colours of the land and the water. Numbers only.
export const GRASS = ['#7ca548', '#8fb356', '#6a9847', '#a6bd66'].map(hue);
export const ROCK = ['#b7a48f', '#958a83'].map(hue);
export const SLATE = ['#7f879c', '#9d9ca6'].map(hue);
export const [SAND, HAY, WOOD, SNOW, ICE] = ['#e4d3a6', '#c9bd62', '#54814c', '#fdfbf6', '#c4e2ec'].map(hue);
export const DEEP = '#2f7f9e';
export const SHALLOW = '#6cc3bd';
