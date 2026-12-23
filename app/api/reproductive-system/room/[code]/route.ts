import { NextResponse } from "next/server";

import {
  tickReproductiveRoom,
  toReproductiveClientState,
} from "@/lib/reproductive-system/room";
import {
  loadReproductiveRoom,
  tickStoredReproductiveRoom,
} from "@/lib/reproductive-system/store";
import {
  reproductiveErrorResponse,
  parseReproductiveCode,
  ReproductiveApiError,
} from "@/app/api/reproductive-system/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function GET(request: Request, { params }: Params) {
  try {
    const code = parseReproductiveCode(params.code ?? "");
    const playerId = new URL(request.url).searchParams.get("playerId")?.trim() ?? "";
    if (!playerId) throw new ReproductiveApiError("Player ID is required.");
    if (!(await loadReproductiveRoom(code))) throw new ReproductiveApiError("Room not found.", 404);
    const room = await tickStoredReproductiveRoom(code, (current) => tickReproductiveRoom(current));
    return NextResponse.json(
      { state: toReproductiveClientState(room, playerId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return reproductiveErrorResponse(error);
  }
}
