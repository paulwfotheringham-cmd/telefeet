import { createAdminClient } from "@/lib/supabase/admin";

import {
  REPRODUCTIVE_ROOM_TTL_MS,
  normalizeReproductiveRoom,
  type ReproductiveRoom,
} from "./room";

type MemoryEntry = { room: ReproductiveRoom; expiresAt: number };
type RoomRow = { state: ReproductiveRoom; updated_at: string; expires_at: string };
type QueryError = { code?: string; message: string };

const PRIMARY_TABLE = "reproductive_system_rooms";
// Used only until the dedicated reproductive_system_rooms migration is applied.
// Rows are tagged with FALLBACK_KIND and ignored by the body-parts store.
const FALLBACK_TABLE = "position_body_parts_rooms";
const FALLBACK_KIND = "reproductive-system" as const;

const globalRooms = globalThis as typeof globalThis & {
  __reproductiveSystemRooms?: Map<string, MemoryEntry>;
};

function memoryRooms() {
  if (!globalRooms.__reproductiveSystemRooms) globalRooms.__reproductiveSystemRooms = new Map();
  return globalRooms.__reproductiveSystemRooms;
}

export class ReproductiveStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReproductiveStoreUnavailableError";
  }
}

export class ReproductiveStoreConflictError extends Error {
  constructor(message = "Room changed while saving; retry the action.") {
    super(message);
    this.name = "ReproductiveStoreConflictError";
  }
}

export function reproductiveStoreMode(): "supabase" | "memory" {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? "supabase"
    : "memory";
}

function usesSupabase() {
  return reproductiveStoreMode() === "supabase";
}

function isMissingPrimaryTable(error: QueryError) {
  return error.code === "PGRST205" ||
    /Could not find the table 'public\.reproductive_system_rooms'/i.test(error.message);
}

export async function loadReproductiveRoom(code: string): Promise<ReproductiveRoom | null> {
  const normalized = code.toUpperCase();
  if (!usesSupabase()) {
    const entry = memoryRooms().get(normalized);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memoryRooms().delete(normalized);
      return null;
    }
    return normalizeReproductiveRoom(structuredClone(entry.room));
  }

  const supabase = createAdminClient();
  const primary = await supabase
    .from(PRIMARY_TABLE)
    .select("state, updated_at, expires_at")
    .eq("code", normalized)
    .maybeSingle();

  if (!primary.error && primary.data) {
    if (Date.parse(String(primary.data.expires_at)) < Date.now()) {
      await supabase.from(PRIMARY_TABLE).delete().eq("code", normalized);
      return null;
    }
    const row = primary.data as RoomRow;
    const { kind: _kind, ...state } = row.state;
    return normalizeReproductiveRoom({ ...state, dbUpdatedAtIso: row.updated_at });
  }

  if (primary.error && !isMissingPrimaryTable(primary.error as QueryError)) {
    throw new ReproductiveStoreUnavailableError(primary.error.message);
  }

  const fallback = await supabase
    .from(FALLBACK_TABLE)
    .select("state, updated_at, expires_at")
    .eq("code", normalized)
    .maybeSingle();
  if (fallback.error) throw new ReproductiveStoreUnavailableError(fallback.error.message);
  if (!fallback.data) return null;
  const row = fallback.data as RoomRow;
  if (row.state?.kind !== FALLBACK_KIND) return null;
  if (Date.parse(String(row.expires_at)) < Date.now()) {
    await supabase.from(FALLBACK_TABLE).delete().eq("code", normalized);
    return null;
  }
  return normalizeReproductiveRoom({
    ...row.state,
    kind: FALLBACK_KIND,
    dbUpdatedAtIso: row.updated_at,
  });
}

type WriteResult =
  | { ok: true; room: ReproductiveRoom }
  | { ok: false; error: QueryError };

