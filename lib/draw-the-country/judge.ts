import masksFile from "./masks.json";
import { COUNTRIES } from "./countries";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(COUNTRIES.map((country) => [country.title, country.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.countries,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(countryTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(countryTitle, strokes);
}

export function compareDrawings(
  countryTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(countryTitle, drawings);
}
