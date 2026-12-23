import { NextResponse } from "next/server";

import {
  saveBodyPartsBuild,
  toBodyPartsClientState,
} from "@/lib/position-body-parts/room";
import { mutateBodyPartsRoom } from "@/lib/position-body-parts/store";
import {
  bodyPartsErrorResponse,
  bodyText,
  parseBodyPartsCode,
  readBodyJson,
  BodyPartsApiError,
} from "@/app/api/position-body-parts/shared";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

export async function POST(request: Request, { params }: Params) {
  try {
    const code = parseBodyPartsCode(params.code ?? "");
    const body = await readBodyJson(request);
    const playerId = bodyText(body, "playerId", 80);
    if (!playerId) throw new BodyPartsApiError("Player ID is required.");
    const room = await mutateBodyPartsRoom(code, (current) =>
      saveBodyPartsBuild(current, playerId, body.placements),
    );
    return NextResponse.json({ state: toBodyPartsClientState(room, playerId) });
  } catch (error) {
    return bodyPartsErrorResponse(error);
  }
}
