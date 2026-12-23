import { NextResponse } from "next/server";

import { isValidRoomCode, normalizeRoomCode } from "@/lib/funquiz/room-code";
import {
  BodyPartsStoreConflictError,
  BodyPartsStoreUnavailableError,
} from "@/lib/position-body-parts/store";

export class BodyPartsApiError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "BodyPartsApiError";
  }
}

export function bodyText(body: Record<string, unknown>, key: string, maxLength: number) {
  return typeof body[key] === "string" ? body[key].trim().slice(0, maxLength) : "";
}

export function parseBodyPartsCode(value: string) {
  const code = normalizeRoomCode(value);
  if (!isValidRoomCode(code)) throw new BodyPartsApiError("Enter a valid six-character room code.");
  return code;
}

export async function readBodyJson(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new BodyPartsApiError("A valid JSON request body is required.");
  }
}

export function bodyPartsErrorResponse(error: unknown) {
  if (error instanceof BodyPartsApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof BodyPartsStoreConflictError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  if (error instanceof BodyPartsStoreUnavailableError) {
    return NextResponse.json(
      { error: "Body-part rooms are temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "The room could not be updated." },
    { status: 400 },
  );
}
