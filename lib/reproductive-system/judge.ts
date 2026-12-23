import {
  REPRODUCTIVE_PARTS,
  reproductivePart,
  type ReproductivePanel,
  type ReproductivePartId,
} from "./data";

export type ReproductivePlacement = {
  id: ReproductivePartId;
  panel: ReproductivePanel;
  x: number;
  y: number;
};

export type ReproductiveJudgeResult = {
  score: number;
  rationale: string;
  parts: Array<{
    id: ReproductivePartId;
    name: string;
    panel: ReproductivePanel;
    score: number;
    distance: number | null;
    target: { panel: ReproductivePanel; x: number; y: number };
  }>;
  placed: number;
};

type Target = { x: number; y: number; tolerance?: number };

// Percent coordinates inside each 500 x 700 panel. Every target is a valid anatomical
// placement for the label; tubular structures accept positions along their whole course.
// TARGETS stay server-side until the results screen reveals them.
const TARGETS: Record<ReproductivePartId, Target[]> = {
  // Male reproductive system
  bladder: [{ x: 51, y: 21.6, tolerance: 0.07 }],
  prostate: [{ x: 50, y: 34.2, tolerance: 0.055 }],
  "seminal-vesicle": [
    { x: 33.6, y: 28.6, tolerance: 0.055 },
    { x: 36.8, y: 29.3, tolerance: 0.055 },
    { x: 39.6, y: 30.4, tolerance: 0.055 },
  ],
  "vas-deferens": [
    { x: 20.4, y: 45.0, tolerance: 0.055 },
    { x: 22.0, y: 31.4, tolerance: 0.055 },
    { x: 29.0, y: 17.9, tolerance: 0.055 },
    { x: 37.6, y: 16.9, tolerance: 0.055 },
  ],
  epididymis: [
    { x: 32.8, y: 70.6, tolerance: 0.05 },
    { x: 41.6, y: 69.7, tolerance: 0.05 },
    { x: 47.2, y: 72.9, tolerance: 0.05 },
  ],
  testis: [{ x: 39, y: 76.4, tolerance: 0.07 }],
  scrotum: [
    { x: 22.4, y: 74.3, tolerance: 0.06 },
    { x: 27.0, y: 81.4, tolerance: 0.06 },
    { x: 38.0, y: 88.6, tolerance: 0.06 },
    { x: 50.4, y: 85.0, tolerance: 0.06 },
    { x: 56.6, y: 77.1, tolerance: 0.06 },
  ],
  penis: [
    { x: 66.9, y: 55.4, tolerance: 0.065 },
    { x: 72.6, y: 60.4, tolerance: 0.065 },
    { x: 77.1, y: 64.2, tolerance: 0.065 },
  ],
  urethra: [
    { x: 52.4, y: 37.1, tolerance: 0.04 },
    { x: 58.1, y: 46.4, tolerance: 0.04 },
    { x: 68.1, y: 60.3, tolerance: 0.04 },
    { x: 74.5, y: 65.7, tolerance: 0.04 },
  ],
  "corpus-cavernosum": [
    { x: 70.4, y: 54.2, tolerance: 0.045 },
    { x: 75.6, y: 58.6, tolerance: 0.045 },
  ],
  "corpus-spongiosum": [
    { x: 64.9, y: 57.5, tolerance: 0.045 },
    { x: 70.0, y: 61.9, tolerance: 0.045 },
  ],
  "glans-penis": [{ x: 83.3, y: 69.5, tolerance: 0.065 }],
  "cowpers-gland": [
    { x: 47.2, y: 43.1, tolerance: 0.035 },
    { x: 52.8, y: 46.6, tolerance: 0.035 },
  ],
  foreskin: [{ x: 79.2, y: 65.9, tolerance: 0.045 }],

  // Female reproductive system
  uterus: [
    { x: 50, y: 26.5, tolerance: 0.06 },
    { x: 42, y: 33.5, tolerance: 0.06 },
    { x: 58, y: 33.5, tolerance: 0.06 },
    { x: 50, y: 38.5, tolerance: 0.06 },
  ],
  endometrium: [{ x: 50, y: 38, tolerance: 0.055 }],
  myometrium: [
    { x: 38, y: 35.7, tolerance: 0.05 },
    { x: 62, y: 35.7, tolerance: 0.05 },
    { x: 50, y: 24.5, tolerance: 0.05 },
  ],
  cervix: [{ x: 50, y: 55.5, tolerance: 0.05 }],
  vagina: [
    { x: 50, y: 64.0, tolerance: 0.05 },
    { x: 50, y: 68.5, tolerance: 0.05 },
    { x: 50, y: 73.0, tolerance: 0.05 },
    { x: 50, y: 77.0, tolerance: 0.05 },
  ],
  vulva: [
    { x: 50, y: 89.5, tolerance: 0.06 },
    { x: 37, y: 87.5, tolerance: 0.06 },
    { x: 63, y: 87.5, tolerance: 0.06 },
  ],
  clitoris: [{ x: 50, y: 78.6, tolerance: 0.045 }],
  "urethral-opening": [{ x: 50, y: 82.0, tolerance: 0.035 }],
  "labia-majora": [
    { x: 37, y: 87.5, tolerance: 0.055 },
    { x: 63, y: 87.5, tolerance: 0.055 },
  ],
  "labia-minora": [
    { x: 45.2, y: 87.1, tolerance: 0.04 },
    { x: 54.8, y: 87.1, tolerance: 0.04 },
  ],
  ovaries: [
    { x: 18, y: 37.4, tolerance: 0.055 },
    { x: 82, y: 37.4, tolerance: 0.055 },
  ],
  "fallopian-tubes": [
    { x: 34, y: 27.1, tolerance: 0.05 },
    { x: 26, y: 22.6, tolerance: 0.05 },
    { x: 19, y: 21.1, tolerance: 0.05 },
    { x: 13, y: 23.6, tolerance: 0.05 },
    { x: 9.2, y: 29.3, tolerance: 0.05 },
    { x: 8.4, y: 35.0, tolerance: 0.05 },
    { x: 9.6, y: 40.0, tolerance: 0.05 },
    { x: 66, y: 27.1, tolerance: 0.05 },
    { x: 74, y: 22.6, tolerance: 0.05 },
    { x: 81, y: 21.1, tolerance: 0.05 },
    { x: 87, y: 23.6, tolerance: 0.05 },
    { x: 90.8, y: 29.3, tolerance: 0.05 },
    { x: 91.6, y: 35.0, tolerance: 0.05 },
    { x: 90.4, y: 40.0, tolerance: 0.05 },
  ],
  fimbriae: [
    { x: 12.8, y: 45.4, tolerance: 0.05 },
    { x: 87.2, y: 45.4, tolerance: 0.05 },
  ],
  "ovarian-ligament": [
    { x: 30, y: 37.4, tolerance: 0.05 },
    { x: 70, y: 37.4, tolerance: 0.05 },
  ],
};