async function writeReproductiveState(
  table: string,
  room: ReproductiveRoom,
  code: string,
  now: string,
  expiresAt: string,
  fallback: boolean,
): Promise<WriteResult> {
  const supabase = createAdminClient();
  const { dbUpdatedAtIso, kind: _kind, ...rest } = room;
  const state = fallback ? { ...rest, code, kind: FALLBACK_KIND } : { ...rest, code };
  const savedRoom: ReproductiveRoom = {
    ...rest,
    ...(fallback ? { kind: FALLBACK_KIND } : {}),
    code,
    updatedAt: Date.parse(now),
  };

  if (dbUpdatedAtIso) {
    const { data, error } = await supabase
      .from(table)
      .update({ state, expires_at: expiresAt, updated_at: now })
      .eq("code", code)
      .eq("updated_at", dbUpdatedAtIso)
      .select("updated_at")
      .maybeSingle();
    if (error) return { ok: false, error: error as QueryError };
    if (!data) throw new ReproductiveStoreConflictError();
    return { ok: true, room: { ...savedRoom, dbUpdatedAtIso: String(data.updated_at) } };
  }

  const { data, error } = await supabase
    .from(table)
    .insert({ code, state, expires_at: expiresAt, updated_at: now })
    .select("updated_at")
    .single();
  if (error) return { ok: false, error: error as QueryError };
  return { ok: true, room: { ...savedRoom, dbUpdatedAtIso: String(data.updated_at) } };
}

async function persistReproductiveRoom(room: ReproductiveRoom): Promise<ReproductiveRoom> {
  const code = room.code.toUpperCase();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + REPRODUCTIVE_ROOM_TTL_MS).toISOString();
  const { dbUpdatedAtIso: _db, kind: _kind, ...state } = room;

  if (!usesSupabase()) {
    const saved = { ...state, code, updatedAt: Date.parse(now) };
    memoryRooms().set(code, { room: saved, expiresAt: Date.parse(expiresAt) });
    return structuredClone(saved);
  }

  if (room.kind !== FALLBACK_KIND) {
    const primary = await writeReproductiveState(PRIMARY_TABLE, room, code, now, expiresAt, false);
    if (primary.ok) return primary.room;
    if (!isMissingPrimaryTable(primary.error)) {
      if (primary.error.code === "23505") {
        throw new ReproductiveStoreConflictError("Room code already in use.");
      }
      throw new ReproductiveStoreUnavailableError(primary.error.message);
    }
  }

  const fallback = await writeReproductiveState(FALLBACK_TABLE, room, code, now, expiresAt, true);
  if (fallback.ok) return fallback.room;
  if (fallback.error.code === "23505") {
    throw new ReproductiveStoreConflictError("Room code already in use.");
  }
  throw new ReproductiveStoreUnavailableError(fallback.error.message);
}

export async function persistNewReproductiveRoom(room: ReproductiveRoom) {
  if (await loadReproductiveRoom(room.code)) throw new ReproductiveStoreConflictError("Room code already in use.");
  return persistReproductiveRoom({ ...room, dbUpdatedAtIso: undefined });
}

export async function mutateReproductiveRoom(
  code: string,
  mutate: (room: ReproductiveRoom) => ReproductiveRoom,
): Promise<ReproductiveRoom> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await loadReproductiveRoom(code);
    if (!room) throw new Error("Room not found.");
    const next = mutate(room);
    try {
      return await persistReproductiveRoom(next);
    } catch (error) {
      if (!(error instanceof ReproductiveStoreConflictError) || attempt === 3) throw error;
    }
  }
  throw new ReproductiveStoreConflictError("Too many simultaneous room updates.");
}

export async function tickStoredReproductiveRoom(
  code: string,
  tick: (room: ReproductiveRoom) => ReproductiveRoom,
) {
  const room = await loadReproductiveRoom(code);
  if (!room) throw new Error("Room not found.");
  const next = tick(room);
  if (next === room) return room;
  try {
    return await persistReproductiveRoom(next);
  } catch (error) {
    if (!(error instanceof ReproductiveStoreConflictError)) throw error;
    const latest = await loadReproductiveRoom(code);
    if (!latest) throw new Error("Room not found.");
    return latest;
  }
}
