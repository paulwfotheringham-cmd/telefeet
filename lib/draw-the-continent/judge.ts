import masksFile from "./masks.json";
import { CONTINENTS } from "./continents";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(CONTINENTS.map((continent) => [continent.title, continent.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.continents,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(continentTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(continentTitle, strokes);
}

export function compareDrawings(
  continentTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(continentTitle, drawings);
}
