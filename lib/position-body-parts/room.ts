import { BODY_PARTS, bodyPartsForRound, type BodyPartId } from "./data";
import {
  judgeBodyParts,
  type BodyJudgeResult,
  type BodyPartPlacement,
} from "./judge";

export const MAX_BODY_PART_PLAYERS = 2;
export const BODY_PART_BUILD_MS = 5 * 60_000;
export const BODY_PART_ROOM_TTL_MS = 4 * 60 * 60 * 1000;

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const validPartIds = new Set(BODY_PARTS.map((part) => part.id));

export type BodyPartsPhase = "lobby" | "build" | "finished";

export type BodyPartsPlayer = {
  id: string;
  name: string;
  totalScore: number;
  submitted: boolean;
  placements: BodyPartPlacement[];
  result: BodyJudgeResult | null;
};

export type BodyPartsRoom = {
  code: string;
  hostId: string;
  phase: BodyPartsPhase;
  round: number;
  partIds: BodyPartId[];
  buildDeadlineAt: number | null;
  winnerIds: string[];
  players: BodyPartsPlayer[];
  createdAt: number;
  updatedAt: number;
  dbUpdatedAtIso?: string;
};

export type BodyPartsClientState = {
  code: string;
  hostId: string;
  phase: BodyPartsPhase;
  round: number;
  partIds: BodyPartId[];
  buildDeadlineAt: number | null;
  winnerIds: string[];
  players: Array<{ id: string; name: string; totalScore: number; submitted: boolean }>;
  you: BodyPartsPlayer;
  builds: Array<{
    id: string;
    name: string;
    placements: BodyPartPlacement[];
    result: BodyJudgeResult | null;
  }> | null;
};

export class BodyPartsRoomConflictError extends Error {
  constructor(message = "Room changed while saving; retry the action.") {
    super(message);
    this.name = "BodyPartsRoomConflictError";
  }
}

export function normalizeBodyPartsRoom(room: BodyPartsRoom): BodyPartsRoom {
  const raw = Array.isArray(room.partIds) ? room.partIds : [];
  const partIds = [...new Set(raw.filter((id): id is BodyPartId => validPartIds.has(id)))];
  if (partIds.length > 0 && room.partIds && room.partIds.length === partIds.length) return room;
  return { ...room, partIds: partIds.length > 0 ? partIds : [...bodyPartsForRound(room.round)] };
}

export function generateBodyPartsRoomCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function cleanBodyPartsPlayerName(value: string) {
  const name = value.trim().replace(/\s+/g, " ").slice(0, 24);
  if (!name) throw new Error("Enter your name first.");
  return name;
}

function touch(room: BodyPartsRoom, patch: Partial<BodyPartsRoom>, now = Date.now()) {
  return { ...room, ...patch, updatedAt: now };
}

export function createBodyPartsRoom(
  playerId: string,
  playerName: string,
  code: string,
  now = Date.now(),
): BodyPartsRoom {
  return {
    code: code.toUpperCase(),
    hostId: playerId,
    phase: "lobby",
    round: 1,
    partIds: [...bodyPartsForRound(1)],
    buildDeadlineAt: null,
    winnerIds: [],
    players: [{
      id: playerId,
      name: cleanBodyPartsPlayerName(playerName),
      totalScore: 0,
      submitted: false,
      placements: [],
      result: null,
    }],
    createdAt: now,
    updatedAt: now,
  };
}

export function startBodyPartsRound(room: BodyPartsRoom, playerId: string, now = Date.now()) {
  if (playerId !== room.hostId) throw new Error("Only the host can start the round.");
  if (room.phase !== "lobby") throw new Error("This round is not in the lobby.");
  return touch(room, {
    phase: "build",
    partIds: [...bodyPartsForRound(room.round)],
    buildDeadlineAt: now + BODY_PART_BUILD_MS,
    winnerIds: [],
    players: room.players.map((player) => ({
      ...player,
      submitted: false,
      placements: [],
      result: null,
    })),
  }, now);
}

