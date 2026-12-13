import type { Stroke } from "../lib/draw-the-animal/drawing";

export const MASK_WIDTH = 120;
export const MASK_HEIGHT = 80;

/** Turns a stored outline mask into strokes, as if the player traced the answer. */
export function traceMask(
  masks: Record<string, string>,
  id: string,
  width = MASK_WIDTH,
  height = MASK_HEIGHT,
): Stroke[] {
  const packed = masks[id];
  if (!packed) throw new Error(`missing mask ${id}`);
  const bytes = Buffer.from(packed, "base64");
  const strokes: Stroke[] = [];
  for (let index = 0; index < width * height; index++) {
    if (((bytes[index >> 3]! >> (index & 7)) & 1) === 0) continue;
    const x = Math.round(((index % width) / (width - 1)) * 1000);
    const y = Math.round((Math.floor(index / width) / (height - 1)) * 1000);
    strokes.push({ color: "#0f172a", size: 8, points: [x, y, x, y] });
  }
  return strokes;
}

/** A dense, meaningless scribble that covers most of the canvas. */
export function scribble(): Stroke[] {
  const points: number[] = [];
  for (let line = 0; line <= 48; line++) {
    const y = Math.round(20 + (line / 48) * 960);
    points.push(line % 2 === 0 ? 20 : 980, y);
  }
  return [{ color: "#0f172a", size: 22, points }];
}

/** Shifts and scales a set of strokes without changing its shape. */
export function moveStrokes(strokes: Stroke[], dx: number, dy: number, scale = 1): Stroke[] {
  return strokes.map((stroke) => ({
    ...stroke,
    points: stroke.points.map((value, index) => {
      const axis = index % 2 === 0 ? 500 + dx : 500 + dy;
      return Math.max(0, Math.min(1000, Math.round(axis + (value - 500) * scale)));
    }),
  }));
}

/** Mirrors a drawing left-to-right, the way many players draw the same animal. */
export function mirrorStrokes(strokes: Stroke[]): Stroke[] {
  return strokes.map((stroke) => ({
    ...stroke,
    points: stroke.points.map((value, index) => (index % 2 === 0 ? 1000 - value : value)),
  }));
}
