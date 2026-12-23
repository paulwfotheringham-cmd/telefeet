import { NextResponse } from "next/server";

import {
  addReproductivePlayer,
  toReproductiveClientState,
} from "@/lib/reproductive-system/room";
import {
  loadReproductiveRoom,
  mutateReproductiveRoom,
} from "@/lib/reproductive-system/store";
import {
  reproductiveErrorResponse,
  bodyText,
  parseReproductiveCode,
  readBodyJson,
  ReproductiveApiError,
} from "@/app/api/reproductive-system/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readBodyJson(request);
    const code = parseReproductiveCode(bodyText(body, "code", 20));
    const playerId = bodyText(body, "playerId", 80);
    const playerName = bodyText(body, "playerName", 24);
    if (!playerId || !playerName) throw new ReproductiveApiError("Player ID and name are required.");
    if (!(await loadReproductiveRoom(code))) throw new ReproductiveApiError("Room not found.", 404);
    const room = await mutateReproductiveRoom(code, (current) =>
      addReproductivePlayer(current, playerId, playerName),
    );
    return NextResponse.json({ state: toReproductiveClientState(room, playerId) });
  } catch (error) {
    return reproductiveErrorResponse(error);
  }
}
