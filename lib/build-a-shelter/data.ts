export type ShelterItemId =
  | "bamboo"
  | "palm-leaves"
  | "twine"
  | "plastic-sheet"
  | "driftwood"
  | "stones"
  | "plank"
  | "crate"
  | "cup"
  | "food";

export type ShelterItem = {
  id: string;
  itemId: ShelterItemId;
};

export type BuildMode = "shelter" | "raft";

export type ShelterMaterial = {
  id: ShelterItemId;
  name: string;
  description: string;
  icon: ShelterItemId;
  count: number;
  strong: boolean;
  waterproof: boolean;
  flat: boolean;
};

export const SHELTER_MATERIALS: readonly ShelterMaterial[] = [
  {
    id: "bamboo",
    name: "Bamboo pole",
    description: "Frame beams, mast, oars and roof timbers",
    icon: "bamboo",
    count: 14,
    strong: true,
    waterproof: false,
    flat: false,
  },
  {
    id: "palm-leaves",
    name: "Palm fronds",
    description: "Layered natural roof thatch",
    icon: "palm-leaves",
    count: 6,
    strong: false,
    waterproof: true,
    flat: true,
  },
  {
    id: "twine",
    name: "Twine coil",
    description: "Lash joints and lock the frame together",
    icon: "twine",
    count: 5,
    strong: false,
    waterproof: false,
    flat: false,
  },
  {
    id: "plastic-sheet",
    name: "Plastic sheet",
    description: "Waterproof roof cover, sail or solar-still skin",
    icon: "plastic-sheet",
    count: 2,
    strong: false,
    waterproof: true,
    flat: true,
  },
  {
    id: "driftwood",
    name: "Driftwood",
    description: "Heavy beams, supports and simple furniture",
    icon: "driftwood",
    count: 3,
    strong: true,
    waterproof: false,
    flat: false,
  },
  {
    id: "stones",
    name: "Stones",
    description: "Ballast and solar-still base",
    icon: "stones",
    count: 2,
    strong: true,
    waterproof: false,
    flat: false,
  },
  {
    id: "plank",
    name: "Wooden plank",
    description: "Deck, rudder or oar",
    icon: "plank",
    count: 2,
    strong: true,
    waterproof: false,
    flat: true,
  },
  {
    id: "crate",
    name: "Supply crate",
    description: "Dry cargo basket / storage",
    icon: "crate",
    count: 1,
    strong: true,
    waterproof: false,
    flat: true,
  },
  {
    id: "cup",
    name: "Cup",
    description: "Bail water and drink from the solar still",
    icon: "cup",
    count: 1,
    strong: false,
    waterproof: true,
    flat: false,
  },
  {
    id: "food",
    name: "Food bundle",
    description: "Provisions for the crossing",
    icon: "food",
    count: 1,
    strong: false,
    waterproof: false,
    flat: true,
  },
] as const;

export const SHELTER_INVENTORY: readonly ShelterItem[] = SHELTER_MATERIALS.flatMap((material) =>
  Array.from({ length: material.count }, (_, index) => ({
    id: `${material.id}-${index + 1}`,
    itemId: material.id,
  })),
);

export type ShelterRole =
  | "floor-beam"
  | "wall-post"
  | "roof-ridge"
  | "roof-rafter"
  | "roof-cover"
  | "lashing"
  | "table"
  | "seat"
  | "storage"
  | "foundation";

export type ShelterRoleInfo = {
  label: string;
  shortLabel: string;
  question: string;
  extraOnly?: boolean;
};

export const SHELTER_ROLE_INFO: Record<ShelterRole, ShelterRoleInfo> = {
  "floor-beam": {
    label: "Floor beam",
    shortLabel: "Floor",
    question: "A horizontal beam for the raised floor",
  },
  "wall-post": {
    label: "Wall support",
    shortLabel: "Wall",
    question: "An upright post holding up the walls",
  },
  "roof-ridge": {
    label: "Roof ridge",
    shortLabel: "Ridge",
    question: "The top beam that carries the roof",
  },
  "roof-rafter": {
    label: "Roof rafter",
    shortLabel: "Rafter",
    question: "A sloping frame member for the roof",
  },
  "roof-cover": {
    label: "Roof cover",
    shortLabel: "Thatch",
    question: "Thatch or sheet to keep the rain out",
  },
  lashing: {
    label: "Lashing",
    shortLabel: "Lash",
    question: "Twine to tie a joint together",
  },
  table: {
    label: "Table",
    shortLabel: "Table",
    question: "An optional work surface",
    extraOnly: true,
  },
  seat: {
    label: "Seat",
    shortLabel: "Seat",
    question: "An optional place to sit",
    extraOnly: true,
  },
  storage: {
    label: "Dry storage",
    shortLabel: "Storage",
    question: "An optional dry storage spot",
    extraOnly: true,
  },
  foundation: {
    label: "Foundation stone",
    shortLabel: "Footing",
    question: "An optional footing stone to steady the floor",
    extraOnly: true,
  },
};

