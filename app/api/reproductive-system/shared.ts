import { NextResponse } from "next/server";

import { isValidRoomCode, normalizeRoomCode } from "@/lib/funquiz/room-code";
import {
  ReproductiveStoreConflictError,
  ReproductiveStoreUnavailableError,
} from "@/lib/reproductive-system/store";

export class ReproductiveApiError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "ReproductiveApiError";
  }
}

export function bodyText(body: Record<string, unknown>, key: string, maxLength: number) {
  return typeof body[key] === "string" ? body[key].trim().slice(0, maxLength) : "";
}

export function parseReproductiveCode(value: string) {
  const code = normalizeRoomCode(value);
  if (!isValidRoomCode(code)) throw new ReproductiveApiError("Enter a valid six-character room code.");
  return code;
}

export async function readBodyJson(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ReproductiveApiError("A valid JSON request body is required.");
  }
}

export function reproductiveErrorResponse(error: unknown) {
  if (error instanceof ReproductiveApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ReproductiveStoreConflictError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  if (error instanceof ReproductiveStoreUnavailableError) {
    return NextResponse.json(
      { error: "Reproductive rooms are temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "The room could not be updated." },
    { status: 400 },
  );
}
