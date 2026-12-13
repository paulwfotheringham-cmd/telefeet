import masksFile from "./masks.json";
import { WEAPONS } from "./weapons";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(WEAPONS.map((weapon) => [weapon.title, weapon.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.weapons,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(weaponTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(weaponTitle, strokes);
}

export function compareDrawings(
  weaponTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(weaponTitle, drawings);
}
