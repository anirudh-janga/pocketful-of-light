/** A model on the graphics chip: its corners, how many of them to draw, and how they are counted. */
export interface Model { o: WebGLVertexArrayObject; ni: number; type: number; put?: WebGLBuffer | null }
type Counted = (raw: ArrayBuffer, at: number, corners: number, ends: number) => Model;
export function artOf(file: string): string;
export function part(file: string, dir: string): Promise<ArrayBuffer>;
export function open_(packed: ArrayBuffer): Promise<ArrayBuffer>;
export function makeReaders(gl: WebGL2RenderingContext): {
  solidOf(raw: ArrayBuffer, corners: number, ends: number, many?: boolean): Model;
  floraOf(raw: ArrayBuffer, corners: number, ends: number): Model[];
  homeOf: Counted;
  carOf: Counted;
  pictureOf(image: ImageBitmap, unit: number, mip?: boolean): WebGLTexture;
};
