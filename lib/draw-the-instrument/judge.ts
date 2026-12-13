import masksFile from "./masks.json";
import { INSTRUMENTS } from "./instruments";
import type { Stroke } from "./drawing";
import { createShapeJudge } from "../draw-shape-judge";

const titles = new Map(INSTRUMENTS.map((instrument) => [instrument.title, instrument.id]));

const judge = createShapeJudge({
  width: masksFile.width,
  height: masksFile.height,
  masks: masksFile.instruments,
  titles,
  maskKind: "line",
  lockAspect: true,
});

export function scoreDrawing(instrumentTitle: string, strokes: Stroke[]): number {
  return judge.scoreDrawing(instrumentTitle, strokes);
}

export function compareDrawings(
  instrumentTitle: string,
  drawings: Array<{ playerId: string; strokes: Stroke[] }>,
) {
  return judge.compareDrawings(instrumentTitle, drawings);
}
