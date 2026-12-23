import { NextResponse } from "next/server";

import {
  saveReproductiveBuild,
  toReproductiveClientState,
} from "@/lib/reproductive-system/room";
import { mutateReproductiveRoom } from "@/lib/reproductive-system/store";
import {
  reproductiveErrorResponse,
  bodyText,
  parseReproductiveCode,
  readBodyJson,
  ReproductiveApiError,
} from "@/app/api/reproductive-system/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function POST(request: Request, { params }: Params) {
  try {
    const code = parseReproductiveCode(params.code ?? "");
    const body = await readBodyJson(request);
    const playerId = bodyText(body, "playerId", 80);
    if (!playerId) throw new ReproductiveApiError("Player ID is required.");
    const room = await mutateReproductiveRoom(code, (current) =>
      saveReproductiveBuild(current, playerId, body.placements),
    );
    return NextResponse.json({ state: toReproductiveClientState(room, playerId) });
  } catch (error) {
    return reproductiveErrorResponse(error);
  }
}
