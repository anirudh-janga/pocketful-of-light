// What other places read from the village's data: where each drawing of a person lies on their sheet.
/** x, y, width, height on the sheet; then from the feet to its left edge and up to its top; then how many dots a unit has. */
export type Drawing = [number, number, number, number, number, number, number];
export const DATA: { people: Record<string, Record<string, Drawing>> };
