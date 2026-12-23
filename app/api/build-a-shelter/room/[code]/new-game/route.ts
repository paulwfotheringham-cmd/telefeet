import { NextResponse } from "next/server";

import { nextShelterRound, toShelterClientState } from "@/lib/build-a-shelter/room";
import { mutateShelterRoom } from "@/lib/build-a-shelter/store";
import { bodyText, parseShelterCode, readJsonBody, shelterErrorResponse, ShelterApiError } from "@/app/api/build-a-shelter/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function POST(request: Request, { params }: Params) {
  try {
    const code = parseShelterCode(params.code ?? "");
    const body = await readJsonBody(request);
    const playerId = bodyText(body, "playerId", 80);
    if (!playerId) throw new ShelterApiError("Player ID is required.");
    const rawMode = bodyText(body, "mode", 20);
    if (rawMode && rawMode !== "shelter" && rawMode !== "raft") {
      throw new ShelterApiError("Choose Shelter or Raft mode.");
    }
    const room = await mutateShelterRoom(code, (current) =>
      nextShelterRound(current, playerId, rawMode === "raft" ? "raft" : rawMode === "shelter" ? "shelter" : current.mode),
    );
    return NextResponse.json({ state: toShelterClientState(room, playerId) });
  } catch (error) {
    return shelterErrorResponse(error);
  }
}
