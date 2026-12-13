import masksFile from "./masks.json";
import { ANIMALS } from "./animals";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(ANIMALS.map((animal) => [animal.title, animal.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.animals,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(animalTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(animalTitle, strokes);
}

export function compareDrawings(
  animalTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(animalTitle, drawings);
}
