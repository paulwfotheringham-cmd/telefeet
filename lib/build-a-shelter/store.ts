import { createAdminClient } from "@/lib/supabase/admin";

import { SHELTER_ROOM_TTL_MS, type ShelterRoom } from "./room";

type MemoryEntry = { room: ShelterRoom; expiresAt: number };
type RoomRow = { state: ShelterRoom; updated_at: string; expires_at: string };

const globalRooms = globalThis as typeof globalThis & {
  __buildAShelterRooms?: Map<string, MemoryEntry>;
};

function memoryRooms() {
  if (!globalRooms.__buildAShelterRooms) globalRooms.__buildAShelterRooms = new Map();
  return globalRooms.__buildAShelterRooms;
}

export class ShelterStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShelterStoreUnavailableError";
  }
}

export class ShelterRoomConflictError extends Error {
  constructor(message = "Room changed while saving; retry your move.") {
    super(message);
    this.name = "ShelterRoomConflictError";
  }
}

export function shelterStoreMode(): "supabase" | "memory" {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? "supabase"
    : "memory";
}

function usesSupabase() {
  return shelterStoreMode() === "supabase";
}

async function broadcastShelterSync(code: string) {
  if (!usesSupabase()) return;
  try {
    const supabase = createAdminClient();
    const channel = supabase.channel(`build-a-shelter:${code}`, {
      config: { broadcast: { ack: false, self: false } },
    });
    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") resolve();
        if (status === "CHANNEL_ERROR") reject(new Error("Realtime channel unavailable"));
      });
    });
    await channel.send({ type: "broadcast", event: "sync", payload: { t: Date.now() } });
    await supabase.removeChannel(channel);
  } catch {
    // Polling remains the fallback if Realtime is unavailable.
  }
}

export async function loadShelterRoom(code: string): Promise<ShelterRoom | null> {
  const normalized = code.toUpperCase();
  if (!usesSupabase()) {
    const entry = memoryRooms().get(normalized);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      memoryRooms().delete(normalized);
      return null;
    }
    return structuredClone(entry.room);
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("build_a_shelter_rooms")
    .select("state, updated_at, expires_at")
    .eq("code", normalized)
    .maybeSingle();
  if (error) throw new ShelterStoreUnavailableError(error.message);
  if (!data) return null;
  if (Date.parse(String(data.expires_at)) < Date.now()) {
    await supabase.from("build_a_shelter_rooms").delete().eq("code", normalized);
    return null;
  }
  const row = data as RoomRow;
  return { ...row.state, dbUpdatedAtIso: row.updated_at };
}

async function persistRoom(room: ShelterRoom): Promise<ShelterRoom> {
  const code = room.code.toUpperCase();
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SHELTER_ROOM_TTL_MS).toISOString();
  const { dbUpdatedAtIso, ...state } = room;

  if (!usesSupabase()) {
    const saved = { ...state, code, dbUpdatedAtIso: undefined, updatedAt: Date.now() };
    memoryRooms().set(code, { room: saved, expiresAt: Date.parse(expiresAt) });
    return structuredClone(saved);
  }

  const supabase = createAdminClient();
  const payload = {
    code,
    state: { ...state, code, dbUpdatedAtIso: undefined },
    expires_at: expiresAt,
    updated_at: now,
  };
  if (dbUpdatedAtIso) {
    const { data, error } = await supabase
      .from("build_a_shelter_rooms")
      .update({ state: payload.state, expires_at: expiresAt, updated_at: now })
      .eq("code", code)
      .eq("updated_at", dbUpdatedAtIso)
      .select("updated_at")
      .maybeSingle();
    if (error) throw new ShelterStoreUnavailableError(error.message);
    if (!data) throw new ShelterRoomConflictError();
    const saved = { ...state, code, dbUpdatedAtIso: String(data.updated_at), updatedAt: Date.parse(now) };
    await broadcastShelterSync(code);
    return saved;
  }

  const { data, error } = await supabase
    .from("build_a_shelter_rooms")
    .insert(payload)
    .select("updated_at")
    .single();
  if (error?.code === "23505") throw new ShelterRoomConflictError("Room code already in use.");
  if (error) throw new ShelterStoreUnavailableError(error.message);
  const saved = { ...state, code, dbUpdatedAtIso: String(data.updated_at), updatedAt: Date.parse(now) };
  await broadcastShelterSync(code);
  return saved;
}

export async function persistNewShelterRoom(room: ShelterRoom) {
  const existing = await loadShelterRoom(room.code);
  if (existing) throw new Error("Room code already in use.");
  return persistRoom({ ...room, dbUpdatedAtIso: undefined });
}

export async function mutateShelterRoom(
  code: string,
  mutate: (room: ShelterRoom) => ShelterRoom,
): Promise<ShelterRoom> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await loadShelterRoom(code);
    if (!room) throw new Error("Room not found.");
    const next = mutate(room);
    try {
      return await persistRoom(next);
    } catch (error) {
      if (!(error instanceof ShelterRoomConflictError) || attempt === 7) throw error;
    }
  }
  throw new ShelterRoomConflictError("Too many simultaneous shelter updates.");
}

export async function tickShelterRoom(code: string, tick: (room: ShelterRoom) => ShelterRoom) {
  const room = await loadShelterRoom(code);
  if (!room) throw new Error("Room not found.");
  const next = tick(room);
  if (next === room) return room;
  try {
    return await persistRoom(next);
  } catch (error) {
    if (!(error instanceof ShelterRoomConflictError)) throw error;
    const latest = await loadShelterRoom(code);
    if (!latest) throw new Error("Room not found.");
    return latest;
  }
}

export function clearShelterRoomsForTest() {
  memoryRooms().clear();
}