export const EXTRA_SHELTER_ROLES: readonly ShelterRole[] = [
  "table",
  "seat",
  "storage",
  "foundation",
];

export const MATERIAL_ROLES: Record<ShelterItemId, readonly ShelterRole[]> = {
  bamboo: ["floor-beam", "wall-post", "roof-ridge", "roof-rafter", "table", "seat"],
  "palm-leaves": ["roof-cover"],
  twine: ["lashing"],
  "plastic-sheet": ["roof-cover"],
  driftwood: ["floor-beam", "wall-post", "roof-ridge", "roof-rafter", "table", "seat"],
  stones: ["foundation"],
  plank: ["floor-beam", "table", "seat"],
  crate: ["table", "seat", "storage"],
  cup: [],
  food: [],
};

export type ShelterStageId = "floor" | "walls" | "roof-frame" | "roof-cover" | "finish";

export type ShelterSlot = {
  id: string;
  stage: number;
  stageId: ShelterStageId;
  role: ShelterRole;
  label: string;
  /** Centre in schematic percentage coordinates (0-100). */
  x: number;
  y: number;
  /** Ideal rotation in degrees (multiples of 15). */
  rotation: number;
  /** Rendered piece width as a percentage of the schematic width. */
  width: number;
};

export type ShelterStage = {
  id: ShelterStageId;
  index: number;
  title: string;
  shortTitle: string;
  instruction: string;
  roleSummary: string;
  requiredRole: ShelterRole;
  slots: readonly ShelterSlot[];
  optionalExtras?: boolean;
  buildLabel: string;
};

const FLOOR_STAGE: Omit<ShelterStage, "index" | "slots"> = {
  id: "floor",
  title: "Lay the raised floor",
  shortTitle: "Floor",
  instruction: "Place 5 horizontal floor beams across the blueprint.",
  roleSummary: "5 floor beams",
  requiredRole: "floor-beam",
  buildLabel: "Laying the floor beams",
};

const WALL_STAGE: Omit<ShelterStage, "index" | "slots"> = {
  id: "walls",
  title: "Raise the wall supports",
  shortTitle: "Walls",
  instruction: "Stand 4 upright supports at the corners of the floor.",
  roleSummary: "4 wall supports",
  requiredRole: "wall-post",
  buildLabel: "Raising the wall supports",
};

const ROOF_FRAME_STAGE: Omit<ShelterStage, "index" | "slots"> = {
  id: "roof-frame",
  title: "Build the roof frame",
  shortTitle: "Roof frame",
  instruction: "Set the ridge beam, then angle 4 rafters down to the posts.",
  roleSummary: "1 ridge + 4 rafters",
  requiredRole: "roof-rafter",
  buildLabel: "Fixing the roof frame",
};

const ROOF_COVER_STAGE: Omit<ShelterStage, "index" | "slots"> = {
  id: "roof-cover",
  title: "Thatch the roof",
  shortTitle: "Palm roof",
  instruction: "Layer 5 palm fronds or sheets across the rafters.",
  roleSummary: "5 roof covers",
  requiredRole: "roof-cover",
  buildLabel: "Laying the palm fronds",
};

const FINISH_STAGE: Omit<ShelterStage, "index" | "slots"> = {
  id: "finish",
  title: "Lash it together & finish",
  shortTitle: "Finish",
  instruction: "Tie 4 key joints with lashing. Add optional extras anywhere on the blueprint.",
  roleSummary: "4 lashings + optional extras",
  requiredRole: "lashing",
  optionalExtras: true,
  buildLabel: "Tying the lashings and finishing",
};