export function addBodyPartsPlayer(
  room: BodyPartsRoom,
  playerId: string,
  playerName: string,
  now = Date.now(),
) {
  if (room.players.some((player) => player.id === playerId)) return room;
  if (room.phase !== "lobby") throw new Error("This room has already started.");
  if (room.players.length >= MAX_BODY_PART_PLAYERS) throw new Error("This room is full.");
  const joined = touch(room, {
    players: [...room.players, {
      id: playerId,
      name: cleanBodyPartsPlayerName(playerName),
      totalScore: 0,
      submitted: false,
      placements: [],
      result: null,
    }],
  }, now);
  return joined.players.length >= 2 ? startBodyPartsRound(joined, room.hostId, now) : joined;
}

export function validateBodyPartPlacements(
  value: unknown,
  activePartIds: readonly BodyPartId[] = BODY_PARTS.map((part) => part.id),
): BodyPartPlacement[] {
  if (!Array.isArray(value) || value.length > activePartIds.length) {
    throw new Error("The build contains too many body parts.");
  }
  const seen = new Set<BodyPartId>();
  const allowedPartIds = new Set(activePartIds);
  const placements: BodyPartPlacement[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") throw new Error("Invalid body-part placement.");
    const item = raw as Record<string, unknown>;
    const rawId = typeof item.id === "string" ? item.id : "";
    const x = typeof item.x === "number" ? item.x : Number.NaN;
    const y = typeof item.y === "number" ? item.y : Number.NaN;
    if (!validPartIds.has(rawId as BodyPartId) ||
      !allowedPartIds.has(rawId as BodyPartId) ||
      seen.has(rawId as BodyPartId)) {
      throw new Error("Invalid or duplicate body part.");
    }
    const id = rawId as BodyPartId;
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 3 || x > 97 || y < 3 || y > 97) {
      throw new Error("A body part is outside the picture.");
    }
    seen.add(id);
    placements.push({ id, x, y });
  }
  return placements;
}

function finishBodyPartsRound(
  room: BodyPartsRoom,
  players = room.players,
  now = Date.now(),
): BodyPartsRoom {
  const judged = players.map((player) => ({
    ...player,
    submitted: true,
    result: judgeBodyParts(player.placements, room.partIds),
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

export function saveBodyPartsBuild(
  room: BodyPartsRoom,
  playerId: string,
  rawPlacements: unknown,
  now = Date.now(),
) {
  if (room.phase !== "build") throw new Error("The round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  if (room.players[index]!.submitted) throw new Error("Your build has already been submitted.");
  const placements = validateBodyPartPlacements(rawPlacements, room.partIds);
  return touch(room, {
    players: room.players.map((player, playerIndex) =>
      playerIndex === index ? { ...player, placements } : player,
    ),
  }, now);
}

export function submitBodyPartsBuild(room: BodyPartsRoom, playerId: string, now = Date.now()) {
  if (room.phase !== "build") throw new Error("The round is not open.");
  const index = room.players.findIndex((player) => player.id === playerId);
  if (index < 0) throw new Error("You are not in this room.");
  if (room.players[index]!.submitted) return room;
  const players = room.players.map((player, playerIndex) =>
    playerIndex === index ? { ...player, submitted: true } : player,
  );
  return players.every((player) => player.submitted)
    ? finishBodyPartsRound(room, players, now)
    : touch(room, { players }, now);
}

export function tickBodyPartsRoom(room: BodyPartsRoom, now = Date.now()) {
  if (room.phase !== "build" || !room.buildDeadlineAt || now < room.buildDeadlineAt) return room;
  return finishBodyPartsRound(room, room.players, now);
}

export function nextBodyPartsRound(room: BodyPartsRoom, playerId: string, now = Date.now()) {
  if (playerId !== room.hostId) throw new Error("Only the host can start another round.");
  if (room.phase !== "finished") throw new Error("Finish the current round first.");
  const round = room.round + 1;
  return touch(room, {
    phase: "build",
    round,
    partIds: [...bodyPartsForRound(round)],
    buildDeadlineAt: now + BODY_PART_BUILD_MS,
    winnerIds: [],
    players: room.players.map((player) => ({ ...player, submitted: false, placements: [], result: null })),
  }, now);
}

export function toBodyPartsClientState(room: BodyPartsRoom, playerId: string): BodyPartsClientState {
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
