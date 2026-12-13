import masksFile from "./masks.json";
import { ORGANS } from "./organs";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(ORGANS.map((organ) => [organ.title, organ.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.organs,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(organTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(organTitle, strokes);
}

export function compareDrawings(
  organTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(organTitle, drawings);
}
