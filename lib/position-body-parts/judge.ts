import { BODY_PARTS, type BodyPartId } from "./data";

export type BodyPartPlacement = {
  id: BodyPartId;
  x: number;
  y: number;
};

export type BodyJudgeResult = {
  score: number;
  rationale: string;
  parts: Array<{
    id: BodyPartId;
    name: string;
    score: number;
    distance: number | null;
    target: { x: number; y: number };
  }>;
  placed: number;
};

type Target = { x: number; y: number; tolerance?: number };

// Percent coordinates on the 700 x 1000 body boards (front and back views share the same
// silhouette). Every part has one or more valid anatomical positions; paired or diffuse
// structures accept either side or several representative sites. Targets stay server-side
// until the results screen.
const BODY_TARGETS: Record<BodyPartId, Target[]> = {
  // Nervous system and senses
  brain: [{ x: 50, y: 7.6, tolerance: 0.045 }],
  "spinal-cord": [{ x: 50, y: 40.2, tolerance: 0.07 }],
  "peripheral-nerves": [
    { x: 33.5, y: 33, tolerance: 0.055 }, { x: 66.5, y: 33, tolerance: 0.055 },
    { x: 26, y: 47, tolerance: 0.05 }, { x: 74, y: 47, tolerance: 0.05 },
    { x: 43, y: 68, tolerance: 0.05 }, { x: 57, y: 68, tolerance: 0.05 },
    { x: 43.5, y: 84, tolerance: 0.05 }, { x: 56.5, y: 84, tolerance: 0.05 },
    { x: 50, y: 10, tolerance: 0.04 }, { x: 50, y: 50, tolerance: 0.045 },
  ],
  eyes: [{ x: 46.2, y: 9.6, tolerance: 0.025 }, { x: 53.8, y: 9.6, tolerance: 0.025 }],
  "optic-nerves": [{ x: 48.2, y: 9.9, tolerance: 0.022 }, { x: 51.8, y: 9.9, tolerance: 0.022 }],
  "vestibular-system": [{ x: 44.1, y: 10.1, tolerance: 0.028 }, { x: 55.9, y: 10.1, tolerance: 0.028 }],
  "nasal-cavity": [{ x: 48.6, y: 11.3, tolerance: 0.022 }, { x: 51.4, y: 11.3, tolerance: 0.022 }],
  tongue: [{ x: 50, y: 14.9, tolerance: 0.022 }],
  "olfactory-epithelium": [{ x: 50, y: 10.2, tolerance: 0.022 }],
  "paranasal-sinuses": [
    { x: 50, y: 9.0, tolerance: 0.026 }, { x: 46.8, y: 10.9, tolerance: 0.026 },
    { x: 53.2, y: 10.9, tolerance: 0.026 },
  ],

  // Head, neck and ear detail
  skull: [{ x: 50, y: 5.4, tolerance: 0.035 }],
  mandible: [{ x: 50, y: 16.3, tolerance: 0.035 }],
  hyoid: [{ x: 50, y: 18.2, tolerance: 0.026 }],
  thyroid: [{ x: 50, y: 21.1, tolerance: 0.03 }],
  parathyroid: [{ x: 48.4, y: 21.1, tolerance: 0.02 }, { x: 51.6, y: 21.1, tolerance: 0.02 }],
  pituitary: [{ x: 50, y: 10.9, tolerance: 0.018 }],
  pineal: [{ x: 50, y: 8.7, tolerance: 0.018 }],
  hypothalamus: [{ x: 49.2, y: 9.8, tolerance: 0.018 }],
  mouth: [{ x: 50, y: 14.2, tolerance: 0.024 }],
  "salivary-glands": [
    { x: 44.5, y: 13.2, tolerance: 0.028 }, { x: 55.5, y: 13.2, tolerance: 0.028 },
    { x: 46.4, y: 16.0, tolerance: 0.028 }, { x: 53.6, y: 16.0, tolerance: 0.028 },
  ],
  larynx: [{ x: 50, y: 19.4, tolerance: 0.026 }],
  pharynx: [{ x: 50, y: 16.8, tolerance: 0.028 }],
  tonsils: [{ x: 47, y: 14.6, tolerance: 0.022 }, { x: 53, y: 14.6, tolerance: 0.022 }],
  "nasal-bone": [{ x: 50, y: 9.7, tolerance: 0.024 }],
  "nasal-septum": [{ x: 50, y: 11.4, tolerance: 0.022 }],
  "ear-canal": [{ x: 41.8, y: 10.4, tolerance: 0.032 }, { x: 58.2, y: 10.4, tolerance: 0.032 }],
  malleus: [{ x: 42.7, y: 10.5, tolerance: 0.029 }, { x: 57.3, y: 10.5, tolerance: 0.029 }],
  incus: [{ x: 43.3, y: 10.6, tolerance: 0.029 }, { x: 56.7, y: 10.6, tolerance: 0.029 }],
  stapes: [{ x: 44.0, y: 10.7, tolerance: 0.027 }, { x: 56.0, y: 10.7, tolerance: 0.027 }],
  "tympanic-membrane": [{ x: 42.5, y: 10.6, tolerance: 0.031 }, { x: 57.5, y: 10.6, tolerance: 0.031 }],
  hair: [{ x: 50, y: 4.3, tolerance: 0.03 }],

  // Bones and joints
  clavicle: [{ x: 43.7, y: 23.4, tolerance: 0.035 }, { x: 56.3, y: 23.4, tolerance: 0.035 }],
  scapula: [{ x: 45.5, y: 28.5, tolerance: 0.055 }, { x: 54.5, y: 28.5, tolerance: 0.055 }],
  ribs: [
    { x: 43.5, y: 28, tolerance: 0.055 }, { x: 43.5, y: 33.5, tolerance: 0.055 },
    { x: 56.5, y: 28, tolerance: 0.055 }, { x: 56.5, y: 33.5, tolerance: 0.055 },
  ],
  sternum: [{ x: 50, y: 29.5, tolerance: 0.04 }],
  spine: [{ x: 50, y: 42, tolerance: 0.08 }],
  sacrum: [{ x: 50, y: 56.4, tolerance: 0.045 }],
  coccyx: [{ x: 50, y: 59.4, tolerance: 0.035 }],
  humerus: [{ x: 33.5, y: 33, tolerance: 0.045 }, { x: 66.5, y: 33, tolerance: 0.045 }],
  radius: [{ x: 26, y: 47.5, tolerance: 0.035 }, { x: 74, y: 47.5, tolerance: 0.035 }],
  ulna: [{ x: 30, y: 48.5, tolerance: 0.035 }, { x: 70, y: 48.5, tolerance: 0.035 }],
  "hand-bones": [{ x: 27, y: 59.5, tolerance: 0.04 }, { x: 73, y: 59.5, tolerance: 0.04 }],
  pelvis: [
    { x: 39.5, y: 57.0, tolerance: 0.045 }, { x: 60.5, y: 57.0, tolerance: 0.045 },
    { x: 50, y: 57.5, tolerance: 0.045 },
  ],
  femur: [{ x: 43.6, y: 67.5, tolerance: 0.055 }, { x: 56.4, y: 67.5, tolerance: 0.055 }],
  patella: [{ x: 44, y: 77, tolerance: 0.026 }, { x: 56, y: 77, tolerance: 0.026 }],
  tibia: [{ x: 43.5, y: 83.5, tolerance: 0.03 }, { x: 56.5, y: 83.5, tolerance: 0.03 }],
  fibula: [{ x: 41, y: 83, tolerance: 0.03 }, { x: 59, y: 83, tolerance: 0.03 }],
  calcaneus: [{ x: 42.5, y: 93.2, tolerance: 0.038 }, { x: 57.5, y: 93.2, tolerance: 0.038 }],
  metatarsals: [{ x: 42.3, y: 93.6, tolerance: 0.038 }, { x: 57.7, y: 93.6, tolerance: 0.038 }],
  "foot-bones": [{ x: 42.3, y: 93.2, tolerance: 0.05 }, { x: 57.7, y: 93.2, tolerance: 0.05 }],
  "achilles-tendon": [{ x: 42.7, y: 90.8, tolerance: 0.038 }, { x: 57.3, y: 90.8, tolerance: 0.038 }],
  nails: [
    { x: 25.2, y: 63.4, tolerance: 0.028 }, { x: 29.2, y: 63.4, tolerance: 0.028 },
    { x: 70.8, y: 63.4, tolerance: 0.028 }, { x: 74.8, y: 63.4, tolerance: 0.028 },
  ],

  // Cardiovascular and respiratory
  trachea: [{ x: 50, y: 22.2, tolerance: 0.032 }],
  lungs: [{ x: 43.2, y: 31, tolerance: 0.07 }, { x: 56.8, y: 31, tolerance: 0.07 }],
  bronchi: [{ x: 50, y: 27.2, tolerance: 0.03 }],
  bronchioles: [{ x: 44.2, y: 33.5, tolerance: 0.05 }, { x: 55.8, y: 33.5, tolerance: 0.05 }],
  heart: [{ x: 54.2, y: 32.8, tolerance: 0.055 }],
  arteries: [
    { x: 50, y: 35.5, tolerance: 0.05 }, { x: 47.5, y: 23, tolerance: 0.035 },
    { x: 52.5, y: 23, tolerance: 0.035 }, { x: 44.5, y: 29, tolerance: 0.04 },
    { x: 55.5, y: 29, tolerance: 0.04 }, { x: 26, y: 47, tolerance: 0.04 },
    { x: 74, y: 47, tolerance: 0.04 }, { x: 43.5, y: 84, tolerance: 0.04 },
    { x: 56.5, y: 84, tolerance: 0.04 },
  ],
  veins: [
    { x: 50, y: 36.5, tolerance: 0.05 }, { x: 46.5, y: 23.5, tolerance: 0.035 },
    { x: 53.5, y: 23.5, tolerance: 0.035 }, { x: 43.5, y: 29.5, tolerance: 0.04 },
    { x: 56.5, y: 29.5, tolerance: 0.04 }, { x: 25.5, y: 47.5, tolerance: 0.04 },
    { x: 74.5, y: 47.5, tolerance: 0.04 }, { x: 43, y: 84.5, tolerance: 0.04 },
    { x: 57, y: 84.5, tolerance: 0.04 },
  ],
  capillaries: [
    { x: 25.5, y: 45, tolerance: 0.055 }, { x: 74.5, y: 45, tolerance: 0.055 },
    { x: 43, y: 68, tolerance: 0.05 }, { x: 57, y: 68, tolerance: 0.05 },
    { x: 43, y: 84, tolerance: 0.05 }, { x: 57, y: 84, tolerance: 0.05 },
    { x: 50, y: 10, tolerance: 0.04 }, { x: 50, y: 45, tolerance: 0.045 },
  ],
  "intercostal-muscles": [{ x: 43.2, y: 30.5, tolerance: 0.045 }, { x: 56.8, y: 30.5, tolerance: 0.045 }],
  diaphragm: [{ x: 50, y: 39.0, tolerance: 0.03 }],
  thymus: [{ x: 50, y: 26.2, tolerance: 0.028 }],
  "mammary-glands": [{ x: 43.5, y: 35.5, tolerance: 0.035 }, { x: 56.5, y: 35.5, tolerance: 0.035 }],
  esophagus: [{ x: 50, y: 32.5, tolerance: 0.05 }],

  // Digestive system
  liver: [{ x: 44.5, y: 41, tolerance: 0.05 }],
  stomach: [{ x: 58, y: 42.5, tolerance: 0.04 }],
  pancreas: [{ x: 51.5, y: 45.8, tolerance: 0.024 }],
  spleen: [{ x: 59.5, y: 41.8, tolerance: 0.042 }],
  gallbladder: [{ x: 41.8, y: 45.0, tolerance: 0.026 }],
  "small-intestine": [{ x: 50, y: 51.6, tolerance: 0.045 }],
  "large-intestine": [
    { x: 42.5, y: 48.5, tolerance: 0.038 }, { x: 57.5, y: 48.5, tolerance: 0.038 },
    { x: 46, y: 54.2, tolerance: 0.038 }, { x: 54, y: 54.2, tolerance: 0.038 },
    { x: 50, y: 46.8, tolerance: 0.035 },
  ],
  mesentery: [{ x: 50, y: 49.6, tolerance: 0.03 }],
  "peyers-patches": [{ x: 50, y: 53.2, tolerance: 0.026 }],
  appendix: [{ x: 42.8, y: 52.5, tolerance: 0.026 }],
  rectum: [{ x: 50, y: 56.8, tolerance: 0.026 }],
  anus: [{ x: 50, y: 58.4, tolerance: 0.024 }],

  // Urinary and endocrine
  kidneys: [{ x: 45, y: 48.8, tolerance: 0.035 }, { x: 55, y: 48.8, tolerance: 0.035 }],
  "adrenal-glands": [{ x: 44.5, y: 46.0, tolerance: 0.024 }, { x: 55.5, y: 46.0, tolerance: 0.024 }],
  ureters: [{ x: 47.0, y: 52.5, tolerance: 0.03 }, { x: 53.0, y: 52.5, tolerance: 0.03 }],
  bladder: [{ x: 50, y: 55.2, tolerance: 0.028 }],
  urethra: [{ x: 50, y: 57.8, tolerance: 0.02 }],

  // Lymphatic and immune
  "lymph-nodes": [
    { x: 44.5, y: 19.5, tolerance: 0.045 }, { x: 55.5, y: 19.5, tolerance: 0.045 },
    { x: 37.5, y: 29.5, tolerance: 0.045 }, { x: 62.5, y: 29.5, tolerance: 0.045 },
    { x: 44.5, y: 56.5, tolerance: 0.045 }, { x: 55.5, y: 56.5, tolerance: 0.045 },
    { x: 50, y: 45, tolerance: 0.045 },
  ],
  "lymphatic-vessels": [
    { x: 50, y: 42, tolerance: 0.055 }, { x: 25.5, y: 46, tolerance: 0.05 },
    { x: 74.5, y: 46, tolerance: 0.05 }, { x: 43, y: 69, tolerance: 0.05 },
    { x: 57, y: 69, tolerance: 0.05 }, { x: 43, y: 83, tolerance: 0.05 },
    { x: 57, y: 83, tolerance: 0.05 }, { x: 50, y: 20, tolerance: 0.04 },
  ],
  "lymphatic-capillaries": [
    { x: 26, y: 46, tolerance: 0.05 }, { x: 74, y: 46, tolerance: 0.05 },
    { x: 44, y: 68, tolerance: 0.05 }, { x: 56, y: 68, tolerance: 0.05 },
    { x: 44, y: 82, tolerance: 0.05 }, { x: 56, y: 82, tolerance: 0.05 },
    { x: 50, y: 40, tolerance: 0.045 }, { x: 50, y: 20, tolerance: 0.04 },
  ],
  "thoracic-duct": [{ x: 50, y: 36.8, tolerance: 0.03 }],
  "right-lymphatic-duct": [{ x: 44.5, y: 24.2, tolerance: 0.03 }],
  "bone-marrow": [
    { x: 50, y: 29.5, tolerance: 0.05 }, { x: 50, y: 42, tolerance: 0.065 },
    { x: 50, y: 57, tolerance: 0.05 }, { x: 43, y: 68, tolerance: 0.045 },
    { x: 57, y: 68, tolerance: 0.045 }, { x: 33.5, y: 33, tolerance: 0.045 },
    { x: 66.5, y: 33, tolerance: 0.045 },
  ],

  // Integumentary and musculoskeletal
  skin: [
    { x: 50, y: 42, tolerance: 0.06 }, { x: 25, y: 46, tolerance: 0.05 },
    { x: 75, y: 46, tolerance: 0.05 }, { x: 43, y: 68, tolerance: 0.05 },
    { x: 57, y: 68, tolerance: 0.05 }, { x: 43, y: 84, tolerance: 0.05 },
    { x: 57, y: 84, tolerance: 0.05 }, { x: 50, y: 10, tolerance: 0.04 },
  ],
  "sweat-glands": [
    { x: 50, y: 6, tolerance: 0.04 }, { x: 25.5, y: 45, tolerance: 0.04 },
    { x: 74.5, y: 45, tolerance: 0.04 }, { x: 50, y: 34, tolerance: 0.04 },
    { x: 43, y: 70, tolerance: 0.04 }, { x: 57, y: 70, tolerance: 0.04 },
    { x: 44, y: 84, tolerance: 0.04 }, { x: 56, y: 84, tolerance: 0.04 },
  ],
  "sebaceous-glands": [
    { x: 50, y: 5.2, tolerance: 0.04 }, { x: 45.5, y: 10.5, tolerance: 0.035 },
    { x: 54.5, y: 10.5, tolerance: 0.035 }, { x: 50, y: 31, tolerance: 0.04 },
    { x: 50, y: 42, tolerance: 0.04 }, { x: 43, y: 68, tolerance: 0.04 },
    { x: 57, y: 68, tolerance: 0.04 }, { x: 30, y: 47, tolerance: 0.035 },
    { x: 70, y: 47, tolerance: 0.035 },
  ],
  "skeletal-muscles": [
    { x: 33.5, y: 31, tolerance: 0.045 }, { x: 66.5, y: 31, tolerance: 0.045 },
    { x: 28, y: 47, tolerance: 0.04 }, { x: 72, y: 47, tolerance: 0.04 },
    { x: 43, y: 68, tolerance: 0.045 }, { x: 57, y: 68, tolerance: 0.045 },
    { x: 43, y: 83, tolerance: 0.04 }, { x: 57, y: 83, tolerance: 0.04 },
    { x: 44, y: 32, tolerance: 0.04 }, { x: 56, y: 32, tolerance: 0.04 },
    { x: 50, y: 48, tolerance: 0.04 },
  ],
  joints: [
    { x: 37.5, y: 25, tolerance: 0.035 }, { x: 62.5, y: 25, tolerance: 0.035 },
    { x: 30.5, y: 41.8, tolerance: 0.035 }, { x: 69.5, y: 41.8, tolerance: 0.035 },
    { x: 27.5, y: 54.5, tolerance: 0.035 }, { x: 72.5, y: 54.5, tolerance: 0.035 },
    { x: 41, y: 58, tolerance: 0.035 }, { x: 59, y: 58, tolerance: 0.035 },
    { x: 44, y: 77, tolerance: 0.035 }, { x: 56, y: 77, tolerance: 0.035 },
    { x: 43.3, y: 90.6, tolerance: 0.03 }, { x: 56.7, y: 90.6, tolerance: 0.03 },
  ],
  ligaments: [
    { x: 37.5, y: 25, tolerance: 0.04 }, { x: 62.5, y: 25, tolerance: 0.04 },
    { x: 30.5, y: 41.8, tolerance: 0.04 }, { x: 69.5, y: 41.8, tolerance: 0.04 },
    { x: 27.5, y: 54.5, tolerance: 0.04 }, { x: 72.5, y: 54.5, tolerance: 0.04 },
    { x: 41, y: 58, tolerance: 0.04 }, { x: 59, y: 58, tolerance: 0.04 },
    { x: 44, y: 77, tolerance: 0.04 }, { x: 56, y: 77, tolerance: 0.04 },
    { x: 43.3, y: 90.6, tolerance: 0.035 }, { x: 56.7, y: 90.6, tolerance: 0.035 },
  ],
  cartilage: [
    { x: 50, y: 11.4, tolerance: 0.03 }, { x: 41.5, y: 10.5, tolerance: 0.035 },
    { x: 58.5, y: 10.5, tolerance: 0.035 }, { x: 37.5, y: 25, tolerance: 0.035 },
    { x: 62.5, y: 25, tolerance: 0.035 }, { x: 44, y: 77, tolerance: 0.035 },
    { x: 56, y: 77, tolerance: 0.035 }, { x: 43.3, y: 90.6, tolerance: 0.03 },
    { x: 56.7, y: 90.6, tolerance: 0.03 }, { x: 45, y: 28, tolerance: 0.04 },
    { x: 55, y: 28, tolerance: 0.04 },
  ],
};

