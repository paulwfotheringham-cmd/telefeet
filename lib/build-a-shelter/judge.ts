import {
  EXTRA_SHELTER_ROLES,
  SHELTER_STAGES,
  buildChallenge,
  materialAllowsRole,
  rotationDelta,
  shelterSlot,
  type BuildMode,
  type ShelterBonusId,
  type ShelterItemId,
  type ShelterRole,
  type ShelterSlot,
} from "./data";

export type ShelterPlacement = {
  id: string;
  itemId: ShelterItemId;
  x: number;
  y: number;
  rotation: number;
  /** Stacking order for free-form builds (higher = on top). */
  z?: number;
  /** Shelter stage construction metadata. Raft placements leave these unset. */
  role?: ShelterRole;
  slotId?: string;
  stage?: number;
};

export type ShelterJudgeResult = {
  score: number;
  winnerReason: string;
  mode: BuildMode;
  criteria: Array<{ id: string; label: string; score: number; max: number }>;
  bonuses: Array<{ id: ShelterBonusId; label: string; earned: boolean; points: number }>;
  materialsUsed: number;
};

function inRange(value: number, min: number, max: number) {
  return value >= min && value <= max;
}

function closeTo(placement: ShelterPlacement, other: ShelterPlacement, distance = 18) {
  return Math.hypot(placement.x - other.x, placement.y - other.y) <= distance;
}

function extraRoleCount(placements: ShelterPlacement[], role: ShelterRole) {
  return placements.filter(
    (placement) => !placement.slotId && placement.role === role && EXTRA_SHELTER_ROLES.includes(role),
  ).length;
}

function slotPlacement(slot: ShelterSlot, placements: ShelterPlacement[]) {
  const direct = placements.find((placement) => placement.slotId === slot.id);
  if (direct) return direct;
  // Fallback for legacy/uncommitted builds that only carry role + stage.
  return placements.find(
    (placement) =>
      !placement.slotId &&
      placement.role === slot.role &&
      placement.stage === slot.stage &&
      Math.hypot(placement.x - slot.x, placement.y - slot.y) <= 18,
  );
}

function scoreSlot(slot: ShelterSlot, placement: ShelterPlacement | undefined, max: number, count: number) {
  if (!placement) return 0;
  const perSlot = max / count;
  const roleFactor =
    placement.role === slot.role && materialAllowsRole(placement.itemId, slot.role) ? 1 : 0.35;
  const delta = rotationDelta(placement.rotation, slot.rotation);
  const rotationFactor = delta <= 8 ? 1 : delta <= 25 ? 0.85 : delta <= 50 ? 0.6 : 0.25;
  const positionFactor =
    Math.hypot(placement.x - slot.x, placement.y - slot.y) <= 6 ? 1 : 0.8;
  return perSlot * roleFactor * rotationFactor * positionFactor;
}

function stageCountsForPlacements(placements: ShelterPlacement[]) {
  return SHELTER_STAGES.map((stage) =>
    stage.slots.filter((slot) => Boolean(slotPlacement(slot, placements))).length,
  );
}

function hasShelterFeature(
  bonusId: ShelterBonusId,
  placements: ShelterPlacement[],
  challengeId: string,
  stageCounts: number[],
) {
  if (bonusId === "raised-floor") {
    return stageCounts[0] === SHELTER_STAGES[0]!.slots.length;
  }
  if (bonusId === "table") {
    return extraRoleCount(placements, "table") >= 1;
  }
  if (bonusId === "seat") {
    const needed = challengeId === "family-camp" ? 2 : 1;
    return extraRoleCount(placements, "seat") >= needed;
  }
  if (bonusId === "dry-storage") {
    return (
      placements.some(
        (placement) => !placement.slotId && placement.role === "storage" && placement.itemId === "crate",
      )
    );
  }
  return false;
}

function judgeShelterStages(placements: ShelterPlacement[]) {
  const criteria = SHELTER_STAGES.map((stage) => {
    const max = 16;
    const count = stage.slots.length;
    const score = Math.round(
      stage.slots.reduce(
        (sum, slot) => sum + scoreSlot(slot, slotPlacement(slot, placements), max, count),
        0,
      ),
    );
    const labels: Record<string, string> = {
      floor: "Floor structure",
      walls: "Wall supports",
      "roof-frame": "Roof frame",
      "roof-cover": "Weather cover",
      finish: "Lashings",
    };
    return { id: stage.id, label: labels[stage.id] ?? stage.title, score, max };
  });
  return criteria;
}

function raftMetrics(placements: ShelterPlacement[]) {
  const raftZone = placements.filter(
    (item) => inRange(item.x, 20, 78) && inRange(item.y, 48, 82),
  );
  const floatParts = raftZone.filter(
    (item) =>
      item.itemId === "bamboo" ||
      item.itemId === "driftwood" ||
      item.itemId === "plastic-sheet",
  );
  const frameParts = raftZone.filter(
    (item) => item.itemId === "bamboo" || item.itemId === "driftwood" || item.itemId === "plank",
  );
  const lashings = placements.filter(
    (item) =>
      item.itemId === "twine" &&
      frameParts.some((framePart) => closeTo(item, framePart, 22)),
  );
  return {
    floatation: Math.min(25, floatParts.length * 7 + Math.max(0, floatParts.length - 2) * 2),
    frame: Math.min(25, frameParts.length * 5 + lashings.length * 3),
  };
}

