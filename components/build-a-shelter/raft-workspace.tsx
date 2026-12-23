"use client";

import { useRef, useState, type DragEvent, type MouseEvent } from "react";

import {
  SHELTER_MATERIALS,
  nextUnusedInventoryItem,
  remainingMaterialCount,
  shelterMaterial,
  type ShelterItemId,
} from "@/lib/build-a-shelter/data";
import type { ShelterClientState } from "@/lib/build-a-shelter/room";
import type { ShelterPlacement } from "@/lib/build-a-shelter/judge";
import { ShelterPiece } from "@/components/build-a-shelter/shelter-piece";

type DragSource = { kind: "inventory"; itemId: ShelterItemId } | { kind: "placement"; id: string };

function snap(value: number) {
  return Math.max(5, Math.min(95, Math.round(value / 5) * 5));
}

function maxZ(placements: ShelterPlacement[]) {
  return placements.reduce((max, placement) => Math.max(max, placement.z ?? 0), 0);
}

function minZ(placements: ShelterPlacement[]) {
  return placements.reduce((min, placement) => Math.min(min, placement.z ?? 0), 0);
}

function raftHolds(placements: ShelterPlacement[]) {
  const raftZone = placements.filter(
    (item) => item.x >= 20 && item.x <= 78 && item.y >= 48 && item.y <= 82,
  );
  const floatParts = raftZone.filter(
    (item) =>
      item.itemId === "bamboo" ||
      item.itemId === "driftwood" ||
      item.itemId === "plastic-sheet" ||
      item.itemId === "plank",
  );
  const hasTwine = placements.some((item) => item.itemId === "twine");
  return floatParts.length >= 3 && hasTwine;
}

