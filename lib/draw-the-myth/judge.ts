import masksFile from "./masks.json";
import { CREATURES } from "./creatures";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(CREATURES.map((creature) => [creature.title, creature.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.creatures,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(creatureTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(creatureTitle, strokes);
}

export function compareDrawings(
  creatureTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(creatureTitle, drawings);
}
