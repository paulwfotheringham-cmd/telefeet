import { NextResponse } from "next/server";

import {
  createBodyPartsRoom,
  generateBodyPartsRoomCode,
  toBodyPartsClientState,
} from "@/lib/position-body-parts/room";
import {
  BodyPartsStoreConflictError,
  persistNewBodyPartsRoom,
} from "@/lib/position-body-parts/store";
import {
  bodyPartsErrorResponse,
  bodyText,
  readBodyJson,
  BodyPartsApiError,
} from "@/app/api/position-body-parts/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readBodyJson(request);
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new BodyPartsApiError("Player ID and name are required.");

    let room = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        room = await persistNewBodyPartsRoom(
          createBodyPartsRoom(playerId, playerName, generateBodyPartsRoomCode()),
        );
        break;
      } catch (error) {
        if (!(error instanceof BodyPartsStoreConflictError)) throw error;
      }
    }
    if (!room) throw new BodyPartsApiError("Could not find an unused room code. Try again.", 503);
    return NextResponse.json({ state: toBodyPartsClientState(room, playerId) }, { status: 201 });
  } catch (error) {
    return bodyPartsErrorResponse(error);
  }
}
