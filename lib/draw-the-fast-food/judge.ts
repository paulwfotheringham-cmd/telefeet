import masksFile from "./masks.json";
import { FOODS } from "./foods";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(FOODS.map((food) => [food.title, food.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.foods,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(foodTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(foodTitle, strokes);
}

export function compareDrawings(
  foodTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(foodTitle, drawings);
}
