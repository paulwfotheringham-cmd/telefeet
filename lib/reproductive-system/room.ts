import {
  REPRODUCTIVE_PARTS,
  reproductivePartsForRound,
  type ReproductivePanel,
  type ReproductivePartId,
} from "./data";
import {
  judgeReproductive,
  type ReproductiveJudgeResult,
  type ReproductivePlacement,
} from "./judge";

export const MAX_REPRODUCTIVE_PLAYERS = 2;
export const REPRODUCTIVE_BUILD_MS = 5 * 60_000;
export const REPRODUCTIVE_ROOM_TTL_MS = 4 * 60 * 60 * 1000;

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const validPartIds = new Set(REPRODUCTIVE_PARTS.map((part) => part.id));
const validPanels = new Set<ReproductivePanel>(["male", "female"]);

export type ReproductivePhase = "lobby" | "build" | "finished";

export type ReproductivePlayer = {
  id: string;
  name: string;
  totalScore: number;
  submitted: boolean;
  placements: ReproductivePlacement[];
  result: ReproductiveJudgeResult | null;
};

export type ReproductiveRoom = {
  code: string;
  hostId: string;
  phase: ReproductivePhase;
  round: number;
  partIds: ReproductivePartId[];
  buildDeadlineAt: number | null;
  winnerIds: string[];
  players: ReproductivePlayer[];
  createdAt: number;
  updatedAt: number;
  dbUpdatedAtIso?: string;
  /** Internal marker used only while storing in the shared fallback table. */
  kind?: "reproductive-system";
};

export type ReproductiveClientState = {
  code: string;
  hostId: string;
  phase: ReproductivePhase;
  round: number;
  partIds: ReproductivePartId[];
  buildDeadlineAt: number | null;
  winnerIds: string[];
  players: Array<{ id: string; name: string; totalScore: number; submitted: boolean }>;
  you: ReproductivePlayer;
  builds: Array<{
    id: string;
    name: string;
    placements: ReproductivePlacement[];
    result: ReproductiveJudgeResult | null;
  }> | null;
};

export class ReproductiveRoomConflictError extends Error {
  constructor(message = "Room changed while saving; retry the action.") {
    super(message);
    this.name = "ReproductiveRoomConflictError";
  }
}

export function normalizeReproductiveRoom(room: ReproductiveRoom): ReproductiveRoom {
  const raw = Array.isArray(room.partIds) ? room.partIds : [];
  const partIds = [...new Set(raw.filter((id): id is ReproductivePartId => validPartIds.has(id)))];
  if (partIds.length > 0 && room.partIds && room.partIds.length === partIds.length) return room;
  return { ...room, partIds: partIds.length > 0 ? partIds : [...reproductivePartsForRound(room.round)] };
}

export function generateReproductiveRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function cleanReproductivePlayerName(value: string) {
  const name = value.trim().replace(/\s+/g, " ").slice(0, 24);
  if (!name) throw new Error("Enter your name first.");
  return name;
}

function touch(room: ReproductiveRoom, patch: Partial<ReproductiveRoom>, now = Date.now()) {
  return { ...room, ...patch, updatedAt: now };
}

export function createReproductiveRoom(
  playerId: string,
  playerName: string,
  code: string,
  now = Date.now(),
): ReproductiveRoom {
  return {
    code: code.toUpperCase(),
    hostId: playerId,
    phase: "lobby",
    round: 1,
    partIds: [...reproductivePartsForRound(1)],
    buildDeadlineAt: null,
    winnerIds: [],
    players: [{
      id: playerId,
      name: cleanReproductivePlayerName(playerName),
      totalScore: 0,
      submitted: false,
      placements: [],
      result: null,
    }],
    createdAt: now,
    updatedAt: now,
  };
}

export function startReproductiveRound(room: ReproductiveRoom, playerId: string, now = Date.now()) {
  if (playerId !== room.hostId) throw new Error("Only the host can start the round.");
  if (room.phase !== "lobby") throw new Error("This round is not in the lobby.");
  return touch(room, {
    phase: "build",
    partIds: [...reproductivePartsForRound(room.round)],
    buildDeadlineAt: now + REPRODUCTIVE_BUILD_MS,
    winnerIds: [],
    players: room.players.map((player) => ({
      ...player,
      submitted: false,
      placements: [],
      result: null,
    })),
  }, now);
}

export function addReproductivePlayer(
  room: ReproductiveRoom,
  playerId: string,
  playerName: string,
  now = Date.now(),
) {
  if (room.players.some((player) => player.id === playerId)) return room;
  if (room.phase !== "lobby") throw new Error("This room has already started.");
  if (room.players.length >= MAX_REPRODUCTIVE_PLAYERS) throw new Error("This room is full.");
  const joined = touch(room, {
    players: [...room.players, {
      id: playerId,
      name: cleanReproductivePlayerName(playerName),
      totalScore: 0,
      submitted: false,
      placements: [],
      result: null,
    }],
  }, now);
  return joined.players.length >= 2 ? startReproductiveRound(joined, room.hostId, now) : joined;
}

