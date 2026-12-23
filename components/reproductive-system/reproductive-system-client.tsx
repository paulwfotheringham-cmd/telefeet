"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent } from "react";

import { ReproductivePartIcon } from "@/components/reproductive-system/reproductive-part-icon";
import { ShareRoomCode } from "@/components/funquiz/share-room-code";
import { useMatchScore } from "@/lib/funquiz/use-match-score";
import {
  PANEL_LABELS,
  REPRODUCTIVE_PARTS,
  REPRODUCTIVE_ROUNDS,
  panelImage,
  reproductivePart,
  reproductiveRoundTitle,
  type ReproductivePanel,
  type ReproductivePartId,
} from "@/lib/reproductive-system/data";
import type { ReproductiveJudgeResult, ReproductivePlacement } from "@/lib/reproductive-system/judge";
import type { ReproductiveClientState } from "@/lib/reproductive-system/room";

type Screen = "home" | "lobby" | "build" | "results";
type DragSource = { kind: "inventory" | "placement"; id: ReproductivePartId };

const PLAYER_ID_KEY = "reproductive-system-player-id";
const PLAYER_NAME_KEY = "reproductive-system-player-name";
const PANELS: readonly ReproductivePanel[] = ["male", "female"];

function playerIdFromBrowser() {
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-200";
  if (score >= 60) return "text-amber-200";
  return "text-orange-200";
}

function panelShort(panel: ReproductivePanel) {
  return panel === "male" ? "Male" : "Female";
}

function PlayerStrip({ state, playerId }: { state: ReproductiveClientState; playerId: string }) {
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
          <span className="max-w-28 truncate">{player.name}{player.id === playerId ? " · you" : ""}</span>
          <span className="font-mono text-slate-400">{player.totalScore}</span>
          {state.phase === "build" ? (
            <span className={player.submitted ? "text-emerald-300" : "text-slate-500"}>
              {player.submitted ? "Ready" : "Placing"}
            </span>
          ) : null}
          {index === 0 ? <span className="text-amber-200/80">Host</span> : null}
        </div>
      ))}
    </div>
  );
}