const X_SCALE = 0.7;
const DEFAULT_TOLERANCE = 0.1;

function targetsFor(id: BodyPartId): Target[] {
  const targets = BODY_TARGETS[id];
  if (!targets || targets.length === 0) {
    throw new Error(`No anatomical target is configured for body part "${id}".`);
  }
  return targets;
}

function closeness(id: BodyPartId, placement: BodyPartPlacement | undefined) {
  const targets = targetsFor(id);
  if (!placement) return { score: 0, distance: null, target: { x: targets[0]!.x, y: targets[0]!.y } };
  let bestScore = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestTarget = targets[0]!;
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
    target: { x: bestTarget.x, y: bestTarget.y },
  };
}

/**
 * Predictable local judge: each organ/bone is scored by its distance from
 * the correct anatomical location (or nearest valid position for paired and
 * diffuse structures). No vision model or paid API is called.
 */
export function judgeBodyParts(
  placements: BodyPartPlacement[],
  activePartIds: readonly BodyPartId[] = BODY_PARTS.map((part) => part.id),
): BodyJudgeResult {
  const byId = new Map(placements.map((placement) => [placement.id, placement]));
  const active = activePartIds.map((id) => BODY_PARTS.find((part) => part.id === id)!);
  const parts = active.map((part) => {
    const result = closeness(part.id, byId.get(part.id));
    return { id: part.id, name: part.name, ...result };
  });
  const score = active.length
    ? Math.round(parts.reduce((sum, part) => sum + part.score, 0) / active.length)
    : 0;
  const placed = placements.length;
  const best = [...parts].sort((a, b) => b.score - a.score)[0];
  let rationale = `${placed} of ${active.length} parts placed. Scores are based on distance from each correct anatomical position.`;
  if (score >= 85) {
    rationale = `Excellent anatomy! Your placements averaged ${score}% accuracy across ${placed} parts.`;
  } else if (score >= 60) {
    rationale = `Good work. Your placements averaged ${score}% accuracy; ${best?.name.toLowerCase() ?? "one part"} was your closest match.`;
  } else if (placed > 0) {
    rationale = `Your placements averaged ${score}% accuracy. ${best?.name ?? "Keep going"} was closest; check the body regions and try another round.`;
  }
  return { score, rationale, parts, placed };
}

export function bodyTargetForTest(id: BodyPartId) {
  const targets = targetsFor(id);
  return { x: targets[0]!.x, y: targets[0]!.y };
}

export function bodyTargetsForTest(id: BodyPartId) {
  return targetsFor(id).map((target) => ({ ...target }));
}
