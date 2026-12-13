import masksFile from "./masks.json";
import { LANDMARKS } from "./landmarks";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(LANDMARKS.map((landmark) => [landmark.title, landmark.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.landmarks,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(landmarkTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(landmarkTitle, strokes);
}

export function compareDrawings(
  landmarkTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(landmarkTitle, drawings);
}