function hasRaftFeature(id: ShelterBonusId, placements: ShelterPlacement[]) {
  const raftZone = placements.filter(
    (item) => inRange(item.x, 20, 78) && inRange(item.y, 48, 82),
  );
  const floatParts = raftZone.filter(
    (item) =>
      item.itemId === "bamboo" ||
      item.itemId === "driftwood" ||
      item.itemId === "plastic-sheet",
  );
  const frameParts = raftZone.filter(
    (item) => item.itemId === "bamboo" || item.itemId === "driftwood" || item.itemId === "plank",
  );
  const paddleZone = placements.filter((item) => item.x >= 76 && inRange(item.y, 38, 90));

  if (id === "floatation") return floatParts.length >= 3;
  if (id === "reinforced-frame") {
    return frameParts.length >= 3 && placements.some((item) => item.itemId === "twine");
  }
  if (id === "paddle") {
    return paddleZone.some((item) => item.itemId === "bamboo" || item.itemId === "plank");
  }
  if (id === "cargo") {
    const crate = placements.find((item) => item.itemId === "crate");
    const cover = placements.find((item) => item.itemId === "plastic-sheet");
    return Boolean(
      crate &&
        cover &&
        closeTo(crate, cover) &&
        inRange(crate.x, 25, 72) &&
        inRange(crate.y, 42, 75),
    );
  }
  return false;
}

/**
 * Predictable local build judge. This is a game rules engine, never an
 * external vision/LLM call. Shelter scoring checks the committed stage slots,
 * orientation, materials and role-based extras.
 */
export function judgeShelter(
  challengeId: string,
  placements: ShelterPlacement[],
): ShelterJudgeResult {
  const challenge = buildChallenge(challengeId);

  if (challenge.mode === "raft") {
    const metrics = raftMetrics(placements);
    const criteria = [
      { id: "floatation", label: "Floatation", score: metrics.floatation, max: 25 },
      { id: "frame", label: "Frame strength", score: metrics.frame, max: 25 },
    ];
    const bonuses = challenge.bonuses.map((bonus) => ({
      ...bonus,
      earned: hasRaftFeature(bonus.id, placements),
    }));
    const bonusPoints = bonuses.reduce(
      (total, bonus) => total + (bonus.earned ? bonus.points : 0),
      0,
    );
    const score = Math.max(
      0,
      Math.min(100, criteria.reduce((sum, item) => sum + item.score, 0) + bonusPoints),
    );
    const earnedLabels = bonuses.filter((bonus) => bonus.earned).map((bonus) => bonus.label);
    let winnerReason = "Keep building: add floating materials and a tied frame to raise this score.";
    if (score >= 80) {
      winnerReason = `Strong raft: buoyancy and structure${earnedLabels.length ? `, plus ${earnedLabels.join(", ").toLowerCase()}` : ""}.`;
    } else if (score >= 55) {
      winnerReason = `Solid start: ${earnedLabels.length ? `${earnedLabels.join(", ")} are working well` : "the raft has useful pieces"}; improve floatation or reinforce the frame.`;
    } else if (earnedLabels.length > 0) {
      winnerReason = `Nice touch: ${earnedLabels.join(", ").toLowerCase()} earned bonus points. Add more floatation and frame pieces.`;
    }
    return {
      score,
      winnerReason,
      mode: challenge.mode,
      criteria,
      bonuses,
      materialsUsed: placements.length,
    };
  }

  const criteria = judgeShelterStages(placements);
  const stageCounts = stageCountsForPlacements(placements);
  const bonuses = challenge.bonuses.map((bonus) => ({
    ...bonus,
    earned: hasShelterFeature(bonus.id, placements, challenge.id, stageCounts),
  }));
  const bonusPoints = bonuses.reduce(
    (total, bonus) => total + (bonus.earned ? bonus.points : 0),
    0,
  );
  const structurePoints = criteria.reduce((sum, item) => sum + item.score, 0);
  const score = Math.max(0, Math.min(100, structurePoints + bonusPoints));
  const earnedLabels = bonuses.filter((bonus) => bonus.earned).map((bonus) => bonus.label);
  const completedStages = stageCounts.filter(
    (count, index) => count === SHELTER_STAGES[index]!.slots.length,
  ).length;
  const extras = EXTRA_SHELTER_ROLES.reduce(
    (total, role) => total + extraRoleCount(placements, role),
    0,
  );

  let winnerReason = "Keep building: complete the blueprint stages and tighten every joint.";
  if (score >= 80) {
    winnerReason = `Strong shelter: ${completedStages}/${SHELTER_STAGES.length} stages completed${extras ? `, plus ${extras} extra${extras === 1 ? "" : "s"}` : ""}${earnedLabels.length ? ` and ${earnedLabels.join(", ").toLowerCase()}` : ""}.`;
  } else if (score >= 50) {
    winnerReason = `Solid start: ${completedStages}/${SHELTER_STAGES.length} stages finished${earnedLabels.length ? `, with ${earnedLabels.join(", ").toLowerCase()}` : ""}; check alignment and finish the remaining stages.`;
  } else if (earnedLabels.length > 0) {
    winnerReason = `Nice extras: ${earnedLabels.join(", ").toLowerCase()} earned bonus points. Complete more blueprint stages.`;
  }

  return {
    score,
    winnerReason,
    mode: challenge.mode,
    criteria,
    bonuses,
    materialsUsed: placements.length,
  };
}

export { shelterSlot };
