import {
  EXTRA_SHELTER_ROLES,
  SHELTER_FINAL_STAGE_INDEX,
  SHELTER_INVENTORY,
  SHELTER_ROLE_INFO,
  SHELTER_STAGES,
  SHELTER_STAGE_COUNT,
  buildChallenge,
  buildChallenges,
  firstChallengeForMode,
  materialAllowsRole,
  shelterSlot,
  shelterStage,
  type BuildMode,
  type ShelterItemId,
  type ShelterRole,
} from "./data";
import { judgeShelter, type ShelterJudgeResult, type ShelterPlacement } from "./judge";

export const MAX_SHELTER_PLAYERS = 2;
export const SHELTER_BUILD_MS = 5 * 60_000;
export const SHELTER_ROOM_TTL_MS = 4 * 60 * 60 * 1000;
export const SHELTER_FLASH_INTERVAL_MS = 60_000;
export const SHELTER_FLASH_DURATION_MS = 2_000;

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type ShelterPhase = "lobby" | "build" | "finished";

export type ShelterPlayer = {
  id: string;
  name: string;
  totalScore: number;
  submitted: boolean;
  placements: ShelterPlacement[];
  result: ShelterJudgeResult | null;
  /** Number of Shelter blueprint stages this player has committed (0-5). */
  stageIndex: number;
};

export type ShelterRoom = {
  code: string;
  hostId: string;
  mode: BuildMode;
  phase: ShelterPhase;
  challengeId: string;
  round: number;
  buildDeadlineAt: number | null;
  /** Shared build start so both players see the same 60-second flash window. */
  roundStartedAt: number | null;
  winnerIds: string[];
  players: ShelterPlayer[];
  createdAt: number;
  updatedAt: number;
  dbUpdatedAtIso?: string;
};

export type ShelterFlashSnapshot = {
  id: string;
  name: string;
  stageIndex: number;
  submitted: boolean;
  placements: ShelterPlacement[];
};

export type ShelterClientState = {
  code: string;
  hostId: string;
  mode: BuildMode;
  phase: ShelterPhase;
  challenge: ReturnType<typeof buildChallenge>;
  round: number;
  buildDeadlineAt: number | null;
  winnerIds: string[];
  players: Array<{
    id: string;
    name: string;
    totalScore: number;
    submitted: boolean;
    stageIndex: number;
  }>;
  you: ShelterPlayer;
  builds: Array<{ id: string; name: string; placements: ShelterPlacement[]; result: ShelterJudgeResult | null }> | null;
  /** Server clock when this payload was created; keeps flash timing accurate. */
  serverNow: number;
  flash: {
    active: boolean;
    endsAt: number | null;
    nextAt: number | null;
    snapshots: ShelterFlashSnapshot[] | null;
  };
  error?: string;
};

export class ShelterRoomConflictError extends Error {
  constructor(message = "Room was updated concurrently; retry the action") {
    super(message);
    this.name = "ShelterRoomConflictError";
  }
}

export function generateShelterRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function cleanShelterPlayerName(value: string) {
  const name = value.trim().replace(/\s+/g, " ").slice(0, 24);
  if (!name) throw new Error("Enter your name first.");
  return name;
}

function touch(room: ShelterRoom, patch: Partial<ShelterRoom>, now = Date.now()): ShelterRoom {
  return { ...room, ...patch, updatedAt: now };
}

function blankPlayer(id: string, name: string): ShelterPlayer {
  return {
    id,
    name: cleanShelterPlayerName(name),
    totalScore: 0,
    submitted: false,
    placements: [],
    result: null,
    stageIndex: 0,
  };
}

export function createShelterRoom(
  playerId: string,
  playerName: string,
  code: string,
  mode: BuildMode = "shelter",
  now = Date.now(),
): ShelterRoom {
  const challenge = firstChallengeForMode(mode);
  return {
    code: code.toUpperCase(),
    hostId: playerId,
    mode,
    phase: "lobby",
    challengeId: challenge.id,
    round: 1,
    buildDeadlineAt: null,
    roundStartedAt: null,
    winnerIds: [],
    players: [blankPlayer(playerId, playerName)],
    createdAt: now,
    updatedAt: now,
  };
}

