import { NextResponse } from "next/server";

import { isValidRoomCode, normalizeRoomCode } from "@/lib/funquiz/room-code";
import { ShelterRoomConflictError, ShelterStoreUnavailableError } from "@/lib/build-a-shelter/store";

export class ShelterApiError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "ShelterApiError";
  }
}

export function bodyText(body: Record<string, unknown>, key: string, maxLength: number) {
  return typeof body[key] === "string" ? body[key].trim().slice(0, maxLength) : "";
}

export function parseShelterCode(value: string) {
  const code = normalizeRoomCode(value);
  if (!isValidRoomCode(code)) throw new ShelterApiError("Enter a valid six-character room code.");
  return code;
}

export function shelterErrorResponse(error: unknown) {
  if (error instanceof ShelterApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ShelterRoomConflictError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  if (error instanceof ShelterStoreUnavailableError) {
    return NextResponse.json(
      { error: "Shelter rooms are temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "The shelter room could not be updated." },
    { status: 400 },
  );
}

export async function readJsonBody(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ShelterApiError("A valid JSON request body is required.");
  }
}