function ReproductivePreview({
  placements,
  result,
  showTargets = false,
}: {
  placements: ReproductivePlacement[];
  result: ReproductiveJudgeResult | null;
  showTargets?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {PANELS.map((panel) => {
        const panelPlacements = placements.filter((placement) => placement.panel === panel);
        return (
          <div
            key={panel}
            className="relative aspect-[5/7] overflow-hidden rounded-2xl border border-cyan-100/15 bg-[#0B2732] shadow-[0_18px_50px_rgba(0,0,0,.4)]"
          >
            <img
              src={panelImage(panel)}
              alt={PANEL_LABELS[panel]}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              draggable={false}
            />
            <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full border border-white/15 bg-slate-950/65 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-50">
              {panelShort(panel)}
            </span>
            {showTargets && result ? (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {result.parts.map((part) => {
                  if (part.target.panel !== panel) return null;
                  const placed = placements.find((item) => item.id === part.id);
                  return (
                    <g key={`target-${part.id}`}>
                      {placed && placed.panel === panel ? (
                        <line
                          x1={placed.x}
                          y1={placed.y}
                          x2={part.target.x}
                          y2={part.target.y}
                          stroke="#FFE08A"
                          strokeOpacity=".8"
                          strokeWidth=".35"
                          strokeDasharray="1 1"
                        />
                      ) : null}
                      <circle
                        cx={part.target.x}
                        cy={part.target.y}
                        r="1.8"
                        fill="#FFE08A"
                        fillOpacity=".15"
                        stroke="#FFE08A"
                        strokeWidth=".45"
                      />
                      <circle cx={part.target.x} cy={part.target.y} r=".45" fill="#FFF2C4" />
                    </g>
                  );
                })}
              </svg>
            ) : null}
            {panelPlacements.map((placement) => {
              const part = reproductivePart(placement.id);
              const partScore = result?.parts.find((entry) => entry.id === part.id)?.score;
              return (
                <div
                  key={placement.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${placement.x}%`, top: `${placement.y}%` }}
                  title={`${part.name} · ${PANEL_LABELS[panel]}`}
                >
                  <span className="block max-w-[120px] truncate whitespace-nowrap rounded-md border border-white/35 bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-lg">
                    {part.name}
                  </span>
                  {typeof partScore === "number" ? (
                    <span className={`absolute -right-2 -top-2 rounded-full border border-white/25 bg-slate-950 px-1.5 py-0.5 text-[9px] font-black ${scoreColor(partScore)}`}>
                      {partScore}%
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function ReproductiveSystemClient() {
  const [playerId, setPlayerId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [screen, setScreen] = useState<Screen>("home");
  const [joinCode, setJoinCode] = useState("");
  const [roomState, setRoomState] = useState<ReproductiveClientState | null>(null);
  const [browserReady, setBrowserReady] = useState(false);
  const [selectedPart, setSelectedPart] = useState<ReproductivePartId | null>(null);
  const [selectedPlacement, setSelectedPlacement] = useState<ReproductivePartId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const maleRef = useRef<HTMLDivElement>(null);
  const femaleRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSource | null>(null);
  const autoJoinCodeRef = useRef<string | null>(null);
  const roomStateRef = useRef<ReproductiveClientState | null>(null);
  const pendingBuildRef = useRef<ReproductivePlacement[] | null>(null);
  const buildRunningRef = useRef(false);
  const buildChainRef = useRef<Promise<void>>(Promise.resolve());
  const actionVersionRef = useRef(0);
  const postInFlightRef = useRef(0);
  const pollSeqRef = useRef(0);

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
    if (incomingRoom) setJoinCode(incomingRoom.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase());
    if (incomingJoin) {
      const code = incomingJoin.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
      setJoinCode(code);
      autoJoinCodeRef.current = code;
    }
    setBrowserReady(true);
  }, []);

  const usedParts = useMemo(
    () => new Set(roomState?.you.placements.map((placement) => placement.id) ?? []),
    [roomState?.you.placements],
  );
  const roundParts = useMemo(
    () => roomState?.partIds.map((id) => reproductivePart(id)) ?? [],
    [roomState?.partIds],
  );
  const isHost = Boolean(roomState && roomState.hostId === playerId);

  const applyRoomState = useCallback((state: ReproductiveClientState) => {
    roomStateRef.current = state;
    setRoomState(state);
    setScreen(state.phase === "build" ? "build" : state.phase === "finished" ? "results" : "lobby");
  }, []);

  const postState = useCallback(async (path: string, payload: Record<string, unknown>) => {
    actionVersionRef.current += 1;
    postInFlightRef.current += 1;
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({})) as {
        state?: ReproductiveClientState;
        error?: string;
      };
      if (!response.ok || !body.state) throw new Error(body.error || "The request could not be completed.");
      return body.state;
    } finally {
      postInFlightRef.current -= 1;
      actionVersionRef.current += 1;
    }
  }, []);

  const sendState = useCallback(async (path: string, payload: Record<string, unknown>) => {
    const state = await postState(path, payload);
    applyRoomState(state);
    return state;
  }, [applyRoomState, postState]);

  const fetchRoomState = useCallback(async (code: string) => {
    const response = await fetch(
      `/api/reproductive-system/room/${encodeURIComponent(code)}?playerId=${encodeURIComponent(playerId)}`,
      { cache: "no-store" },
    );
    const body = await response.json().catch(() => ({})) as {
      state?: ReproductiveClientState;
      error?: string;
    };
    if (!response.ok || !body.state) throw new Error(body.error || "Could not refresh the room.");
    return body.state;
  }, [playerId]);

  const poll = useCallback(async () => {
    const current = roomStateRef.current;
    if (!current?.code || !playerId) return;
    if (buildRunningRef.current || pendingBuildRef.current || postInFlightRef.current > 0) return;
    const versionAtStart = actionVersionRef.current;
    const seq = ++pollSeqRef.current;
    try {
      const state = await fetchRoomState(current.code);
      if (
        seq !== pollSeqRef.current ||
        actionVersionRef.current !== versionAtStart ||
        postInFlightRef.current > 0 ||
        buildRunningRef.current ||
        pendingBuildRef.current ||
        roomStateRef.current?.code !== current.code
      ) return;
      applyRoomState(state);
    } catch (pollError) {
      setError(pollError instanceof Error ? pollError.message : "Could not refresh the room.");
    }
  }, [applyRoomState, fetchRoomState, playerId]);

  useEffect(() => {
    if (!roomState?.code || !playerId) return;
    const delay = roomState.phase === "build" ? 900 : 2200;
    const timer = window.setInterval(() => void poll(), delay);
    return () => window.clearInterval(timer);
  }, [playerId, poll, roomState?.code, roomState?.phase]);

  useEffect(() => {
    if (screen !== "build") return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [screen]);

  const joinRoom = useCallback(async (requestedCode?: string) => {
    const name = playerName.trim().slice(0, 24);
    const normalized = (requestedCode ?? joinCode).replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
    if (!name || normalized.length !== 6) {
      setError(!name ? "Enter your name first." : "Enter a six-character room code.");
      return;
    }
    setBusy(true);
    setError("");
    localStorage.setItem(PLAYER_NAME_KEY, name);
    try {
      const state = await sendState("/api/reproductive-system/room/join", {
        playerId,
        playerName: name,
        code: normalized,
      });
      setJoinCode(state.code);
      window.history.replaceState(null, "", `/funquiz?game=reproductive-system&room=${state.code}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not join this room.");
    } finally {
      setBusy(false);
    }
  }, [joinCode, playerId, playerName, sendState]);

  useEffect(() => {
    const code = autoJoinCodeRef.current;
    if (!browserReady || !playerId || !code || busy || roomState) return;
    autoJoinCodeRef.current = null;
    void joinRoom(code);
  }, [browserReady, busy, joinRoom, playerId, roomState]);

  useMatchScore({
    game: "Reproductive Systems",
    roomCode: roomState?.code,
    phase: roomState?.phase,
    score: roomState?.you.result?.score,
    won: Boolean(roomState && roomState.winnerIds.includes(playerId)),
  });

  async function createRoom() {
    const name = playerName.trim().slice(0, 24);
    if (!playerId) return;
    if (!name) {
      setError("Enter your name first.");
      return;
    }
    setBusy(true);
    setError("");
    localStorage.setItem(PLAYER_NAME_KEY, name);
    try {
      const state = await sendState("/api/reproductive-system/room", {
        playerId,
        playerName: name,
      });
      setJoinCode(state.code);
      window.history.replaceState(null, "", `/funquiz?game=reproductive-system&room=${state.code}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create a room.");
    } finally {
      setBusy(false);
    }
  }

  function panelPoint(event: MouseEvent<HTMLDivElement> | DragEvent<HTMLDivElement>, panel: ReproductivePanel) {
    const rect = (panel === "male" ? maleRef.current : femaleRef.current)?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    const localX = (event.clientX - rect.left) / rect.width;
    const localY = (event.clientY - rect.top) / rect.height;
    return {
      x: Math.max(3, Math.min(97, Math.round(localX * 100))),
      y: Math.max(3, Math.min(97, Math.round(localY * 100))),
    };
  }

  function flushBuildQueue() {
    if (buildRunningRef.current || !pendingBuildRef.current) return;
    buildRunningRef.current = true;
    const run = (async () => {
      try {
        while (pendingBuildRef.current) {
          const placements = pendingBuildRef.current;
          pendingBuildRef.current = null;
          const current = roomStateRef.current;
          if (!current) break;
          try {
            const state = await postState(`/api/reproductive-system/room/${current.code}/build`, {
              playerId,
              placements,
            });
            if (roomStateRef.current?.code !== current.code) break;
            if (pendingBuildRef.current) {
              const latest = roomStateRef.current;
              applyRoomState({
                ...state,
                you: {
                  ...state.you,
                  placements: latest?.you.placements ?? state.you.placements,
                  submitted: latest?.you.submitted ?? state.you.submitted,
                },
              });
            } else {
              applyRoomState(state);
            }
          } catch (requestError) {
            pendingBuildRef.current = null;
            if (roomStateRef.current?.code === current.code) {
              setError(requestError instanceof Error ? requestError.message : "Could not save your placements.");
              try {
                const fresh = await fetchRoomState(current.code);
                if (roomStateRef.current?.code === current.code && !pendingBuildRef.current) {
                  applyRoomState(fresh);
                }
              } catch {
                /* Keep the save error visible. */
              }
            }
            break;
          }
        }
      } finally {
        buildRunningRef.current = false;
        if (pendingBuildRef.current) flushBuildQueue();
      }
    })();
    buildChainRef.current = run;
  }

  function queueBuildSave(current: ReproductiveClientState, placements: ReproductivePlacement[]) {
    actionVersionRef.current += 1;
    const optimistic: ReproductiveClientState = {
      ...current,
      you: { ...current.you, placements },
    };
    applyRoomState(optimistic);
    pendingBuildRef.current = placements;
    setError("");
    flushBuildQueue();
  }

  async function waitForBuildSaves() {
    while (buildRunningRef.current || pendingBuildRef.current) {
      await buildChainRef.current;
    }
  }

  function placePart(panel: ReproductivePanel, point: { x: number; y: number }) {
    const current = roomStateRef.current;
    if (!current || current.phase !== "build" || current.you.submitted) return;
    const source = dragRef.current;
    const moving = source?.kind === "placement" ? source.id : selectedPlacement;
    if (moving) {
      const placements = current.you.placements;
      const next = placements.some((placement) => placement.id === moving)
        ? placements.map((placement) => (
            placement.id === moving ? { ...placement, panel, x: point.x, y: point.y } : placement
          ))
        : placements;
      dragRef.current = null;
      setSelectedPlacement(null);
      setSelectedPart(null);
      queueBuildSave(current, next);
      return;
    }
    const partId = source?.kind === "inventory" ? source.id : selectedPart;
    if (!partId || current.you.placements.some((placement) => placement.id === partId)) return;
    dragRef.current = null;
    setSelectedPart(null);
    queueBuildSave(current, [...current.you.placements, { id: partId, panel, x: point.x, y: point.y }]);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, panel: ReproductivePanel) {
    event.preventDefault();
    if (dragRef.current) placePart(panel, panelPoint(event, panel));
  }

  function handlePanelClick(event: MouseEvent<HTMLDivElement>, panel: ReproductivePanel) {
    if ((event.target as HTMLElement).closest("[data-repro-placement]")) return;
    if (selectedPart || selectedPlacement || dragRef.current) placePart(panel, panelPoint(event, panel));
  }

  async function submitBuild() {
    if (!roomStateRef.current) return;
    setBusy(true);
    setError("");
    try {
      await waitForBuildSaves();
      const current = roomStateRef.current;
      if (!current) return;
      await sendState(`/api/reproductive-system/room/${current.code}/submit`, { playerId });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not submit your placements.");
    } finally {
      setBusy(false);
    }
  }

  async function playAgain() {
    const current = roomStateRef.current;
    if (!current) return;
    setBusy(true);
    setError("");
    try {
      await sendState(`/api/reproductive-system/room/${current.code}/new-game`, { playerId });
      setSelectedPart(null);
      setSelectedPlacement(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not start another round.");
    } finally {
      setBusy(false);
    }
  }

  function leaveRoom() {
    actionVersionRef.current += 1;
    pendingBuildRef.current = null;
    roomStateRef.current = null;
    setRoomState(null);
    setScreen("home");
    setSelectedPart(null);
    setSelectedPlacement(null);
  }

  const remainingMs = roomState?.buildDeadlineAt ? Math.max(0, roomState.buildDeadlineAt - now) : 0;
  const remainingLabel = `${Math.floor(remainingMs / 60_000)}:${String(Math.floor(remainingMs % 60_000 / 1000)).padStart(2, "0")}`;
  const selecting = Boolean(selectedPart || selectedPlacement);

  return (
    <main className="min-h-[100dvh] bg-[#071b25] text-white">
      <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6 sm:py-6">
        <header className="mb-5 flex items-center justify-between gap-4">
          <Link href="/funquiz" className="flex items-center gap-3 text-sm text-cyan-50 hover:text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-rose-100/20 bg-rose-100/10">
              <ReproductivePartIcon part="uterus" className="h-7 w-7 text-rose-200" />
            </span>
            <span>
              <strong className="block text-base">Reproductive Systems</strong>
              <small className="text-cyan-100/60">Games311 · male + female labelling challenge</small>
            </span>
          </Link>
          <Link href="/funquiz" className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">All games</Link>
        </header>

        {error ? (
          <div role="alert" className="mb-4 rounded-xl border border-rose-300/25 bg-rose-950/50 px-4 py-3 text-sm text-rose-100">{error}</div>
        ) : null}

        {!roomState || screen === "home" ? (
          <section className="overflow-hidden rounded-[28px] border border-white/10 bg-[#0b202b] shadow-[0_30px_90px_rgba(0,0,0,.4)]">
            <div className="grid lg:grid-cols-[1.05fr_.95fr]">
              <div className="flex flex-col justify-center p-6 sm:p-10">
                <p className="text-xs font-bold uppercase tracking-[.24em] text-cyan-200">A Games311 anatomy challenge</p>
                <h1 className="mt-3 max-w-xl text-4xl font-black tracking-tight sm:text-6xl">
                  Male or female?<br /><span className="text-rose-200">Label both.</span>
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                  Drag every label onto the matching structure in the male or female reproductive system diagram. Each five-minute round switches to a new set of labels, and the local judge scores how close you were.
                </p>
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["testis", "prostate", "uterus", "ovaries"] as const).map((id) => {
                    const part = reproductivePart(id);
                    return (
                      <div key={part.id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2">
                        <ReproductivePartIcon part={part.id} className="h-8 w-8 shrink-0" style={{ color: part.color }} />
                        <span className="truncate text-[11px] font-semibold text-slate-200">{part.name}</span>
                      </div>
                    );
                  })}
                </div>
                <label className="mt-6 block text-xs font-semibold text-slate-300">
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
                    onClick={() => void createRoom()}
                    className="rounded-xl bg-cyan-200 px-5 py-3 text-sm font-extrabold text-[#07313b] shadow-lg shadow-cyan-950/30 transition hover:bg-cyan-100 disabled:opacity-50"
                  >
                    {busy ? "Creating…" : "Create a room"}
                  </button>
                </div>
                <div className="mt-6 flex w-full max-w-sm gap-2">
                  <input
                    value={joinCode}
                    onChange={(event) => setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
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
                  {REPRODUCTIVE_PARTS.length} structures across {REPRODUCTIVE_ROUNDS.length} rounds. Place a label on the wrong diagram and it scores zero; targets are revealed only on the results screen.
                </p>
              </div>
              <div className="relative min-h-[420px] overflow-hidden bg-[radial-gradient(ellipse_at_55%_20%,rgba(215,151,154,.25),transparent_36%),linear-gradient(145deg,#133846,#071b25)] lg:min-h-[680px]">
                <div className="absolute inset-5 flex items-center justify-center gap-3">
                  {PANELS.map((panel) => (
                    <img
                      key={panel}
                      src={panelImage(panel)}
                      alt={PANEL_LABELS[panel]}
                      className="h-full max-h-full w-auto max-w-[47%] rounded-2xl border border-cyan-100/15 object-contain shadow-2xl"
                    />
                  ))}
                </div>
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/20 bg-slate-950/65 px-4 py-2 text-xs font-semibold text-cyan-50 backdrop-blur">
                  Male left · Female right · {REPRODUCTIVE_PARTS.length} labels
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {roomState && screen === "lobby" ? (
          <section className="mx-auto max-w-3xl rounded-[28px] border border-white/10 bg-[#0b202b]/95 p-5 shadow-2xl sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.22em] text-cyan-200">Waiting area · Round {roomState.round}</p>
                <h1 className="mt-2 text-3xl font-black">Reproductive Systems</h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                  Label the male and female reproductive diagrams. New label sets rotate in each round.
                </p>
              </div>
              <button onClick={leaveRoom} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 hover:bg-white/10">Leave room</button>
            </div>
            <ShareRoomCode
              code={roomState.code}
              joinPath="/funquiz?game=reproductive-system"
              codeClassName="text-cyan-100"
              buttonClassName="border-cyan-200/40 text-cyan-100"
            />
            <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Players · {roomState.players.length}/2</p>
              <PlayerStrip state={roomState} playerId={playerId} />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">The five-minute round starts automatically when player two joins.</p>
              <span className="rounded-full border border-amber-200/20 bg-amber-200/[0.05] px-3 py-2 text-xs text-amber-100">Share the code to begin</span>
            </div>
          </section>
        ) : null}

        {roomState && screen === "build" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b202b] px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-cyan-200">Round {roomState.round} · {reproductiveRoundTitle(roomState.round)}</p>
                <h1 className="mt-1 text-xl font-black sm:text-2xl">Label both reproductive systems</h1>
              </div>
              <div className={`rounded-xl border px-4 py-2 text-center ${remainingMs < 30_000 ? "border-rose-300/40 bg-rose-500/10" : "border-white/10 bg-black/20"}`}>
                <span className="block text-[9px] uppercase tracking-[.18em] text-slate-400">Time left</span>
                <strong className="font-mono text-xl tabular-nums">{remainingLabel}</strong>
              </div>
              <PlayerStrip state={roomState} playerId={playerId} />
            </div>

            <div className="grid gap-4 xl:grid-cols-[250px_minmax(0,1fr)_250px]">
              <aside className="order-2 rounded-2xl border border-white/10 bg-[#0b202b] p-3 xl:order-1">
                <div className="flex items-center justify-between px-1 pb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Labels</p>
                    <p className="mt-1 text-[10px] text-slate-500">{usedParts.size}/{roundParts.length} placed this round</p>
                  </div>
                  <span className="text-lg text-rose-200">✣</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
                  {roundParts.map((part) => {
                    const used = usedParts.has(part.id);
                    const selected = selectedPart === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        draggable={!used && !roomState.you.submitted}
                        onDragStart={() => {
                          dragRef.current = { kind: "inventory", id: part.id };
                          setSelectedPlacement(null);
                          setSelectedPart(null);
                        }}
                        onClick={() => {
                          if (used || roomState.you.submitted) return;
                          setSelectedPlacement(null);
                          dragRef.current = null;
                          setSelectedPart((current) => current === part.id ? null : part.id);
                        }}
                        disabled={used || roomState.you.submitted}
                        className={`rounded-xl border p-2 text-left transition ${
                          used
                            ? "border-white/5 bg-black/20 opacity-25"
                            : selected
                              ? "border-cyan-200/70 bg-cyan-200/10 ring-2 ring-cyan-200/20"
                              : "border-white/10 bg-slate-950/40 hover:border-white/25 hover:bg-white/[0.06]"
                        }`}
                        title={`${part.name}: ${part.hint}`}
                      >
                        <div className="flex h-12 items-center justify-center rounded-lg bg-gradient-to-b from-white/[0.05] to-black/20">
                          <ReproductivePartIcon part={part.id} className="h-10 w-12 drop-shadow-md" style={{ color: part.color }} />
                        </div>
                        <span className="mt-1.5 block truncate text-[10px] font-semibold text-slate-100">{part.name}</span>
                        <span className="block text-[9px] text-slate-500">{used ? "placed" : "drag or tap"}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>

              <div className="order-1 flex min-w-0 justify-center xl:order-2">
                <div className="w-full max-w-[820px]">
                  <div className="mb-2 flex min-h-7 items-center justify-center">
                    <span className="rounded-full border border-white/15 bg-slate-950/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-cyan-50">
                      {selectedPlacement
                        ? `Tap a diagram to move ${reproductivePart(selectedPlacement).name}`
                        : selectedPart
                          ? `Tap the matching structure for ${reproductivePart(selectedPart).name}`
                          : "Drag a label onto the matching structure"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {PANELS.map((panel) => (
                      <div key={panel} className="min-w-0">
                        <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                          <p className="truncate text-[10px] font-bold uppercase tracking-[.16em] text-cyan-200">
                            {panel === "male" ? "Left · Male" : "Right · Female"}
                          </p>
                          <span className="hidden text-[10px] text-slate-500 sm:inline">
                            {roomState.you.placements.filter((placement) => placement.panel === panel).length} placed
                          </span>
                        </div>
                        <div
                          ref={panel === "male" ? maleRef : femaleRef}
                          onClick={(event) => handlePanelClick(event, panel)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => handleDrop(event, panel)}
                          className={`relative aspect-[5/7] w-full overflow-hidden rounded-2xl border bg-[#0B2732] shadow-[0_25px_70px_rgba(0,0,0,.4)] transition ${
                            selecting
                              ? "border-cyan-200/60 ring-2 ring-cyan-200/20"
                              : "border-white/20"
                          }`}
                        >
                          <img
                            src={panelImage(panel)}
                            alt={PANEL_LABELS[panel]}
                            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                            draggable={false}
                          />
                          {roomState.you.placements.filter((placement) => placement.panel === panel).map((placement) => {
                            const part = reproductivePart(placement.id);
                            return (
                              <button
                                key={placement.id}
                                type="button"
                                data-repro-placement
                                draggable={!roomState.you.submitted}
                                onDragStart={(event) => {
                                  event.stopPropagation();
                                  dragRef.current = { kind: "placement", id: placement.id };
                                  setSelectedPlacement(placement.id);
                                  setSelectedPart(null);
                                }}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setSelectedPlacement(placement.id);
                                  setSelectedPart(null);
                                  dragRef.current = null;
                                }}
                                className={`absolute min-h-7 max-w-[46%] -translate-x-1/2 -translate-y-1/2 truncate rounded-md border px-1.5 py-0.5 text-[9px] font-bold shadow-lg backdrop-blur-md transition ${
                                  selectedPlacement === placement.id
                                    ? "border-cyan-100 bg-slate-900/95 text-white ring-2 ring-cyan-100/70"
                                    : "border-white/40 bg-slate-950/85 text-white"
                                }`}
                                style={{ left: `${placement.x}%`, top: `${placement.y}%` }}
                                title={`${part.name} · drag or tap to move`}
                              >
                                {part.name}
                              </button>
                            );
                          })}
                          {roomState.you.submitted ? (
                            <div className="absolute inset-0 grid place-items-center bg-slate-950/45 backdrop-blur-[2px]">
                              <div className="rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-5 text-center shadow-2xl">
                                <p className="text-2xl text-emerald-200">✓</p>
                                <p className="mt-2 font-bold">Placements submitted</p>
                                <p className="mt-1 text-xs text-slate-400">Waiting for the other player…</p>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <aside className="order-3 space-y-3">
                <section className="rounded-2xl border border-white/10 bg-[#0b202b] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-200">How to play</p>
                  <h2 className="mt-2 text-xl font-black">Place all {roomState.partIds.length} labels</h2>
                  <p className="mt-2 text-xs leading-5 text-slate-300">
                    Drag or tap a label, then tap the matching structure on either the male (left) or female (right) diagram. You can move labels until you submit.
                  </p>
                  <div className="mt-3 rounded-xl bg-white/[0.05] p-3 text-[11px] leading-5 text-slate-300">
                    Both diagrams are shown without labels. A label dropped on the wrong diagram scores zero, and all correct targets stay hidden until results.
                  </div>
                </section>
                <section className="rounded-2xl border border-white/10 bg-[#0b202b] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-rose-200">Scoring</p>
                  <p className="mt-2 text-xs leading-5 text-slate-300">
                    Closer placement on the correct diagram earns more points. Missing or wrong-diagram labels score zero; the highest average accuracy wins, and exact ties share the win.
                  </p>
                  <p className="mt-3 border-t border-white/10 pt-3 text-[10px] leading-5 text-slate-500">
                    The judge runs locally with the same anatomical targets for both players — no external AI service or per-round cost.
                  </p>
                </section>
                <button
                  type="button"
                  disabled={busy || roomState.you.submitted}
                  onClick={() => void submitBuild()}
                  className="w-full rounded-xl bg-rose-200 px-5 py-3 text-sm font-extrabold text-[#3d1522] hover:bg-rose-100 disabled:opacity-45"
                >
                  {busy ? "Submitting…" : "Submit placements"}
                </button>
              </aside>
            </div>
          </section>
        ) : null}

        {roomState && screen === "results" ? (
          <section className="space-y-5">
            <header className="rounded-2xl border border-white/10 bg-[#0b202b] p-5 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.22em] text-rose-200">Anatomy judge · Round {roomState.round}</p>
                <h1 className="mt-1 text-3xl font-black">Who labelled them closer?</h1>
                <p className="mt-2 text-sm text-slate-300">
                  Each score is the average closeness across all {roomState.partIds.length} labels in this round. Gold rings mark the correct structures.
                </p>
              </div>
              {isHost ? (
                <button disabled={busy} onClick={() => void playAgain()} className="mt-4 rounded-xl bg-cyan-200 px-5 py-3 text-sm font-extrabold text-[#07313b] hover:bg-cyan-100 disabled:opacity-50 sm:mt-0">
                  {busy ? "Preparing…" : "Play another round"}
                </button>
              ) : <p className="mt-4 text-xs text-slate-400 sm:mt-0">Waiting for the host to start another round.</p>}
            </header>
            <div className="grid gap-4 lg:grid-cols-2">
              {(roomState.builds ?? []).map((build) => (
                <article key={build.id} className={`overflow-hidden rounded-2xl border ${
                  roomState.winnerIds.includes(build.id)
                    ? "border-amber-300/50 bg-amber-300/[0.06]"
                    : "border-white/10 bg-slate-950/50"
                }`}>
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 font-bold">{build.name.slice(0, 1).toUpperCase()}</span>
                      <span className="font-semibold">{build.name}</span>
                      {roomState.winnerIds.includes(build.id) ? <span className="rounded-full bg-amber-300/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100">Winner</span> : null}
                    </div>
                    <span className={`text-2xl font-black ${scoreColor(build.result?.score ?? 0)}`}>{build.result?.score ?? 0}%</span>
                  </div>
                  <div className="p-3 sm:p-4">
                    <ReproductivePreview placements={build.placements} result={build.result} showTargets />
                    {build.result ? (
                      <>
                        <p className="mt-3 text-xs leading-relaxed text-slate-300">{build.result.rationale}</p>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {build.result.parts.map((part) => (
                            <div key={part.id} className="rounded-lg bg-white/[0.05] px-2 py-2">
                              <p className="truncate text-[9px] uppercase tracking-wider text-slate-400">
                                {part.name} · {panelShort(part.panel)}
                              </p>
                              <p className={`mt-1 text-sm font-bold ${scoreColor(part.score)}`}>{part.score}%</p>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0b202b] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Room standings</p>
              <div className="mt-3"><PlayerStrip state={roomState} playerId={playerId} /></div>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
