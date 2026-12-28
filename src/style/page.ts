import { Sample } from './sample.ts';
import { VIEWS } from './views.ts';
// The style sheet as a page: one picture for each view, or one alone for the check.
const canvas = document.createElement('canvas');
const sample = new Sample(canvas);
const draw = (name: string): string => {
  sample.draw({ w: 640, h: 400, ...VIEWS[name] });
  return canvas.toDataURL();
};
if (!location.search.includes('still')) {
  for (const name of Object.keys(VIEWS)) {
    const figure = document.createElement('figure');
    const picture = new Image(640, 400);
    picture.src = draw(name);
    picture.alt = name;
    const caption = document.createElement('figcaption');
    caption.textContent = name;
    figure.append(picture, caption);
    document.body.append(figure);
  }
}
Object.assign(globalThis, { style: { draw, names: Object.keys(VIEWS) } });
