import masksFile from "./masks.json";
import { FEATURES } from "./features";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(FEATURES.map((feature) => [feature.title, feature.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.features,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(featureTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(featureTitle, strokes);
}

export function compareDrawings(
  featureTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(featureTitle, drawings);
}