export function addShelterPlayer(
  room: ShelterRoom,
  playerId: string,
  playerName: string,
  now = Date.now(),
) {
  if (room.players.some((player) => player.id === playerId)) return room;
  if (room.phase !== "lobby") throw new Error("This room has already started.");
  if (room.players.length >= MAX_SHELTER_PLAYERS) throw new Error("This room is full.");
  const joined = touch(room, {
    players: [...room.players, blankPlayer(playerId, playerName)],
  }, now);
  return joined.players.length >= 2
    ? startShelterRound(joined, room.hostId, now)
    : joined;
}

export function startShelterRound(room: ShelterRoom, playerId: string, now = Date.now()) {
  if (playerId !== room.hostId) throw new Error("Only the host can start the round.");
  if (room.phase !== "lobby") throw new Error("This round is not in the lobby.");
  return touch(room, {
    phase: "build",
    buildDeadlineAt: now + SHELTER_BUILD_MS,
    roundStartedAt: now,
    winnerIds: [],
    players: room.players.map((player) => ({
      ...player,
      submitted: false,
      placements: [],
      result: null,
      stageIndex: 0,
    })),
  }, now);
}

const validInstanceIds = new Set(SHELTER_INVENTORY.map((item) => item.id));
const validRoles = new Set(Object.keys(SHELTER_ROLE_INFO));

function normalizedRotation(value: number) {
  const snapped = Math.round(value / 15) * 15;
  return ((snapped % 360) + 360) % 360;
}

function clonePlacement(placement: ShelterPlacement): ShelterPlacement {
  return { ...placement };
}

function lockedPlacementsFor(player: ShelterPlayer) {
  return player.placements
    .filter((placement) => (placement.stage ?? 0) < player.stageIndex)
    .map(clonePlacement);
}

function placementSignature(placement: ShelterPlacement) {
  return JSON.stringify([
    placement.id,
    placement.itemId,
    Math.round(placement.x * 100) / 100,
    Math.round(placement.y * 100) / 100,
    normalizedRotation(placement.rotation),
    placement.role ?? "",
    placement.slotId ?? "",
    placement.stage ?? "",
  ]);
}

function parsePlacementBase(raw: unknown): {
  id: string;
  itemId: ShelterItemId;
  x: number;
  y: number;
  rotation: number;
  z?: number;
  role?: string;
  slotId?: string;
  stage?: number;
} {
  if (!raw || typeof raw !== "object") throw new Error("Invalid material placement.");
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === "string" ? item.id : "";
  const itemId = typeof item.itemId === "string" ? item.itemId : "";
  const x = typeof item.x === "number" ? item.x : Number.NaN;
  const y = typeof item.y === "number" ? item.y : Number.NaN;
  const rotation = typeof item.rotation === "number" ? item.rotation : 0;
  const z = typeof item.z === "number" && Number.isFinite(item.z) ? Math.trunc(item.z) : undefined;
  if (!validInstanceIds.has(id)) throw new Error("Invalid or duplicate material.");
  const inventoryItem = SHELTER_INVENTORY.find((entry) => entry.id === id);
  if (!inventoryItem || inventoryItem.itemId !== itemId) {
    throw new Error("Material does not match the inventory.");
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(rotation)) {
    throw new Error("A material has an invalid position.");
  }
  return {
    id,
    itemId: itemId as ShelterItemId,
    x,
    y,
    rotation,
    z,
    role: typeof item.role === "string" ? item.role : undefined,
    slotId: typeof item.slotId === "string" && item.slotId ? item.slotId : undefined,
    stage: typeof item.stage === "number" && Number.isFinite(item.stage)
      ? Math.trunc(item.stage)
      : undefined,
  };
}

