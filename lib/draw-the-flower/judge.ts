import masksFile from "./masks.json";
import { FLOWERS } from "./flowers";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(FLOWERS.map((flower) => [flower.title, flower.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.flowers,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(flowerTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(flowerTitle, strokes);
}

export function compareDrawings(
  flowerTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(flowerTitle, drawings);
}
