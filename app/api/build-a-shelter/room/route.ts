import { NextResponse } from "next/server";

import { createShelterRoom, generateShelterRoomCode, toShelterClientState } from "@/lib/build-a-shelter/room";
import { persistNewShelterRoom, ShelterRoomConflictError } from "@/lib/build-a-shelter/store";
import { bodyText, readJsonBody, shelterErrorResponse, ShelterApiError } from "@/app/api/build-a-shelter/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new ShelterApiError("Player ID and name are required.");
    const rawMode = bodyText(body, "mode", 20);
    if (rawMode && rawMode !== "shelter" && rawMode !== "raft") {
      throw new ShelterApiError("Choose Shelter or Raft mode.");
    }
    const mode = rawMode === "raft" ? "raft" : "shelter";

    let room = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        room = await persistNewShelterRoom(
          createShelterRoom(playerId, playerName, generateShelterRoomCode(), mode),
        );
        break;
      } catch (error) {
        if (!(error instanceof ShelterRoomConflictError) &&
          (!(error instanceof Error) || error.message !== "Room code already in use")) {
          throw error;
        }
      }
    }
    if (!room) throw new ShelterApiError("Could not find an unused room code. Try again.", 503);
    return NextResponse.json({ state: toShelterClientState(room, playerId) }, { status: 201 });
  } catch (error) {
    return shelterErrorResponse(error);
  }
}