function validateRaftPlacements(value: unknown): ShelterPlacement[] {
  if (!Array.isArray(value) || value.length > SHELTER_INVENTORY.length) {
    throw new Error("The raft build contains too many materials.");
  }
  const seen = new Set<string>();
  const placements: ShelterPlacement[] = [];
  for (const raw of value) {
    const item = parsePlacementBase(raw);
    if (seen.has(item.id)) throw new Error("Invalid or duplicate material.");
    if (item.x < 3 || item.x > 97 || item.y < 5 || item.y > 95) {
      throw new Error("A material is outside the build area.");
    }
    if (![0, 90, 180, 270].includes(item.rotation)) {
      throw new Error("Invalid material rotation.");
    }
    if (item.z !== undefined && (item.z < -10 || item.z > 10)) {
      throw new Error("Invalid stacking order.");
    }
    seen.add(item.id);
    placements.push({
      id: item.id,
      itemId: item.itemId,
      x: item.x,
      y: item.y,
      rotation: item.rotation,
      z: item.z ?? 0,
    });
  }
  return placements;
}

/**
 * Validate shelter placements against role rules, slot coordinates and locked
 * stages. When `currentStageIndex` is omitted, any stage is accepted (useful
 * for fixtures/tests); room writes always pass the player's live stage.
 */
export function validateShelterPlacements(
  value: unknown,
  mode: BuildMode = "raft",
  currentStageIndex?: number,
  lockedPlacements: readonly ShelterPlacement[] = [],
): ShelterPlacement[] {
  if (mode === "raft") return validateRaftPlacements(value);
  if (!Array.isArray(value) || value.length > SHELTER_INVENTORY.length) {
    throw new Error("The shelter build contains too many materials.");
  }
  const seen = new Set<string>();
  const placements: ShelterPlacement[] = [];
  const lockedBySignature = new Set(lockedPlacements.map(placementSignature));
  const matchedLocked = new Set<string>();

  for (const raw of value) {
    const item = parsePlacementBase(raw);
    if (seen.has(item.id)) throw new Error("Invalid or duplicate material.");
    seen.add(item.id);

    if (!item.role || !validRoles.has(item.role)) {
      throw new Error("Choose what each material is for.");
    }
    const role = item.role as ShelterRole;
    if (!materialAllowsRole(item.itemId, role)) {
      throw new Error(`${item.itemId} cannot be used as ${SHELTER_ROLE_INFO[role].label.toLowerCase()}.`);
    }
    if (item.stage === undefined || item.stage < 0 || item.stage >= SHELTER_STAGE_COUNT) {
      throw new Error("Invalid shelter stage.");
    }

    let placement: ShelterPlacement;
    if (item.slotId) {
      const slot = shelterSlot(item.slotId);
      if (!slot) throw new Error("That blueprint slot does not exist.");
      if (slot.role !== role) {
        throw new Error(`${slot.label} needs ${SHELTER_ROLE_INFO[slot.role].label.toLowerCase()}.`);
      }
      if (slot.stage !== item.stage) {
        throw new Error("That blueprint slot belongs to another stage.");
      }
      placement = {
        id: item.id,
        itemId: item.itemId,
        x: slot.x,
        y: slot.y,
        rotation: normalizedRotation(item.rotation),
        role,
        slotId: slot.id,
        stage: slot.stage,
      };
    } else {
      if (!EXTRA_SHELTER_ROLES.includes(role)) {
        throw new Error("Blueprint pieces must be placed in their matching slot.");
      }
      if (item.stage !== SHELTER_FINAL_STAGE_INDEX) {
        throw new Error("Extras can only be added in the final finishing stage.");
      }
      if (item.x < 5 || item.x > 95 || item.y < 5 || item.y > 95) {
        throw new Error("A material is outside the blueprint area.");
      }
      placement = {
        id: item.id,
        itemId: item.itemId,
        x: Math.round(item.x),
        y: Math.round(item.y),
        rotation: normalizedRotation(item.rotation),
        role,
        stage: item.stage,
      };
    }

    if (currentStageIndex !== undefined) {
      if (placement.stage! > currentStageIndex) {
        throw new Error("That stage is not open yet. Finish the current stage first.");
      }
      if (placement.stage! < currentStageIndex) {
        const signature = placementSignature(placement);
        if (!lockedBySignature.has(signature)) {
          throw new Error("Committed stages are locked and cannot be changed.");
        }
        matchedLocked.add(signature);
      }
    }
    placements.push(placement);
  }

  if (currentStageIndex !== undefined) {
    for (const locked of lockedPlacements) {
      const signature = placementSignature(locked);
      if (!matchedLocked.has(signature)) {
        throw new Error("Committed stages are locked and cannot be changed.");
      }
    }
    // Reject an edited duplicate that happens to keep an old placement as well:
    // ids are unique, so this is already covered by seen + matchedLocked.
  }
  return placements;
}

