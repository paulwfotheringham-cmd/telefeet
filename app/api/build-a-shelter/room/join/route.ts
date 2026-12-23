import { NextResponse } from "next/server";

import { addShelterPlayer, toShelterClientState } from "@/lib/build-a-shelter/room";
import { loadShelterRoom, mutateShelterRoom } from "@/lib/build-a-shelter/store";
import { bodyText, parseShelterCode, readJsonBody, shelterErrorResponse, ShelterApiError } from "@/app/api/build-a-shelter/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const code = parseShelterCode(bodyText(body, "code", 20));
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new ShelterApiError("Player ID and name are required.");
    if (!(await loadShelterRoom(code))) throw new ShelterApiError("Room not found.", 404);
    const room = await mutateShelterRoom(code, (current) => addShelterPlayer(current, playerId, playerName));
    return NextResponse.json({ state: toShelterClientState(room, playerId) });
  } catch (error) {
    return shelterErrorResponse(error);
  }
}
