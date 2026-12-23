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

/** Classic free-form raft board kept intact while Shelter gets the schematic rebuild. */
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
  const boardRef = useRef<HTMLDivElement>(null);
  const dragSource = useRef<DragSource | null>(null);

  const selectedPlacement =
    placements.find((placement) => placement.id === selectedPlacementId) ?? null;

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
    const placement: ShelterPlacement = {
      id: inventoryItem.id,
      itemId: inventoryItem.itemId,
      x: point.x,
      y: point.y,
      rotation: 0,
    };
    onSave([...placements, placement]);
    setSelectedMaterial(null);
    setSelectedPlacementId(placement.id);
  }

  function onBoardClick(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-placement]")) return;
    if (selectedPlacement && !selectedMaterial) {
      onSave(
        placements.map((placement) =>
          placement.id === selectedPlacement.id
            ? { ...placement, ...boardPoint(event) }
            : placement,
        ),
      );
      return;
    }
    if (selectedMaterial) placeAt(boardPoint(event));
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
          {placements.map((placement) => (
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
                transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
              }}
              className="absolute block bg-transparent p-0 leading-none"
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
          {submitted ? (
            <div className="absolute inset-0 grid place-items-center bg-slate-950/50 backdrop-blur-[2px]">
              <div className="rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-5 text-center shadow-2xl">
                <p className="text-2xl">✓</p>
                <p className="mt-2 font-bold">Raft submitted</p>
                <p className="mt-1 text-xs text-slate-400">
                  Waiting for the others to finish…
                </p>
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
            {selectedPlacement ? (
              <span className="self-center text-[10px] text-slate-500">
                Drag the piece or tap a new spot to move it.
              </span>
            ) : null}
          </div>
          <button
            type="button"
            disabled={busy || submitted || placements.length === 0}
            onClick={() => void onSubmit()}
            className="rounded-xl bg-amber-200 px-5 py-3 text-sm font-extrabold text-[#33210b] hover:bg-amber-100 disabled:opacity-45"
          >
            {busy ? "Submitting…" : "Submit raft"}
          </button>
        </div>
      </div>
    </div>
  );
}
