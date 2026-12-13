import masksFile from "./masks.json";
import { APPLIANCES } from "./appliances";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(APPLIANCES.map((appliance) => [appliance.title, appliance.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.appliances,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(applianceTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(applianceTitle, strokes);
}

export function compareDrawings(
  applianceTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(applianceTitle, drawings);
}