export function validateReproductivePlacements(
  value: unknown,
  activePartIds: readonly ReproductivePartId[] = REPRODUCTIVE_PARTS.map((part) => part.id),
): ReproductivePlacement[] {
  if (!Array.isArray(value) || value.length > activePartIds.length) {
    throw new Error("The build contains too many labels.");
  }
  const seen = new Set<ReproductivePartId>();
  const allowedPartIds = new Set(activePartIds);
  const placements: ReproductivePlacement[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") throw new Error("Invalid label placement.");
    const item = raw as Record<string, unknown>;
    const rawId = typeof item.id === "string" ? item.id : "";
    const rawPanel = typeof item.panel === "string" ? item.panel : "";
    const x = typeof item.x === "number" ? item.x : Number.NaN;
    const y = typeof item.y === "number" ? item.y : Number.NaN;
    if (!validPartIds.has(rawId as ReproductivePartId) ||
      !allowedPartIds.has(rawId as ReproductivePartId) ||
      seen.has(rawId as ReproductivePartId)) {
      throw new Error("Invalid or duplicate reproductive label.");
    }
    if (!validPanels.has(rawPanel as ReproductivePanel)) {
      throw new Error("Choose either the male or female diagram.");
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 3 || x > 97 || y < 3 || y > 97) {
      throw new Error("A label is outside the picture.");
    }
    const id = rawId as ReproductivePartId;
    seen.add(id);
    placements.push({ id, panel: rawPanel as ReproductivePanel, x, y });
  }
  return placements;
}

function finishReproductiveRound(
  room: ReproductiveRoom,
  players = room.players,
  now = Date.now(),
): ReproductiveRoom {
  const judged = players.map((player) => ({
    ...player,
    submitted: true,
    result: judgeReproductive(player.placements, room.partIds),
  }));
  const best = Math.max(0, ...judged.map((player) => player.result.score));
  const winnerIds = judged.filter((player) => player.result.score === best).map((player) => player.id);
  return touch(room, {
    phase: "finished",
    buildDeadlineAt: null,
    winnerIds,
    players: judged.map((player) => ({
      ...player,
      totalScore: player.totalScore + player.result.score,
    })),
  }, now);
}

export function saveReproductiveBuild(
  room: ReproductiveRoom,
  playerId: string,
  rawPlacements: unknown,
  now = Date.now(),
) {
  if (room.phase !== "build") throw new Error("The round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  if (room.players[index]!.submitted) throw new Error("Your build has already been submitted.");
  const placements = validateReproductivePlacements(rawPlacements, room.partIds);
  return touch(room, {
    players: room.players.map((player, playerIndex) =>
      playerIndex === index ? { ...player, placements } : player,
    ),
  }, now);
}

export function submitReproductiveBuild(room: ReproductiveRoom, playerId: string, now = Date.now()) {
  if (room.phase !== "build") throw new Error("The round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  if (room.players[index]!.submitted) return room;
  const players = room.players.map((player, playerIndex) =>
    playerIndex === index ? { ...player, submitted: true } : player,
  );
  return players.every((player) => player.submitted)
    ? finishReproductiveRound(room, players, now)
    : touch(room, { players }, now);
}

export function tickReproductiveRoom(room: ReproductiveRoom, now = Date.now()) {
  if (room.phase !== "build" || !room.buildDeadlineAt || now < room.buildDeadlineAt) return room;
  return finishReproductiveRound(room, room.players, now);
}

export function nextReproductiveRound(room: ReproductiveRoom, playerId: string, now = Date.now()) {
  if (playerId !== room.hostId) throw new Error("Only the host can start another round.");
  if (room.phase !== "finished") throw new Error("Finish the current round first.");
  const round = room.round + 1;
  return touch(room, {
    phase: "build",
    round,
    partIds: [...reproductivePartsForRound(round)],
    buildDeadlineAt: now + REPRODUCTIVE_BUILD_MS,
    winnerIds: [],
    players: room.players.map((player) => ({ ...player, submitted: false, placements: [], result: null })),
  }, now);
}

export function toReproductiveClientState(room: ReproductiveRoom, playerId: string): ReproductiveClientState {
  const you = room.players.find((player) => player.id === playerId);
  if (!you) throw new Error("You are not in this room.");
  const finished = room.phase === "finished";
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    partIds: [...room.partIds],
    buildDeadlineAt: room.buildDeadlineAt,
    winnerIds: finished ? room.winnerIds : [],
    players: room.players.map(({ id, name, totalScore, submitted }) => ({ id, name, totalScore, submitted })),
    you: { ...you, placements: [...you.placements] },
    builds: finished
      ? room.players.map((player) => ({
          id: player.id,
          name: player.name,
          placements: [...player.placements],
          result: player.result,
        }))
      : null,
  };
}
