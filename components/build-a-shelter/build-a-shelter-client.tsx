"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { ShareRoomCode } from "@/components/funquiz/share-room-code";
import { ShelterPiece } from "@/components/build-a-shelter/shelter-piece";
import { ShelterWorkspace } from "@/components/build-a-shelter/shelter-workspace";
import { RaftWorkspace } from "@/components/build-a-shelter/raft-workspace";
import {
  ShelterScene,
  summarizeShelterPlacements,
} from "@/components/build-a-shelter/shelter-scene";
import { useMatchScore } from "@/lib/funquiz/use-match-score";
import {
  SHELTER_STAGES,
  SHELTER_STAGE_COUNT,
  type BuildMode,
  type ShelterItemId,
} from "@/lib/build-a-shelter/data";
import {
  MAX_SHELTER_PLAYERS,
  type ShelterClientState,
} from "@/lib/build-a-shelter/room";
import type { ShelterJudgeResult, ShelterPlacement } from "@/lib/build-a-shelter/judge";

type Screen = "home" | "lobby" | "build" | "results";

const PLAYER_ID_KEY = "build-a-shelter-player-id";
const PLAYER_NAME_KEY = "build-a-shelter-player-name";

function playerIdFromBrowser() {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

function modeLabel(mode: BuildMode) {
  return mode === "raft" ? "Raft" : "Shelter";
}

async function responseState(response: Response) {
  const body = (await response.json().catch(() => ({}))) as {
    state?: ShelterClientState;
    error?: string;
  };
  if (!response.ok || !body.state) {
    throw new Error(body.error || "The room could not be updated.");
  }
  return body.state;
}

function scoreTint(score: number) {
  if (score >= 80) return "text-emerald-200";
  if (score >= 55) return "text-amber-200";
  return "text-orange-200";
}

function PlayerStrip({ state, playerId }: { state: ShelterClientState; playerId: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {state.players.map((player, index) => (
        <div
          key={player.id}
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
            player.id === playerId
              ? "border-cyan-200/50 bg-cyan-300/10 text-cyan-50"
              : "border-white/10 bg-slate-950/45 text-slate-200"
          }`}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white/10 font-bold">
            {player.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="max-w-28 truncate">
            {player.name}
            {player.id === playerId ? " · you" : ""}
          </span>
          <span className="font-mono text-slate-400">{player.totalScore}</span>
          {state.phase === "build" ? (
            <span className={player.submitted ? "text-emerald-300" : "text-slate-400"}>
              {state.mode === "shelter"
                ? player.submitted
                  ? "Locked"
                  : `Stage ${Math.min(player.stageIndex + 1, SHELTER_STAGE_COUNT)}/${SHELTER_STAGE_COUNT}`
                : player.submitted
                  ? "Ready"
                  : "Building"}
            </span>
          ) : null}
          {index === 0 ? <span className="text-amber-200/80">Host</span> : null}
        </div>
      ))}
    </div>
  );
}

function ResultShelter({
  name,
  placements,
  result,
  winner,
}: {
  name: string;
  placements: ShelterPlacement[];
  result: ShelterJudgeResult | null;
  winner: boolean;
}) {
  const isShelter = result?.mode !== "raft";
  return (
    <article
      className={`overflow-hidden rounded-2xl border ${
        winner
          ? "border-amber-300/50 bg-amber-300/[0.07]"
          : "border-white/10 bg-slate-950/60"
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 font-bold text-white">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="font-semibold text-white">{name}</span>
          {winner ? (
            <span className="rounded-full bg-amber-300/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100">
              Winner
            </span>
          ) : null}
        </div>
        <span className={`text-2xl font-black tabular-nums ${scoreTint(result?.score ?? 0)}`}>
          {result?.score ?? 0}
        </span>
      </div>

      {isShelter ? (
        <ShelterScene
          summary={summarizeShelterPlacements(placements)}
          className="aspect-[16/10] w-full"
          label={`${name}'s final shelter`}
        />
      ) : (
        <div
          className="relative aspect-[16/10] overflow-hidden bg-cover bg-center"
          style={{ backgroundImage: "url('/build-a-shelter/raft-board.svg')" }}
        >
          {placements.map((placement) => (
            <div
              key={placement.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${placement.x}%`,
                top: `${placement.y}%`,
                width: "13%",
                transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
              }}
            >
              <ShelterPiece
                kind={placement.itemId}
                className="h-auto w-full drop-shadow-[0_8px_7px_rgba(0,0,0,.4)]"
              />
            </div>
          ))}
        </div>
      )}

      {result ? (
        <div className="space-y-3 px-4 py-4">
          <p className="text-xs leading-relaxed text-slate-300">{result.winnerReason}</p>
          <div className="grid grid-cols-2 gap-2">
            {result.criteria.map((criterion) => (
              <div key={criterion.id} className="rounded-lg bg-white/[0.06] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {criterion.label}
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  {criterion.score}/{criterion.max}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {result.bonuses.map((bonus) => (
              <span
                key={bonus.id}
                className={`rounded-full border px-2 py-1 text-[10px] ${
                  bonus.earned
                    ? "border-emerald-300/35 bg-emerald-300/10 text-emerald-100"
                    : "border-white/10 bg-white/[0.03] text-slate-500"
                }`}
              >
                {bonus.earned ? "✓ " : ""}
                {bonus.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

type SaveQueue = {
  running: boolean;
  pending: ShelterPlacement[] | null;
  waiters: Array<{ resolve: () => void; reject: (error: unknown) => void }>;
};

export function BuildAShelterClient() {
  const [playerId, setPlayerId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [selectedMode, setSelectedMode] = useState<BuildMode>("shelter");
  const [screen, setScreen] = useState<Screen>("home");
  const [joinCode, setJoinCode] = useState("");
  const [roomState, setRoomState] = useState<ShelterClientState | null>(null);
  const [browserReady, setBrowserReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const autoJoinCodeRef = useRef<string | null>(null);
  const latestStateRef = useRef<ShelterClientState | null>(null);
  const clockOffsetRef = useRef(0);
  const saveQueueRef = useRef<SaveQueue>({ running: false, pending: null, waiters: [] });

  useEffect(() => {
    const id = playerIdFromBrowser();
    setPlayerId(id);
    setPlayerName(
      localStorage.getItem(PLAYER_NAME_KEY) ??
        localStorage.getItem("funquiz-player-name") ??
        "Player",
    );
    const params = new URLSearchParams(window.location.search);
    const incomingRoom = params.get("room") ?? "";
    const incomingJoin = params.get("join") ?? "";
    if (incomingRoom) {
      setJoinCode(
        incomingRoom.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase(),
      );
    }
    if (incomingJoin) {
      const code = incomingJoin.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
      setJoinCode(code);
      autoJoinCodeRef.current = code;
    }
    setBrowserReady(true);
  }, []);

  const applyState = useCallback((next: ShelterClientState) => {
    latestStateRef.current = next;
    clockOffsetRef.current = next.serverNow - Date.now();
    setRoomState(next);
  }, []);

  const code = roomState?.code ?? "";
  const phase = roomState?.phase;
  const isHost = Boolean(roomState && roomState.hostId === playerId);

  useEffect(() => {
    if (!roomState) return;
    setScreen(
      roomState.phase === "build"
        ? "build"
        : roomState.phase === "finished"
          ? "results"
          : "lobby",
    );
  }, [roomState?.phase, roomState]);

  const poll = useCallback(async () => {
    const state = latestStateRef.current;
    const queue = saveQueueRef.current;
    if (!state?.code || !playerId || queue.running || queue.pending) return;
    try {
      const response = await fetch(
        `/api/build-a-shelter/room/${encodeURIComponent(state.code)}?playerId=${encodeURIComponent(playerId)}`,
        { cache: "no-store" },
      );
      const body = (await response.json().catch(() => ({}))) as {
        state?: ShelterClientState;
        error?: string;
      };
      if (!response.ok || !body.state) {
        throw new Error(body.error || "Could not refresh the room.");
      }
      // A save started while the poll was in flight: discard the stale poll.
      if (queue.running || queue.pending) return;
      applyState(body.state);
    } catch (pollError) {
      setError(
        pollError instanceof Error ? pollError.message : "Could not refresh the room.",
      );
    }
  }, [applyState, playerId]);

  useEffect(() => {
    if (!code || !playerId) return;
    const delay = phase === "build" ? 900 : 2500;
    const timer = window.setInterval(() => void poll(), delay);
    return () => window.clearInterval(timer);
  }, [code, phase, playerId, poll]);

  const tickerActive = Boolean(roomState);
  useEffect(() => {
    if (!tickerActive) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [tickerActive]);

  const drainSaveQueue = useCallback(async () => {
    const queue = saveQueueRef.current;
    if (queue.running) return;
    queue.running = true;
    try {
      while (queue.pending) {
        const batch = queue.pending;
        queue.pending = null;
        const state = latestStateRef.current;
        if (!state) break;
        const response = await fetch(
          `/api/build-a-shelter/room/${encodeURIComponent(state.code)}/build`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ playerId, placements: batch }),
          },
        );
        const body = (await response.json().catch(() => ({}))) as {
          state?: ShelterClientState;
          error?: string;
        };
        if (!response.ok || !body.state) {
          throw new Error(body.error || "Could not save your build.");
        }
        // Only replace the optimistic draft when no newer save is waiting.
        if (!queue.pending) applyState(body.state);
      }
      const waiters = queue.waiters.splice(0);
      for (const waiter of waiters) waiter.resolve();
    } catch (saveError) {
      queue.pending = null;
      setError(saveError instanceof Error ? saveError.message : "Could not save your build.");
      const waiters = queue.waiters.splice(0);
      for (const waiter of waiters) waiter.reject(saveError);
      void poll();
    } finally {
      queue.running = false;
    }
  }, [applyState, playerId, poll]);

  const queueSave = useCallback(
    (placements: ShelterPlacement[]) => {
      const state = latestStateRef.current;
      if (!state || state.phase !== "build" || state.you.submitted) return;
      const optimistic: ShelterClientState = {
        ...state,
        you: { ...state.you, placements },
      };
      latestStateRef.current = optimistic;
      setRoomState(optimistic);
      const queue = saveQueueRef.current;
      queue.pending = placements;
      if (!queue.running) void drainSaveQueue();
    },
    [drainSaveQueue],
  );

  const waitForSaves = useCallback(() => {
    const queue = saveQueueRef.current;
    if (!queue.running && !queue.pending) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      queue.waiters.push({ resolve, reject });
    });
  }, []);

  const commitStage = useCallback(
    async (placements: ShelterPlacement[]) => {
      await waitForSaves();
      const state = latestStateRef.current;
      if (!state) throw new Error("Room not found.");
      const response = await fetch(
        `/api/build-a-shelter/room/${encodeURIComponent(state.code)}/commit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId,
            placements: state.you.placements.length ? state.you.placements : placements,
          }),
        },
      );
      try {
        const next = await responseState(response);
        applyState(next);
        return next;
      } catch (commitError) {
        setError(
          commitError instanceof Error ? commitError.message : "Could not commit this stage.",
        );
        void poll();
        throw commitError;
      }
    },
    [applyState, playerId, poll, waitForSaves],
  );

  useMatchScore({
    game: roomState ? `Castaway Builder · ${modeLabel(roomState.mode)}` : "Castaway Builder",
    roomCode: roomState?.code,
    phase: roomState?.phase,
    score: roomState?.you.result?.score,
    won: Boolean(roomState && roomState.winnerIds.includes(playerId)),
  });

  const sendState = useCallback(
    async (path: string, payload: Record<string, unknown>) => {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const next = await responseState(response);
      applyState(next);
      return next;
    },
    [applyState],
  );

  async function createRoom(solo = false) {
    if (!playerId) return;
    const name = playerName.trim().slice(0, 24);
    if (!name) {
      setError("Enter your name first.");
      return;
    }
    setBusy(true);
    setError("");
    localStorage.setItem(PLAYER_NAME_KEY, name);
    try {
      const state = await sendState("/api/build-a-shelter/room", {
        playerId,
        playerName: name,
        mode: selectedMode,
      });
      setJoinCode(state.code);
      window.history.replaceState(
        null,
        "",
        `/funquiz?game=castaway-builder&room=${state.code}`,
      );
      if (solo) {
        await sendState(`/api/build-a-shelter/room/${state.code}/start`, { playerId });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create a room.");
    } finally {
      setBusy(false);
    }
  }

  const joinRoom = useCallback(
    async (requestedCode?: string) => {
      const name = playerName.trim().slice(0, 24);
      const normalized = (requestedCode ?? joinCode)
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(0, 6)
        .toUpperCase();
      if (!name || normalized.length !== 6) {
        setError(
          !name ? "Enter your name first." : "Enter a six-character room code.",
        );
        return;
      }
      setBusy(true);
      setError("");
      localStorage.setItem(PLAYER_NAME_KEY, name);
      try {
        const state = await sendState("/api/build-a-shelter/room/join", {
          playerId,
          playerName: name,
          code: normalized,
        });
        setSelectedMode(state.mode);
        setJoinCode(state.code);
        window.history.replaceState(
          null,
          "",
          `/funquiz?game=castaway-builder&room=${state.code}`,
        );
      } catch (requestError) {
        setError(
          requestError instanceof Error ? requestError.message : "Could not join this room.",
        );
      } finally {
        setBusy(false);
      }
    },
    [joinCode, playerId, playerName, sendState],
  );

  useEffect(() => {
    const code = autoJoinCodeRef.current;
    if (!browserReady || !playerId || !code || busy || roomState) return;
    autoJoinCodeRef.current = null;
    void joinRoom(code);
  }, [browserReady, busy, joinRoom, playerId, roomState]);

  async function submitRaft() {
    setBusy(true);
    setError("");
    try {
      await waitForSaves();
      const state = latestStateRef.current;
      if (!state) return;
      await sendState(`/api/build-a-shelter/room/${state.code}/submit`, { playerId });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not submit your raft.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function playAgain(mode: BuildMode = roomState?.mode ?? "shelter") {
    if (!roomState) return;
    setBusy(true);
    setError("");
    try {
      const state = await sendState(`/api/build-a-shelter/room/${roomState.code}/new-game`, {
        playerId,
        mode,
      });
      setSelectedMode(state.mode);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not prepare another round.",
      );
    } finally {
      setBusy(false);
    }
  }

  function leaveRoom() {
    latestStateRef.current = null;
    setRoomState(null);
    setScreen("home");
    setJoinCode("");
    window.history.replaceState(null, "", "/funquiz?game=castaway-builder");
  }

  const remainingMs = roomState?.buildDeadlineAt
    ? Math.max(0, roomState.buildDeadlineAt - now)
    : 0;
  const remainingLabel = `${Math.floor(remainingMs / 60_000)}:${String(
    Math.floor((remainingMs % 60_000) / 1000),
  ).padStart(2, "0")}`;
  const serverNow = now + clockOffsetRef.current;

  return (
    <main className="min-h-[100dvh] bg-[#071b25] text-white">
      <div className="mx-auto max-w-[1560px] px-3 py-4 sm:px-6 sm:py-6">
        <header className="mb-5 flex items-center justify-between gap-4">
          <Link
            href="/funquiz"
            className="flex items-center gap-3 text-sm text-cyan-50 hover:text-white"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-100/20 bg-cyan-100/10 text-xl">
              🏝
            </span>
            <span>
              <strong className="block text-base">Castaway Builder</strong>
              <small className="text-cyan-100/60">
                Games311 · blueprint it, build it, survive
              </small>
            </span>
          </Link>
          <Link
            href="/funquiz"
            className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            All games
          </Link>
        </header>

        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-300/25 bg-rose-950/50 px-4 py-3 text-sm text-rose-100"
          >
            {error}
          </div>
        ) : null}

        {!roomState || screen === "home" ? (
          <section className="overflow-hidden rounded-[28px] border border-white/10 bg-[#0b202b] shadow-[0_30px_90px_rgba(0,0,0,.4)]">
            <div className="grid lg:grid-cols-[1.05fr_.95fr]">
              <div className="flex flex-col justify-center p-6 sm:p-10">
                <p className="text-xs font-bold uppercase tracking-[.24em] text-cyan-200">
                  A Games311 build-off
                </p>
                <h1 className="mt-3 max-w-xl text-4xl font-black tracking-tight sm:text-6xl">
                  Blueprint it.
                  <br />
                  <span className="text-amber-200">Watch it rise.</span>
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                  In Shelter mode, choose what each pole is for, snap it onto the
                  blueprint and commit a stage. Your castaway builds it piece by piece
                  while your rival works in private — until the 2-second scout flash
                  every minute.
                </p>
                <div className="mt-5 grid gap-2 text-[11px] text-slate-300 sm:grid-cols-3">
                  <span className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                    📐 Staged schematic
                  </span>
                  <span className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                    🔨 Castaway build animations
                  </span>
                  <span className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                    👁 2s rival flash every 60s
                  </span>
                </div>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {(["shelter", "raft"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelectedMode(mode)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selectedMode === mode
                          ? "border-cyan-200/60 bg-cyan-200/10 ring-2 ring-cyan-200/20"
                          : "border-white/10 bg-black/20 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="text-xs font-bold uppercase tracking-widest text-cyan-100/70">
                        Build mode
                      </span>
                      <strong className="mt-1 block text-lg">
                        {mode === "shelter" ? "Shelter" : "Raft"}
                      </strong>
                      <span className="mt-1 block text-xs text-slate-400">
                        {mode === "shelter"
                          ? "Blueprint stages, roles and build animations"
                          : "Classic free-form raft challenge"}
                      </span>
                    </button>
                  ))}
                </div>
                <label className="mt-5 block text-xs font-semibold text-slate-300">
                  Your player name
                  <input
                    value={playerName}
                    maxLength={24}
                    onChange={(event) => setPlayerName(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-cyan-200/70 sm:max-w-sm"
                    placeholder="Enter your name"
                  />
                </label>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy || !playerId}
                    onClick={() => void createRoom(false)}
                    className="rounded-xl bg-cyan-200 px-5 py-3 text-sm font-extrabold text-[#07313b] shadow-lg shadow-cyan-950/30 transition hover:bg-cyan-100 disabled:opacity-50"
                  >
                    {busy ? "Creating…" : "Create a room"}
                  </button>
                  <button
                    type="button"
                    disabled={busy || !playerId}
                    onClick={() => void createRoom(true)}
                    className="rounded-xl border border-white/20 bg-white/[0.05] px-5 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50"
                  >
                    Solo practice
                  </button>
                </div>
                <div className="mt-6 flex w-full max-w-sm gap-2">
                  <input
                    value={joinCode}
                    onChange={(event) =>
                      setJoinCode(
                        event.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, "")
                          .slice(0, 6),
                      )
                    }
                    maxLength={6}
                    placeholder="Room code"
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/70 px-4 py-3 font-mono tracking-widest text-white outline-none focus:border-amber-200/70"
                  />
                  <button
                    type="button"
                    disabled={busy || !playerId}
                    onClick={() => void joinRoom()}
                    className="rounded-xl border border-amber-200/40 px-4 py-3 text-sm font-bold text-amber-100 hover:bg-amber-200/10 disabled:opacity-50"
                  >
                    Join
                  </button>
                </div>
                <p className="mt-3 text-[11px] leading-5 text-slate-500">
                  Same prompt and material kit for every player. Local rules judge every
                  build. Builds stay private until the reveal.
                </p>
              </div>
              <div
                className="min-h-[280px] bg-cover bg-center lg:min-h-[660px]"
                style={{ backgroundImage: "url('/build-a-shelter/island-board.svg')" }}
              >
                <div className="flex h-full min-h-[280px] items-end p-5 sm:p-8 lg:min-h-[660px]">
                  <div className="rounded-2xl border border-white/20 bg-[#062333]/70 px-4 py-3 shadow-xl backdrop-blur-md">
                    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-100/70">
                      Shelter kit
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">
                      35 pieces · 5 blueprint stages
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {roomState && screen === "lobby" ? (
          <section className="mx-auto max-w-3xl rounded-[28px] border border-white/10 bg-[#0b202b]/95 p-5 shadow-2xl sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.22em] text-cyan-200">
                  Waiting area · Round {roomState.round}
                </p>
                <h1 className="mt-2 text-3xl font-black">
                  {modeLabel(roomState.mode)} build-off
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                  {roomState.challenge.brief}
                </p>
              </div>
              <button
                onClick={leaveRoom}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
              >
                Leave room
              </button>
            </div>
            <ShareRoomCode
              code={roomState.code}
              joinPath="/funquiz?game=castaway-builder"
              codeClassName="text-cyan-100"
              buttonClassName="border-cyan-200/40 text-cyan-100"
            />
            <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Players · {roomState.players.length}/{MAX_SHELTER_PLAYERS}
              </p>
              <PlayerStrip state={roomState} playerId={playerId} />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                {roomState.mode === "shelter"
                  ? "The build starts automatically as soon as player two joins. Build privately for 5 minutes with a 2-second scout flash every 60 seconds."
                  : "The build starts automatically as soon as player two joins. Then you both get 5 minutes to build."}
              </p>
              {isHost ? (
                <span className="rounded-full border border-amber-200/20 bg-amber-200/[0.05] px-3 py-2 text-xs text-amber-100">
                  Share the code to begin
                </span>
              ) : (
                <span className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-400">
                  Waiting for player two
                </span>
              )}
            </div>
          </section>
        ) : null}

        {roomState && screen === "build" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b202b] px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-cyan-200">
                  Round {roomState.round} · {modeLabel(roomState.mode)} mode
                </p>
                <h1 className="mt-1 text-xl font-black sm:text-2xl">
                  {roomState.challenge.title}
                </h1>
              </div>
              <div
                className={`rounded-xl border px-4 py-2 text-center ${
                  remainingMs < 20_000
                    ? "border-rose-300/40 bg-rose-500/10"
                    : "border-white/10 bg-black/20"
                }`}
              >
                <span className="block text-[9px] uppercase tracking-[.18em] text-slate-400">
                  Time left
                </span>
                <strong className="font-mono text-xl tabular-nums">{remainingLabel}</strong>
              </div>
              <PlayerStrip state={roomState} playerId={playerId} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-white/10 bg-[#0b202b]/70 px-4 py-2.5 text-[11px] text-slate-300">
              <span className="max-w-2xl text-slate-400">{roomState.challenge.brief}</span>
              {roomState.mode === "shelter" ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    Bonus
                  </span>
                  {roomState.challenge.bonuses.map((bonus) => (
                    <span
                      key={bonus.id}
                      className={`rounded-full border px-2 py-1 text-[10px] ${
                        roomState.you.result?.bonuses.find((item) => item.id === bonus.id)
                          ?.earned
                          ? "border-emerald-300/35 bg-emerald-300/10 text-emerald-100"
                          : "border-white/10 bg-white/[0.04] text-slate-300"
                      }`}
                    >
                      {bonus.label}{" "}
                      <span className="font-mono text-amber-100/75">+{bonus.points}</span>
                    </span>
                  ))}
                </span>
              ) : null}
              <span className="ml-auto text-slate-500">
                {roomState.mode === "shelter"
                  ? `${SHELTER_STAGES.length} stages · private build · 60s flash`
                  : "Free-form raft build"}
              </span>
            </div>

            {roomState.mode === "shelter" ? (
              <ShelterWorkspace
                state={roomState}
                playerId={playerId}
                serverNow={serverNow}
                busy={busy}
                onSave={queueSave}
                onCommit={commitStage}
              />
            ) : (
              <RaftWorkspace
                state={roomState}
                serverNow={serverNow}
                busy={busy}
                onSave={queueSave}
                onSubmit={submitRaft}
              />
            )}
          </section>
        ) : null}

        {roomState && screen === "results" ? (
          <section className="space-y-5">
            <header className="rounded-2xl border border-white/10 bg-[#0b202b] p-5 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.22em] text-amber-200">
                  Build reveal · Round {roomState.round}
                </p>
                <h1 className="mt-1 text-3xl font-black">
                  The {modeLabel(roomState.mode).toLowerCase()} is judged.
                </h1>
                <p className="mt-2 text-sm text-slate-300">
                  {roomState.challenge.title} · Room {roomState.code}
                </p>
              </div>
              {isHost ? (
                <div className="mt-4 flex flex-wrap gap-2 sm:mt-0">
                  <button
                    disabled={busy}
                    onClick={() => void playAgain()}
                    className="rounded-xl bg-cyan-200 px-5 py-3 text-sm font-extrabold text-[#07313b] hover:bg-cyan-100 disabled:opacity-50"
                  >
                    Next challenge
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void playAgain(roomState.mode === "shelter" ? "raft" : "shelter")
                    }
                    className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50"
                  >
                    Switch to{" "}
                    {modeLabel(roomState.mode === "shelter" ? "raft" : "shelter")}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-400 sm:mt-0">
                  Waiting for the host to set up another round.
                </p>
              )}
            </header>
            <div className="grid gap-4 md:grid-cols-2">
              {(roomState.builds ?? []).map((build) => (
                <ResultShelter
                  key={build.id}
                  name={build.name}
                  placements={build.placements}
                  result={build.result}
                  winner={roomState.winnerIds.includes(build.id)}
                />
              ))}
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0b202b] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Room standings
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <PlayerStrip state={roomState} playerId={playerId} />
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export type { ShelterItemId };