const SLOT_DEFS: Array<{
  stage: Omit<ShelterStage, "index" | "slots">;
  entries: Array<Omit<ShelterSlot, "stage" | "stageId" | "role"> & { role?: ShelterRole }>;
}> = [
  {
    stage: FLOOR_STAGE,
    entries: [
      { id: "floor-1", label: "Floor beam 1", x: 50, y: 12, rotation: 0, width: 78 },
      { id: "floor-2", label: "Floor beam 2", x: 50, y: 31, rotation: 0, width: 78 },
      { id: "floor-3", label: "Floor beam 3", x: 50, y: 50, rotation: 0, width: 78 },
      { id: "floor-4", label: "Floor beam 4", x: 50, y: 69, rotation: 0, width: 78 },
      { id: "floor-5", label: "Floor beam 5", x: 50, y: 88, rotation: 0, width: 78 },
    ],
  },
  {
    stage: WALL_STAGE,
    entries: [
      { id: "wall-1", label: "Wall support 1", x: 18, y: 52, rotation: 90, width: 72 },
      { id: "wall-2", label: "Wall support 2", x: 39, y: 52, rotation: 90, width: 72 },
      { id: "wall-3", label: "Wall support 3", x: 61, y: 52, rotation: 90, width: 72 },
      { id: "wall-4", label: "Wall support 4", x: 82, y: 52, rotation: 90, width: 72 },
    ],
  },
  {
    stage: ROOF_FRAME_STAGE,
    entries: [
      { id: "ridge-1", label: "Ridge beam", x: 50, y: 15, rotation: 0, width: 58, role: "roof-ridge" },
      { id: "rafter-1", label: "Rafter 1", x: 28, y: 43, rotation: 300, width: 50 },
      { id: "rafter-2", label: "Rafter 2", x: 41, y: 43, rotation: 300, width: 50 },
      { id: "rafter-3", label: "Rafter 3", x: 59, y: 43, rotation: 60, width: 50 },
      { id: "rafter-4", label: "Rafter 4", x: 72, y: 43, rotation: 60, width: 50 },
    ],
  },
  {
    stage: ROOF_COVER_STAGE,
    entries: [
      { id: "cover-1", label: "Roof cover 1", x: 24, y: 44, rotation: 315, width: 44 },
      { id: "cover-2", label: "Roof cover 2", x: 37, y: 30, rotation: 345, width: 44 },
      { id: "cover-3", label: "Roof cover 3", x: 50, y: 25, rotation: 0, width: 44 },
      { id: "cover-4", label: "Roof cover 4", x: 63, y: 30, rotation: 15, width: 44 },
      { id: "cover-5", label: "Roof cover 5", x: 76, y: 44, rotation: 45, width: 44 },
    ],
  },
  {
    stage: FINISH_STAGE,
    entries: [
      { id: "lash-1", label: "Corner lashing 1", x: 20, y: 28, rotation: 0, width: 18 },
      { id: "lash-2", label: "Corner lashing 2", x: 80, y: 28, rotation: 0, width: 18 },
      { id: "lash-3", label: "Corner lashing 3", x: 20, y: 72, rotation: 0, width: 18 },
      { id: "lash-4", label: "Corner lashing 4", x: 80, y: 72, rotation: 0, width: 18 },
    ],
  },
];

// The exact index has to be known while slot() normalises stage ids, so build
// the stages first and then assign their indexes.
export const SHELTER_STAGES: readonly ShelterStage[] = SLOT_DEFS.map((def, index) => ({
  ...def.stage,
  index,
  slots: def.entries.map((entry) => ({
    ...entry,
    stage: index,
    stageId: def.stage.id,
    role: entry.role ?? def.stage.requiredRole,
  })),
}));

export const SHELTER_STAGE_COUNT = SHELTER_STAGES.length;
export const SHELTER_FINAL_STAGE_INDEX = SHELTER_STAGE_COUNT - 1;

export const SHELTER_SLOTS: readonly ShelterSlot[] = SHELTER_STAGES.flatMap((stage) => stage.slots);

export function shelterStage(index: number): ShelterStage {
  return SHELTER_STAGES[Math.max(0, Math.min(SHELTER_STAGE_COUNT - 1, index))]!;
}

export function shelterSlot(slotId: string | undefined) {
  if (!slotId) return undefined;
  return SHELTER_SLOTS.find((entry) => entry.id === slotId);
}

export function materialAllowsRole(itemId: ShelterItemId, role: ShelterRole) {
  return MATERIAL_ROLES[itemId].includes(role);
}

export function rolesForMaterialInStage(
  itemId: ShelterItemId,
  stageIndex: number,
): ShelterRole[] {
  const stage = shelterStage(stageIndex);
  const slotRoles = new Set(stage.slots.map((entry) => entry.role));
  return MATERIAL_ROLES[itemId].filter(
    (role) => slotRoles.has(role) || (stage.optionalExtras && EXTRA_SHELTER_ROLES.includes(role)),
  );
}

