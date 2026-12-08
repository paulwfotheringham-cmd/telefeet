import { NextResponse } from "next/server";
import { handleStoreError } from "@/lib/funquiz/api";
import {
  GAME_MODE_PLAY_TOGETHER,
  GAME_MODE_SINGLE,
  GAME_MODE_PARALLEL_MILLIONAIRE,
  GAME_MODE_SHARED_MILLIONAIRE,
  GAME_MODE_TAKE_TURNS,
  GAME_MODE_CATCHPHRASE,
  GAME_MODE_BLOCKBUSTERS,
  GAME_MODE_TEXAS_HOLDEM,
  QUESTIONS_PER_GAME,
  isQuestionCount,
} from "@/lib/funquiz/constants";
import { isQuizCategoryId } from "@/lib/funquiz/categories";
import { isQuizDifficulty } from "@/lib/funquiz/difficulties";
import type { GameMode } from "@/lib/funquiz/types";
import { createRoom, generateRoomCode, startGame, toClientState } from "@/lib/funquiz/game-logic";
import { loadRoom, persistNewRoom } from "@/lib/funquiz/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      playerId?: string;
      playerName?: string;
      gameMode?: string;
      quizCategory?: string;
      quizDifficulty?: string;
      questionCount?: number;
      /** Skip lobby and deal immediately (solo Hold'em). */
      autoStart?: boolean;
    };
    const playerId = body.playerId?.trim();
    const playerName = body.playerName?.trim();
    const gameModeRaw = body.gameMode?.trim();
    if (!playerId || !playerName) {
      return NextResponse.json({ error: "playerId and playerName required" }, { status: 400 });
    }
    let gameMode: GameMode = GAME_MODE_PLAY_TOGETHER;
    if (gameModeRaw) {
      if (
        gameModeRaw !== GAME_MODE_TAKE_TURNS &&
        gameModeRaw !== GAME_MODE_PLAY_TOGETHER &&
        gameModeRaw !== GAME_MODE_SINGLE &&
        gameModeRaw !== GAME_MODE_SHARED_MILLIONAIRE &&
        gameModeRaw !== GAME_MODE_PARALLEL_MILLIONAIRE &&
        gameModeRaw !== GAME_MODE_TEXAS_HOLDEM &&
        gameModeRaw !== GAME_MODE_CATCHPHRASE &&
        gameModeRaw !== GAME_MODE_BLOCKBUSTERS
      ) {
        return NextResponse.json({ error: "Invalid gameMode" }, { status: 400 });
      }
      gameMode = gameModeRaw;
    }
    const quizCategoryRaw = body.quizCategory?.trim();
    const quizDifficultyRaw = body.quizDifficulty?.trim();
    if (gameMode !== GAME_MODE_TEXAS_HOLDEM && gameMode !== GAME_MODE_CATCHPHRASE) {
      if (!quizCategoryRaw || !isQuizCategoryId(quizCategoryRaw)) {
        return NextResponse.json({ error: "quizCategory required" }, { status: 400 });
      }
      if (!quizDifficultyRaw || !isQuizDifficulty(quizDifficultyRaw)) {
        return NextResponse.json({ error: "quizDifficulty required" }, { status: 400 });
      }
    }
    const quizCategoryId =
      quizCategoryRaw && isQuizCategoryId(quizCategoryRaw)
        ? quizCategoryRaw
        : ("general_knowledge" as const);
    const quizDifficultyFinal =
      quizDifficultyRaw && isQuizDifficulty(quizDifficultyRaw)
        ? quizDifficultyRaw
        : ("intermediate" as const);

    let code = generateRoomCode();
    for (let attempt = 0; attempt < 8; attempt++) {
      const existing = await loadRoom(code);
      if (!existing) break;
      code = generateRoomCode();
    }

    const questionCount = isQuestionCount(body.questionCount) ? body.questionCount : QUESTIONS_PER_GAME;
    let room = createRoom(
      playerId,
      playerName,
      code,
      gameMode,
      quizCategoryId,
      quizDifficultyFinal,
      questionCount,
    );
    // Solo Hold'em: seat AI and deal the first hand in the same create call.
    if (body.autoStart === true && gameMode === GAME_MODE_TEXAS_HOLDEM) {
      room = startGame(room, playerId, { allowSoloHoldem: true });
    }
    await persistNewRoom(room);
    return NextResponse.json({ state: toClientState(room, playerId) });
  } catch (err) {
    return handleStoreError(err);
  }
}
