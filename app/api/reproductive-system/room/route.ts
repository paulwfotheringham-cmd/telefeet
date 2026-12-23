import { NextResponse } from "next/server";

import {
  createReproductiveRoom,
  generateReproductiveRoomCode,
  toReproductiveClientState,
} from "@/lib/reproductive-system/room";
import {
  ReproductiveStoreConflictError,
  persistNewReproductiveRoom,
} from "@/lib/reproductive-system/store";
import {
  reproductiveErrorResponse,
  bodyText,
  readBodyJson,
  ReproductiveApiError,
} from "@/app/api/reproductive-system/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readBodyJson(request);
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new ReproductiveApiError("Player ID and name are required.");

    let room = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        room = await persistNewReproductiveRoom(
          createReproductiveRoom(playerId, playerName, generateReproductiveRoomCode()),
        );
        break;
      } catch (error) {
        if (!(error instanceof ReproductiveStoreConflictError)) throw error;
      }
    }
    if (!room) throw new ReproductiveApiError("Could not find an unused room code. Try again.", 503);
    return NextResponse.json({ state: toReproductiveClientState(room, playerId) }, { status: 201 });
  } catch (error) {
    return reproductiveErrorResponse(error);
  }
}