export function nextUnusedInventoryItem(
  itemId: ShelterItemId,
  placements: ReadonlyArray<{ id: string }>,
) {
  const used = new Set(placements.map((placement) => placement.id));
  return SHELTER_INVENTORY.find((item) => item.itemId === itemId && !used.has(item.id));
}

export function remainingMaterialCount(
  itemId: ShelterItemId,
  placements: ReadonlyArray<{ itemId: ShelterItemId }>,
) {
  const material = SHELTER_MATERIALS.find((entry) => entry.id === itemId);
  if (!material) return 0;
  return Math.max(0, material.count - placements.filter((placement) => placement.itemId === itemId).length);
}

export function rotationDelta(a: number, b: number) {
  const diff = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(diff, 360 - diff);
}

export type ShelterBonusId =
  | "raised-floor"
  | "table"
  | "seat"
  | "dry-storage"
  | "floatation"
  | "paddle"
  | "reinforced-frame"
  | "cargo";

export type ShelterChallenge = {
  id: string;
  mode: BuildMode;
  title: string;
  brief: string;
  objective: string;
  bonuses: Array<{ id: ShelterBonusId; label: string; points: number }>;
};

export const BUILD_CHALLENGES: readonly ShelterChallenge[] = [
  {
    id: "high-tide-camp",
    mode: "shelter",
    title: "High Tide Camp",
    brief: "A high tide is coming. Design a raised shelter people can actually use.",
    objective: "Complete each stage of the blueprint, then add useful extras.",
    bonuses: [
      { id: "raised-floor", label: "Raised floor", points: 5 },
      { id: "table", label: "Table", points: 5 },
      { id: "seat", label: "Seat", points: 5 },
      { id: "dry-storage", label: "Dry storage", points: 5 },
    ],
  },
  {
    id: "family-camp",
    mode: "shelter",
    title: "Family Camp",
    brief: "Make the island base comfortable for a family game night.",
    objective: "Finish the shelter, then add two seats and a table for the family.",
    bonuses: [
      { id: "raised-floor", label: "Raised floor", points: 5 },
      { id: "table", label: "Table", points: 5 },
      { id: "seat", label: "Two seats", points: 5 },
      { id: "dry-storage", label: "Dry storage", points: 5 },
    ],
  },
  {
    id: "storm-watch",
    mode: "shelter",
    title: "Storm Watch",
    brief: "A squall is rolling in. Keep the sleeping area sheltered and supplies dry.",
    objective: "Prioritize a secure roof, tight lashings and dry storage.",
    bonuses: [
      { id: "raised-floor", label: "Raised floor", points: 5 },
      { id: "table", label: "Work surface", points: 5 },
      { id: "seat", label: "Windbreak seat", points: 5 },
      { id: "dry-storage", label: "Dry storage", points: 5 },
    ],
  },
  {
    id: "lagoon-crossing",
    mode: "raft",
    title: "Lagoon Crossing",
    brief: "Build a small raft that can carry a passenger and supplies across the lagoon.",
    objective: "Make it float, hold together and travel in a useful direction.",
    bonuses: [
      { id: "floatation", label: "Floatation base", points: 15 },
      { id: "reinforced-frame", label: "Tied frame", points: 10 },
      { id: "paddle", label: "Paddle", points: 15 },
      { id: "cargo", label: "Dry cargo spot", points: 10 },
    ],
  },
  {
    id: "supply-run",
    mode: "raft",
    title: "Supply Run",
    brief: "Make a raft for a short supply run. Keep the load balanced and dry.",
    objective: "Build a stable platform with a way to steer and space for cargo.",
    bonuses: [
      { id: "floatation", label: "Floatation base", points: 15 },
      { id: "reinforced-frame", label: "Tied frame", points: 10 },
      { id: "paddle", label: "Paddle", points: 10 },
      { id: "cargo", label: "Dry cargo spot", points: 15 },
    ],
  },
] as const;

export function shelterMaterial(itemId: ShelterItemId) {
  return SHELTER_MATERIALS.find((item) => item.id === itemId)!;
}

export function buildChallenges(mode: BuildMode) {
  return BUILD_CHALLENGES.filter((challenge) => challenge.mode === mode);
}

export function buildChallenge(id: string) {
  return BUILD_CHALLENGES.find((challenge) => challenge.id === id) ?? BUILD_CHALLENGES[0]!;
}

export function firstChallengeForMode(mode: BuildMode) {
  return buildChallenges(mode)[0]!;
}

