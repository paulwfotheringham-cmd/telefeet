import { NextResponse } from "next/server";

import { tickShelterRoom, toShelterClientState } from "@/lib/build-a-shelter/room";
import { loadShelterRoom, tickShelterRoom as tickStoredShelterRoom } from "@/lib/build-a-shelter/store";
import { parseShelterCode, shelterErrorResponse, ShelterApiError } from "@/app/api/build-a-shelter/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function GET(request: Request, { params }: Params) {
  try {
    const code = parseShelterCode(params.code ?? "");
    const playerId = new URL(request.url).searchParams.get("playerId")?.trim() ?? "";
    if (!playerId) throw new ShelterApiError("Player ID is required.");
    const initial = await loadShelterRoom(code);
    if (!initial) throw new ShelterApiError("Room not found.", 404);
    const room = await tickStoredShelterRoom(code, (current) => tickShelterRoom(current));
    return NextResponse.json(
      { state: toShelterClientState(room, playerId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return shelterErrorResponse(error);
  }
}
