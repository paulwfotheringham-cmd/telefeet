import { NextResponse } from "next/server";

import {
  tickBodyPartsRoom,
  toBodyPartsClientState,
} from "@/lib/position-body-parts/room";
import {
  loadBodyPartsRoom,
  tickStoredBodyPartsRoom,
} from "@/lib/position-body-parts/store";
import {
  bodyPartsErrorResponse,
  parseBodyPartsCode,
  BodyPartsApiError,
} from "@/app/api/position-body-parts/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function GET(request: Request, { params }: Params) {
  try {
    const code = parseBodyPartsCode(params.code ?? "");
    const playerId = new URL(request.url).searchParams.get("playerId")?.trim() ?? "";
    if (!playerId) throw new BodyPartsApiError("Player ID is required.");
    if (!(await loadBodyPartsRoom(code))) throw new BodyPartsApiError("Room not found.", 404);
    const room = await tickStoredBodyPartsRoom(code, (current) => tickBodyPartsRoom(current));
    return NextResponse.json(
      { state: toBodyPartsClientState(room, playerId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return bodyPartsErrorResponse(error);
  }
}
