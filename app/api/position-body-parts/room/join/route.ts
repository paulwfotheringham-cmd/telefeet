import { NextResponse } from "next/server";

import {
  addBodyPartsPlayer,
  toBodyPartsClientState,
} from "@/lib/position-body-parts/room";
import {
  loadBodyPartsRoom,
  mutateBodyPartsRoom,
} from "@/lib/position-body-parts/store";
import {
  bodyPartsErrorResponse,
  bodyText,
  parseBodyPartsCode,
  readBodyJson,
  BodyPartsApiError,
} from "@/app/api/position-body-parts/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readBodyJson(request);
    const code = parseBodyPartsCode(bodyText(body, "code", 20));
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new BodyPartsApiError("Player ID and name are required.");
    if (!(await loadBodyPartsRoom(code))) throw new BodyPartsApiError("Room not found.", 404);
    const room = await mutateBodyPartsRoom(code, (current) =>
      addBodyPartsPlayer(current, playerId, playerName),
    );
    return NextResponse.json({ state: toBodyPartsClientState(room, playerId) });
  } catch (error) {
    return bodyPartsErrorResponse(error);
  }
}