function finishRound(room: ShelterRoom, players = room.players, now = Date.now()): ShelterRoom {
  const judged = players.map((player) => ({
    ...player,
    submitted: true,
    result: judgeShelter(room.challengeId, player.placements),
  }));
  const best = Math.max(0, ...judged.map((player) => player.result?.score ?? 0));
  const winners = judged.filter((player) => (player.result?.score ?? 0) === best).map((player) => player.id);
  return touch(room, {
    phase: "finished",
    buildDeadlineAt: null,
    winnerIds: winners,
    players: judged.map((player) => ({
      ...player,
      totalScore: player.totalScore + (player.result?.score ?? 0),
    })),
  }, now);
}

export function saveShelterBuild(
  room: ShelterRoom,
  playerId: string,
  rawPlacements: unknown,
  now = Date.now(),
) {
  if (room.phase !== "build") throw new Error("The build round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  const currentPlayer = room.players[index]!;
  if (currentPlayer.submitted) throw new Error("Your shelter has already been submitted.");
  const placements = validateShelterPlacements(
    rawPlacements,
    room.mode,
    room.mode === "shelter" ? currentPlayer.stageIndex : undefined,
    room.mode === "shelter" ? lockedPlacementsFor(currentPlayer) : [],
  );
  const players = room.players.map((player, playerIndex) =>
    playerIndex === index ? { ...player, placements } : player,
  );
  return touch(room, { players }, now);
}

export function commitShelterStage(
  room: ShelterRoom,
  playerId: string,
  rawPlacements: unknown,
  now = Date.now(),
) {
  if (room.mode !== "shelter") throw new Error("Staged commits are only used for Shelter mode.");
  if (room.phase !== "build") throw new Error("The build round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  const currentPlayer = room.players[index]!;
  if (currentPlayer.submitted) throw new Error("Your shelter has already been submitted.");
  if (currentPlayer.stageIndex >= SHELTER_STAGE_COUNT) {
    throw new Error("All shelter stages are already complete.");
  }
  const placements = validateShelterPlacements(
    rawPlacements,
    "shelter",
    currentPlayer.stageIndex,
    lockedPlacementsFor(currentPlayer),
  );
  const stage = shelterStage(currentPlayer.stageIndex);
  const missing = stage.slots.filter(
    (slot) =>
      !placements.some(
        (placement) => placement.slotId === slot.id && placement.role === slot.role,
      ),
  );
  if (missing.length > 0) {
    throw new Error(
      `Complete ${stage.roleSummary} before committing this stage (${stage.slots.length - missing.length}/${stage.slots.length} placed).`,
    );
  }
  const nextStageIndex = currentPlayer.stageIndex + 1;
  const updatedPlayer: ShelterPlayer = {
    ...currentPlayer,
    placements,
    stageIndex: nextStageIndex,
    submitted: nextStageIndex >= SHELTER_STAGE_COUNT,
  };
  const players = room.players.map((player, playerIndex) =>
    playerIndex === index ? updatedPlayer : player,
  );
  return players.every((player) => player.submitted)
    ? finishRound(room, players, now)
    : touch(room, { players }, now);
}

export function submitShelterBuild(room: ShelterRoom, playerId: string, now = Date.now()) {
  if (room.phase !== "build") throw new Error("The build round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  if (room.players[index]!.submitted) return room;
  const players = room.players.map((player, playerIndex) =>
    playerIndex === index ? { ...player, submitted: true } : player,
  );
  return players.every((player) => player.submitted)
    ? finishRound(room, players, now)
    : touch(room, { players }, now);
}

export function tickShelterRoom(room: ShelterRoom, now = Date.now()) {
  if (room.phase !== "build" || !room.buildDeadlineAt || now < room.buildDeadlineAt) return room;
  return finishRound(room, room.players, now);
}

export function nextShelterRound(
  room: ShelterRoom,
  playerId: string,
  mode: BuildMode = room.mode,
  now = Date.now(),
) {
  if (playerId !== room.hostId) throw new Error("Only the host can start another round.");
  if (room.phase !== "finished") throw new Error("Finish the current round first.");
  const modeChallenges = buildChallenges(mode);
  const nextChallenge = modeChallenges[room.round % modeChallenges.length] ?? modeChallenges[0]!;
  return touch(room, {
    mode,
    phase: "build",
    challengeId: nextChallenge.id,
    round: room.round + 1,
    buildDeadlineAt: now + SHELTER_BUILD_MS,
    roundStartedAt: now,
    winnerIds: [],
    players: room.players.map((player) => ({
      ...player,
      submitted: false,
      placements: [],
      result: null,
      stageIndex: 0,
    })),
  }, now);
}

export function shelterFlashWindow(room: ShelterRoom, now = Date.now()) {
  if (room.phase !== "build") return { active: false, endsAt: null as number | null, nextAt: null as number | null };
  const start =
    room.roundStartedAt ??
    (room.buildDeadlineAt ? room.buildDeadlineAt - SHELTER_BUILD_MS : room.updatedAt);
  const elapsed = Math.max(0, now - start);
  const cycle = Math.floor(elapsed / SHELTER_FLASH_INTERVAL_MS);
  if (cycle < 1) {
    return { active: false, endsAt: null, nextAt: start + SHELTER_FLASH_INTERVAL_MS };
  }
  const windowStart = start + cycle * SHELTER_FLASH_INTERVAL_MS;
  if (now < windowStart + SHELTER_FLASH_DURATION_MS) {
    return {
      active: true,
      endsAt: windowStart + SHELTER_FLASH_DURATION_MS,
      nextAt: start + (cycle + 1) * SHELTER_FLASH_INTERVAL_MS,
    };
  }
  return {
    active: false,
    endsAt: null,
    nextAt: start + (cycle + 1) * SHELTER_FLASH_INTERVAL_MS,
  };
}

export function toShelterClientState(
  room: ShelterRoom,
  playerId: string,
  now = Date.now(),
): ShelterClientState {
  const you = room.players.find((player) => player.id === playerId);
  if (!you) throw new Error("You are not in this room.");
  const finished = room.phase === "finished";
  const window = shelterFlashWindow(room, now);
  const snapshots =
    !finished && window.active
      ? room.players
          .filter((player) => player.id !== playerId)
          .map((player) => ({
            id: player.id,
            name: player.name,
            stageIndex: player.stageIndex,
            submitted: player.submitted,
            placements: player.placements.map(clonePlacement),
          }))
      : null;
  return {
    code: room.code,
    hostId: room.hostId,
    mode: room.mode,
    phase: room.phase,
    challenge: buildChallenge(room.challengeId),
    round: room.round,
    buildDeadlineAt: room.buildDeadlineAt,
    winnerIds: finished ? room.winnerIds : [],
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      totalScore: player.totalScore,
      submitted: player.submitted,
      stageIndex: player.stageIndex,
    })),
    you: {
      ...you,
      placements: you.placements.map(clonePlacement),
    },
    builds: finished
      ? room.players.map((player) => ({
          id: player.id,
          name: player.name,
          placements: player.placements.map(clonePlacement),
          result: player.result,
        }))
      : null,
    serverNow: now,
    flash: {
      active: window.active && Boolean(snapshots?.length),
      endsAt: window.active ? window.endsAt : null,
      nextAt: window.nextAt,
      snapshots,
    },
  };
}