/** Classic free-form raft board with layering, new salvage and a surf test. */
export function RaftWorkspace({
  state,
  serverNow,
  busy,
  onSave,
  onSubmit,
}: {
  state: ShelterClientState;
  serverNow: number;
  busy: boolean;
  onSave: (placements: ShelterPlacement[]) => void;
  onSubmit: () => Promise<void>;
}) {
  const placements = state.you.placements;
  const submitted = state.you.submitted;
  const [selectedMaterial, setSelectedMaterial] = useState<ShelterItemId | null>(null);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const [placeOnTop, setPlaceOnTop] = useState(true);
  const [voyagePhase, setVoyagePhase] = useState<"idle" | "testing" | "done">("idle");
  const boardRef = useRef<HTMLDivElement>(null);
  const dragSource = useRef<DragSource | null>(null);

  const selectedPlacement =
    placements.find((placement) => placement.id === selectedPlacementId) ?? null;

  const orderedPlacements = [...placements].sort(
    (a, b) => (a.z ?? 0) - (b.z ?? 0) || a.id.localeCompare(b.id),
  );

  function boardPoint(event: MouseEvent<HTMLDivElement> | DragEvent<HTMLDivElement>) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    return {
      x: snap(((event.clientX - rect.left) / rect.width) * 100),
      y: snap(((event.clientY - rect.top) / rect.height) * 100),
    };
  }

  function placeAt(point: { x: number; y: number }) {
    if (submitted) return;
    if (dragSource.current?.kind === "placement") {
      const movingId = dragSource.current.id;
      dragSource.current = null;
      onSave(
        placements.map((placement) =>
          placement.id === movingId ? { ...placement, x: point.x, y: point.y } : placement,
        ),
      );
      return;
    }
    const itemId =
      dragSource.current?.kind === "inventory" ? dragSource.current.itemId : selectedMaterial;
    dragSource.current = null;
    if (!itemId) return;
    const inventoryItem = nextUnusedInventoryItem(itemId, placements);
    if (!inventoryItem) return;
    const z = placeOnTop ? maxZ(placements) + 1 : minZ(placements) - 1;
    const placement: ShelterPlacement = {
      id: inventoryItem.id,
      itemId: inventoryItem.itemId,
      x: point.x,
      y: point.y,
      rotation: 0,
      z,
    };
    onSave([...placements, placement]);
    setSelectedPlacementId(placement.id);
    const remainingAfter = remainingMaterialCount(itemId, [...placements, placement]);
    if (remainingAfter <= 0) {
      setSelectedMaterial(null);
    }
  }

  function onBoardClick(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-placement]")) return;
    // Placing always takes priority while a material is selected, so several
    // pieces of the same kind can be dropped one after another.
    if (selectedMaterial) {
      placeAt(boardPoint(event));
      return;
    }
    if (selectedPlacement) {
      onSave(
        placements.map((placement) =>
          placement.id === selectedPlacement.id
            ? { ...placement, ...boardPoint(event) }
            : placement,
        ),
      );
      return;
    }
  }

  function rotateSelected() {
    if (!selectedPlacement || submitted) return;
    onSave(
      placements.map((placement) =>
        placement.id === selectedPlacement.id
          ? { ...placement, rotation: (placement.rotation + 90) % 360 }
          : placement,
      ),
    );
  }

  function removeSelected() {
    if (!selectedPlacement || submitted) return;
    onSave(placements.filter((placement) => placement.id !== selectedPlacement.id));
    setSelectedPlacementId(null);
  }

  function moveLayer(delta: number) {
    if (!selectedPlacement || submitted) return;
    onSave(
      placements.map((placement) =>
        placement.id === selectedPlacement.id
          ? { ...placement, z: (placement.z ?? 0) + delta }
          : placement,
      ),
    );
  }

  function toFront() {
    if (!selectedPlacement || submitted) return;
    onSave(
      placements.map((placement) =>
        placement.id === selectedPlacement.id
          ? { ...placement, z: maxZ(placements) + 1 }
          : placement,
      ),
    );
  }

  function toBack() {
    if (!selectedPlacement || submitted) return;
    onSave(
      placements.map((placement) =>
        placement.id === selectedPlacement.id
          ? { ...placement, z: minZ(placements) - 1 }
          : placement,
      ),
    );
  }

  async function handleSubmit() {
    if (busy || submitted || placements.length === 0) return;
    setVoyagePhase("testing");
    await new Promise((resolve) => window.setTimeout(resolve, 2200));
    setVoyagePhase("done");
    await onSubmit();
  }

  const holds = raftHolds(placements);

  return (
    <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-white/10 bg-[#0b202b] p-3">
        <div className="flex items-center justify-between px-1 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Salvage kit
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              {placements.length} pieces placed
            </p>
          </div>
          <span className="text-lg">🛶</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
          {SHELTER_MATERIALS.map((material) => {
            const remaining = remainingMaterialCount(material.id, placements);
            const selected = selectedMaterial === material.id;
            return (
              <button
                key={material.id}
                type="button"
                disabled={remaining <= 0 || submitted}
                draggable={remaining > 0 && !submitted}
                onDragStart={() => {
                  dragSource.current = { kind: "inventory", itemId: material.id };
                }}
                onClick={() => {
                  setSelectedPlacementId(null);
                  setSelectedMaterial((current) =>
                    current === material.id ? null : material.id,
                  );
                }}
                className={`rounded-xl border p-2 text-left transition ${
                  remaining <= 0
                    ? "border-white/5 bg-black/20 opacity-30"
                    : selected
                      ? "border-cyan-200/70 bg-cyan-200/10 ring-2 ring-cyan-200/20"
                      : "border-white/10 bg-slate-950/35 hover:border-white/25 hover:bg-white/[0.06]"
                }`}
                title={`${material.name}: ${material.description}`}
              >
                <div className="flex h-11 items-center justify-center px-1">
                  <ShelterPiece
                    kind={material.icon}
                    className="h-auto max-h-12 w-full drop-shadow-[0_5px_4px_rgba(0,0,0,.35)]"
                  />
                </div>
                <span className="mt-1 block truncate text-[10px] font-semibold text-slate-100">
                  {material.name}
                </span>
                <span className="block text-[9px] text-slate-500">{remaining} left</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Placement layer
          </p>
          <label className="mt-2 flex items-center gap-2 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={placeOnTop}
              disabled={submitted}
              onChange={(event) => setPlaceOnTop(event.target.checked)}
              className="h-3.5 w-3.5 accent-cyan-300"
            />
            New pieces on top
          </label>
          <p className="mt-1 text-[9px] leading-4 text-slate-500">
            Uncheck to tuck new pieces under the current stack.
          </p>
        </div>
      </aside>

      <div className="min-w-0 space-y-3">
        <div
          ref={boardRef}
          onClick={onBoardClick}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (dragSource.current) placeAt(boardPoint(event));
          }}
          className="relative aspect-[16/10] min-h-[300px] overflow-hidden rounded-[24px] border border-white/20 bg-cover bg-center shadow-[0_25px_70px_rgba(0,0,0,.35)]"
          style={{ backgroundImage: "url('/build-a-shelter/raft-board.svg')" }}
        >
          <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-white/30 bg-slate-950/50 px-4 py-1.5 text-[9px] font-bold uppercase tracking-[.22em] text-white/85 backdrop-blur-sm">
            {selectedPlacement
              ? `Selected: ${shelterMaterial(selectedPlacement.itemId).name}`
              : selectedMaterial
                ? `Tap the water to place ${shelterMaterial(selectedMaterial).name.toLowerCase()}`
                : "Raft build area"}
          </div>
          {orderedPlacements.map((placement) => (
            <button
              key={placement.id}
              type="button"
              data-placement
              draggable={!submitted}
              onDragStart={(event) => {
                event.stopPropagation();
                dragSource.current = { kind: "placement", id: placement.id };
                setSelectedPlacementId(placement.id);
                setSelectedMaterial(null);
              }}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedPlacementId(placement.id);
                setSelectedMaterial(null);
              }}
              style={{
                left: `${placement.x}%`,
                top: `${placement.y}%`,
                width: "17%",
                zIndex: (placement.z ?? 0) + 10,
                transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
              }}
              className="absolute block bg-transparent p-0 leading-none transition-transform hover:scale-[1.03]"
              title="Drag to move"
            >
              <ShelterPiece
                kind={placement.itemId}
                className={`h-auto w-full ${
                  selectedPlacementId === placement.id
                    ? "brightness-110 drop-shadow-[0_0_10px_rgba(125,232,255,.95)]"
                    : "drop-shadow-[0_8px_7px_rgba(0,0,0,.4)]"
                }`}
              />
            </button>
          ))}
          {submitted || voyagePhase !== "idle" ? (
            <div className="absolute inset-0 grid place-items-center bg-slate-950/55 backdrop-blur-[2px]">
              <div className="w-[min(92%,420px)] rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-5 text-center shadow-2xl">
                {voyagePhase === "testing" ? (
                  <>
                    <p className="text-2xl">🌊</p>
                    <p className="mt-2 font-bold">Testing on the surf…</p>
                    <div className="relative mt-4 h-16 overflow-hidden rounded-xl border border-white/10 bg-[#0b536f]">
                      <div className="absolute bottom-2 left-0 h-8 w-full opacity-60">
                        <div className="h-full w-full animate-pulse bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent)]" />
                      </div>
                      <div
                        className={`absolute top-3 left-0 flex items-center gap-1 ${holds ? "raft-voyage-hold" : "raft-voyage-break"}`}
                        style={{ width: "40%" }}
                      >
                        {placements.slice(0, 6).map((placement, index) => (
                          <div
                            key={placement.id}
                            className="h-6 w-6 shrink-0"
                            style={{
                              transform: `rotate(${placement.rotation}deg)`,
                              animationDelay: `${index * 0.08}s`,
                            }}
                          >
                            <ShelterPiece kind={placement.itemId} className="h-full w-full" />
                          </div>
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {holds
                        ? "Frame is lashed — riding the swell."
                        : "Weak frame — pieces may scatter."}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl">✓</p>
                    <p className="mt-2 font-bold">Raft submitted</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {holds
                        ? "It held together on the surf test."
                        : "It broke apart on the surf test — reinforce the frame."}
                    </p>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b202b] px-3 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={rotateSelected}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
            >
              ↻ Rotate
            </button>
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={removeSelected}
              className="rounded-lg border border-rose-200/20 px-3 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-200/10 disabled:opacity-35"
            >
              Remove piece
            </button>
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={() => moveLayer(1)}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
              title="Move selected piece one layer up"
            >
              ↑ Layer
            </button>
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={() => moveLayer(-1)}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
              title="Move selected piece one layer down"
            >
              ↓ Layer
            </button>
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={toFront}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
            >
              To front
            </button>
            <button
              type="button"
              disabled={!selectedPlacement || submitted}
              onClick={toBack}
              className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
            >
              To back
            </button>
            {selectedPlacement ? (
              <span className="self-center text-[10px] text-slate-500">
                Drag the piece or tap a new spot to move it. Layer: {selectedPlacement.z ?? 0}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            disabled={busy || submitted || placements.length === 0 || voyagePhase === "testing"}
            onClick={() => void handleSubmit()}
            className="rounded-xl bg-amber-200 px-5 py-3 text-sm font-extrabold text-[#33210b] hover:bg-amber-100 disabled:opacity-45"
          >
            {voyagePhase === "testing"
              ? "Testing…"
              : busy
                ? "Submitting…"
                : "Submit raft"}
          </button>
        </div>
      </div>

      <style>{`
        .raft-voyage-hold {
          animation: raft-voyage-hold 2.2s ease-in-out forwards;
        }
        .raft-voyage-break > div {
          animation: raft-scatter 2.2s ease-out forwards;
        }
        @keyframes raft-voyage-hold {
          0% { transform: translateX(0); }
          100% { transform: translateX(260%); }
        }
        @keyframes raft-scatter {
          0% { transform: translate(0, 0) rotate(var(--r, 0deg)); opacity: 1; }
          100% { transform: translate(var(--dx, 40px), var(--dy, -30px)) rotate(var(--r2, 180deg)); opacity: 0.35; }
        }
      `}</style>
    </div>
  );
}
