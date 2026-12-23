import { NextResponse } from "next/server";
import { isValidRoomCode, normalizeRoomCode } from "@/lib/funquiz/room-code";
import { loadRoom } from "@/lib/funquiz/store";
import { loadDrawRoom as loadAnimalRoom } from "@/lib/draw-the-animal/store";
import { loadDrawRoom as loadApplianceRoom } from "@/lib/draw-the-appliance/store";
import { loadDrawRoom as loadInstrumentRoom } from "@/lib/draw-the-instrument/store";
import { loadDrawRoom as loadFlowerRoom } from "@/lib/draw-the-flower/store";
import { loadDrawRoom as loadFastFoodRoom } from "@/lib/draw-the-fast-food/store";
import { loadDrawRoom as loadMythRoom } from "@/lib/draw-the-myth/store";
import { loadDrawRoom as loadGeographyRoom } from "@/lib/draw-the-geography/store";
import { loadDrawRoom as loadWeaponRoom } from "@/lib/draw-the-weapon/store";
import { loadDrawRoom as loadLandmarkRoom } from "@/lib/draw-the-landmark/store";
import { loadDrawRoom as loadContinentRoom } from "@/lib/draw-the-continent/store";
import { loadDrawRoom as loadCountryRoom } from "@/lib/draw-the-country/store";
import { loadDrawRoom } from "@/lib/draw-the-organ/store";
import { loadGameRoom } from "@/lib/name-that-game/store";
import { loadMovieRoom } from "@/lib/name-that-movie/store";
import { loadMovieRoom as loadStarRoom } from "@/lib/name-that-star/store";
import { loadShowRoom } from "@/lib/name-that-show/store";
import { loadTuneRoom } from "@/lib/name-that-tune/store";
import { loadShelterRoom } from "@/lib/build-a-shelter/store";
import { loadBodyPartsRoom } from "@/lib/position-body-parts/store";
import { loadReproductiveRoom } from "@/lib/reproductive-system/store";
import { ROOM_DIRECTORIES } from "@/lib/room-directory";

export const dynamic = "force-dynamic";

type Params = { params: { code: string } };

const LOADERS = {
  funquiz: loadRoom,
  "build-a-shelter": loadShelterRoom,
  "position-body-parts": loadBodyPartsRoom,
  "reproductive-system": loadReproductiveRoom,
  movie: loadMovieRoom,
  star: loadStarRoom,
  tune: loadTuneRoom,
  show: loadShowRoom,
  game: loadGameRoom,
  organ: loadDrawRoom,
  animal: loadAnimalRoom,
  country: loadCountryRoom,
  continent: loadContinentRoom,
  appliance: loadApplianceRoom,
  instrument: loadInstrumentRoom,
  landmark: loadLandmarkRoom,
  flower: loadFlowerRoom,
  weapon: loadWeaponRoom,
  geography: loadGeographyRoom,
  myth: loadMythRoom,
  fastfood: loadFastFoodRoom,
} as const;

export async function GET(_request: Request, { params }: Params) {
  const code = normalizeRoomCode(params.code ?? "");
  if (!isValidRoomCode(code)) {
    return NextResponse.json({ error: "Room code must be 6 letters or numbers." }, { status: 400 });
  }
  for (const entry of ROOM_DIRECTORIES) {
    try {
      const room = await LOADERS[entry.id](code);
      if (room) {
        return NextResponse.json(
          { id: entry.id, path: entry.path, nameKey: entry.nameKey },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
    } catch {
      /* Try the next game. A missing store should not hide a room that exists elsewhere. */
    }
  }
  return NextResponse.json(
    { error: "Room not found. Check the code with your friend, or ask them to create a new room." },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
}
