import { createAdminClient } from "@/lib/supabase/admin";

import {
  BODY_PART_ROOM_TTL_MS,
  normalizeBodyPartsRoom,
  type BodyPartsRoom,
} from "./room";

type MemoryEntry = { room: BodyPartsRoom; expiresAt: number };
type RoomRow = { state: BodyPartsRoom; updated_at: string; expires_at: string };

const globalRooms = globalThis as typeof globalThis & {
  __positionBodyPartsRooms?: Map<string, MemoryEntry>;
};

function memoryRooms() {
  if (!globalRooms.__positionBodyPartsRooms) globalRooms.__positionBodyPartsRooms = new Map();
  return globalRooms.__positionBodyPartsRooms;
}

export class BodyPartsStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BodyPartsStoreUnavailableError";
  }
}

export class BodyPartsStoreConflictError extends Error {
  constructor(message = "Room changed while saving; retry the action.") {
    super(message);
    this.name = "BodyPartsStoreConflictError";
  }
}

export function bodyPartsStoreMode(): "supabase" | "memory" {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? "supabase"
    : "memory";
}

function usesSupabase() {
  return bodyPartsStoreMode() === "supabase";
}

export async function loadBodyPartsRoom(code: string): Promise<BodyPartsRoom | null> {
  const normalized = code.toUpperCase();
  if (!usesSupabase()) {
    const entry = memoryRooms().get(normalized);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memoryRooms().delete(normalized);
      return null;
    }
    return normalizeBodyPartsRoom(structuredClone(entry.room));
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("position_body_parts_rooms")
    .select("state, updated_at, expires_at")
    .eq("code", normalized)
    .maybeSingle();
  if (error) throw new BodyPartsStoreUnavailableError(error.message);
  if (!data) return null;
  if (Date.parse(String(data.expires_at)) < Date.now()) {
    await supabase.from("position_body_parts_rooms").delete().eq("code", normalized);
    return null;
  }
  const row = data as RoomRow;
  if ((row.state as { kind?: string } | null)?.kind === "reproductive-system") return null;
  return normalizeBodyPartsRoom({ ...row.state, dbUpdatedAtIso: row.updated_at });
}

async function persistBodyPartsRoom(room: BodyPartsRoom): Promise<BodyPartsRoom> {
  const code = room.code.toUpperCase();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + BODY_PART_ROOM_TTL_MS).toISOString();
  const { dbUpdatedAtIso, ...state } = room;

  if (!usesSupabase()) {
    const saved = { ...state, code, updatedAt: Date.parse(now) };
    memoryRooms().set(code, { room: saved, expiresAt: Date.parse(expiresAt) });
    return structuredClone(saved);
  }

  const supabase = createAdminClient();
  const payload = {
    code,
    state: { ...state, code },
    expires_at: expiresAt,
    updated_at: now,
  };
  if (dbUpdatedAtIso) {
    const { data, error } = await supabase
      .from("position_body_parts_rooms")
      .update({ state: payload.state, expires_at: expiresAt, updated_at: now })
      .eq("code", code)
      .eq("updated_at", dbUpdatedAtIso)
      .select("updated_at")
      .maybeSingle();
    if (error) throw new BodyPartsStoreUnavailableError(error.message);
    if (!data) throw new BodyPartsStoreConflictError();
    return { ...state, code, dbUpdatedAtIso: String(data.updated_at), updatedAt: Date.parse(now) };
  }

  const { data, error } = await supabase
    .from("position_body_parts_rooms")
    .insert(payload)
    .select("updated_at")
    .single();
  if (error?.code === "23505") throw new BodyPartsStoreConflictError("Room code already in use.");
  if (error) throw new BodyPartsStoreUnavailableError(error.message);
  return { ...state, code, dbUpdatedAtIso: String(data.updated_at), updatedAt: Date.parse(now) };
}

export async function persistNewBodyPartsRoom(room: BodyPartsRoom) {
  if (await loadBodyPartsRoom(room.code)) throw new BodyPartsStoreConflictError("Room code already in use.");
  return persistBodyPartsRoom({ ...room, dbUpdatedAtIso: undefined });
}

export async function mutateBodyPartsRoom(
  code: string,
  mutate: (room: BodyPartsRoom) => BodyPartsRoom,
): Promise<BodyPartsRoom> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await loadBodyPartsRoom(code);
    if (!room) throw new Error("Room not found.");
    const next = mutate(room);
    try {
      return await persistBodyPartsRoom(next);
    } catch (error) {
      if (!(error instanceof BodyPartsStoreConflictError) || attempt === 3) throw error;
    }
  }
  throw new BodyPartsStoreConflictError("Too many simultaneous room updates.");
}

export async function tickStoredBodyPartsRoom(
  code: string,
  tick: (room: BodyPartsRoom) => BodyPartsRoom,
) {
  const room = await loadBodyPartsRoom(code);
  if (!room) throw new Error("Room not found.");
  const next = tick(room);
  if (next === room) return room;
  try {
    return await persistBodyPartsRoom(next);
  } catch (error) {
    if (!(error instanceof BodyPartsStoreConflictError)) throw error;
    const latest = await loadBodyPartsRoom(code);
    if (!latest) throw new Error("Room not found.");
    return latest;
  }
}
