import { NextResponse } from "next/server";

import { commitShelterStage, toShelterClientState } from "@/lib/build-a-shelter/room";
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
    const room = await mutateShelterRoom(code, (current) =>
      commitShelterStage(current, playerId, body.placements),
    );
    return NextResponse.json({ state: toShelterClientState(room, playerId) });
  } catch (error) {
    return shelterErrorResponse(error);
  }
}