const X_SCALE = 0.7;
const DEFAULT_TOLERANCE = 0.09;

function targetsFor(id: ReproductivePartId): Target[] {
  const targets = TARGETS[id];
  if (!targets || targets.length === 0) {
    throw new Error(`No anatomical target is configured for reproductive label "${id}".`);
  }
  return targets;
}

function closest(id: ReproductivePartId, placement: ReproductivePlacement | undefined) {
  const part = reproductivePart(id);
  const targets = targetsFor(id);
  const first = targets[0]!;
  if (!placement) {
    return { score: 0, distance: null, target: { panel: part.panel, x: first.x, y: first.y } };
  }
  if (placement.panel !== part.panel) {
    return { score: 0, distance: null, target: { panel: part.panel, x: first.x, y: first.y } };
  }
  let bestScore = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestTarget = first;
  for (const target of targets) {
    const tolerance = target.tolerance ?? DEFAULT_TOLERANCE;
    const dx = ((placement.x - target.x) / 100) * X_SCALE;
    const dy = (placement.y - target.y) / 100;
    const distance = Math.hypot(dx, dy);
    const score = Math.max(0, 1 - distance / tolerance);
    if (score > bestScore) {
      bestScore = score;
      bestDistance = distance;
      bestTarget = target;
    }
  }
  return {
    score: Math.round(bestScore * 100),
    distance: Math.round(bestDistance * 1000) / 1000,
    target: { panel: part.panel, x: bestTarget.x, y: bestTarget.y },
  };
}

/**
 * Local rules-based judge for the male/female label-placement game. Labels placed on
 * the wrong diagram score zero. No vision model or paid API is called.
 */
export function judgeReproductive(
  placements: ReproductivePlacement[],
  activePartIds: readonly ReproductivePartId[] = REPRODUCTIVE_PARTS.map((part) => part.id),
): ReproductiveJudgeResult {
  const byId = new Map(placements.map((placement) => [placement.id, placement]));
  const active = activePartIds.map((id) => reproductivePart(id));
  const parts = active.map((part) => {
    const result = closest(part.id, byId.get(part.id));
    return { id: part.id, name: part.name, panel: part.panel, ...result };
  });
  const score = active.length
    ? Math.round(parts.reduce((sum, part) => sum + part.score, 0) / active.length)
    : 0;
  const placed = placements.length;
  const best = [...parts].sort((a, b) => b.score - a.score)[0];
  let rationale = `${placed} of ${active.length} labels placed. Scores reflect how close each label is to the correct structure on the correct diagram.`;
  if (score >= 85) {
    rationale = `Excellent anatomy! Your placements averaged ${score}% accuracy across ${placed} labels.`;
  } else if (score >= 60) {
    rationale = `Good work. Your placements averaged ${score}% accuracy; ${best?.name.toLowerCase() ?? "one label"} was your closest match.`;
  } else if (placed > 0) {
    rationale = `Your placements averaged ${score}% accuracy. ${best?.name ?? "Keep going"} was closest; check both diagrams and try another round.`;
  }
  return { score, rationale, parts, placed };
}

export function reproductiveTargetForTest(id: ReproductivePartId) {
  const targets = targetsFor(id);
  const target = targets[0]!;
  return { panel: reproductivePart(id).panel, x: target.x, y: target.y };
}

export function reproductiveTargetsForTest(id: ReproductivePartId) {
  return targetsFor(id).map((target) => ({ ...target }));
}
