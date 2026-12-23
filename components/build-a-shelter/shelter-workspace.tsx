"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";

import {
  EXTRA_SHELTER_ROLES,
  MATERIAL_ROLES,
  SHELTER_FINAL_STAGE_INDEX,
  SHELTER_MATERIALS,
  SHELTER_ROLE_INFO,
  SHELTER_STAGES,
  materialAllowsRole,
  nextUnusedInventoryItem,
  remainingMaterialCount,
  rolesForMaterialInStage,
  rotationDelta,
  shelterMaterial,
  shelterSlot,
  shelterStage,
  type ShelterItemId,
  type ShelterRole,
  type ShelterSlot,
} from "@/lib/build-a-shelter/data";
import type { ShelterClientState } from "@/lib/build-a-shelter/room";
import type { ShelterPlacement } from "@/lib/build-a-shelter/judge";
import { ShelterPiece } from "@/components/build-a-shelter/shelter-piece";
import {
  ShelterScene,
  summarizeShelterPlacements,
} from "@/components/build-a-shelter/shelter-scene";

type AnimationState = {
  stage: number;
  startedAt: number;
  duration: number;
  total: number;
};

function formatCountdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function clampSchematicPoint(value: number) {
  return Math.max(8, Math.min(92, Math.round(value)));
}

function roleStageIndex(role: ShelterRole) {
  for (const stage of SHELTER_STAGES) {
    if (stage.slots.some((slot) => slot.role === role)) return stage.index;
  }
  return SHELTER_FINAL_STAGE_INDEX;
}

function materialPrefix(name: string) {
  return /s$/i.test(name) ? "These" : "This";
}

export function ShelterWorkspace({
  state,
  playerId,
  serverNow,
  busy,
  onSave,
  onCommit,
}: {
  state: ShelterClientState;
  playerId: string;
  serverNow: number;
  busy: boolean;
  onSave: (placements: ShelterPlacement[]) => void;
  onCommit: (placements: ShelterPlacement[]) => Promise<ShelterClientState>;
}) {
  const placements = state.you.placements;
  const submitted = state.you.submitted;
  const opponent = state.players.find((player) => player.id !== playerId) ?? null;

  const [activeMaterial, setActiveMaterial] = useState<ShelterItemId | null>(null);
  const [activeRole, setActiveRole] = useState<ShelterRole | null>(null);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const [animation, setAnimation] = useState<AnimationState | null>(null);
  const [reveal, setReveal] = useState(0);
  const [committing, setCommitting] = useState(false);
  const [previewStageIndex, setPreviewStageIndex] = useState<number | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const currentStageIndex = Math.min(state.you.stageIndex, SHELTER_FINAL_STAGE_INDEX);
  const currentStage = shelterStage(currentStageIndex);
  const nextStage =
    currentStageIndex < SHELTER_FINAL_STAGE_INDEX
      ? shelterStage(currentStageIndex + 1)
      : null;
  const displayStageIndex = animation
    ? animation.stage
    : previewStageIndex !== null
      ? previewStageIndex
      : currentStageIndex;
  const stage = shelterStage(displayStageIndex);
  const previewing =
    !animation && previewStageIndex !== null && previewStageIndex !== currentStageIndex;
  const previewStageDone = previewing && displayStageIndex < state.you.stageIndex;
  const locked =
    Boolean(animation) ||
    submitted ||
    state.you.stageIndex >= SHELTER_STAGES.length ||
    previewing;

  const stagePlacements = useMemo(
    () => placements.filter((placement) => placement.stage === displayStageIndex),
    [displayStageIndex, placements],
  );
  const extraPlacements = useMemo(
    () => stagePlacements.filter((placement) => !placement.slotId),
    [stagePlacements],
  );
  const filledBySlot = useMemo(() => {
    const map = new Map<string, ShelterPlacement>();
    for (const placement of stagePlacements) {
      if (placement.slotId) map.set(placement.slotId, placement);
    }
    return map;
  }, [stagePlacements]);

  const selectedPlacement =
    stagePlacements.find((placement) => placement.id === selectedPlacementId) ?? null;
  const selectedSlot = shelterSlot(selectedPlacement?.slotId);
  const selectedMaterialInfo = selectedPlacement
    ? shelterMaterial(selectedPlacement.itemId)
    : null;
  const selectedRoleInfo = selectedPlacement?.role
    ? SHELTER_ROLE_INFO[selectedPlacement.role]
    : null;
  const alignmentDelta =
    selectedPlacement && selectedSlot
      ? rotationDelta(selectedPlacement.rotation, selectedSlot.rotation)
      : null;

  const stageComplete = stage.slots.every((slot) => {
    const placement = filledBySlot.get(slot.id);
    return Boolean(placement && placement.role === slot.role);
  });

  const ownSummary = useMemo(() => summarizeShelterPlacements(placements), [placements]);
  const activeRemaining = activeMaterial
    ? remainingMaterialCount(activeMaterial, placements)
    : 0;
  const activeRoles = activeMaterial
    ? rolesForMaterialInStage(activeMaterial, displayStageIndex)
    : [];
  const laterRoles = activeMaterial
    ? MATERIAL_ROLES[activeMaterial]
        .filter((role) => !activeRoles.includes(role))
        .map((role) => ({ role, stageIndex: roleStageIndex(role) }))
        .filter((entry) => entry.stageIndex > currentStageIndex)
    : [];
  const firstFutureStage = laterRoles.length
    ? shelterStage(laterRoles[0]!.stageIndex)
    : null;

  useEffect(() => {
    // A new stage (or a fresh round) resets transient editor selections.
    setActiveMaterial(null);
    setActiveRole(null);
    setSelectedPlacementId(null);
    setPreviewStageIndex(null);
  }, [state.you.stageIndex, state.round]);

  useEffect(() => {
    if (!animation) return;
    setReveal(0);
    const tick = () => {
      const elapsed = Date.now() - animation.startedAt;
      const ratio = Math.max(0, Math.min(1, elapsed / animation.duration));
      const count = Math.min(
        animation.total,
        Math.floor(ratio * animation.total + (ratio >= 1 ? 1 : 0.0001)),
      );
      setReveal(count);
      if (ratio >= 1) {
        setAnimation(null);
      }
    };
    tick();
    const timer = window.setInterval(tick, 90);
    return () => window.clearInterval(timer);
  }, [animation]);

  function selectStageTab(index: number) {
    if (animation) return;
    setActiveMaterial(null);
    setActiveRole(null);
    setSelectedPlacementId(null);
    if (index === currentStageIndex) {
      setPreviewStageIndex(null);
    } else {
      setPreviewStageIndex(index);
    }
  }

  function selectMaterial(itemId: ShelterItemId) {
    if (locked) return;
    const remaining = remainingMaterialCount(itemId, placements);
    if (remaining <= 0) return;
    setSelectedPlacementId(null);
    setActiveMaterial((current) => (current === itemId ? null : itemId));
    setActiveRole(null);
  }

  function selectRole(role: ShelterRole) {
    if (!activeMaterial || !materialAllowsRole(activeMaterial, role)) return;
    setSelectedPlacementId(null);
    setActiveRole((current) => (current === role ? null : role));
  }

  function selectPlaced(placement: ShelterPlacement) {
    if (locked) return;
    setActiveMaterial(null);
    setActiveRole(null);
    setSelectedPlacementId(placement.id);
  }

  function placeInSlot(slot: ShelterSlot) {
    if (locked || !activeMaterial || !activeRole) return;
    if (slot.role !== activeRole || !materialAllowsRole(activeMaterial, activeRole)) return;
    if (filledBySlot.has(slot.id)) return;
    const inventoryItem = nextUnusedInventoryItem(activeMaterial, placements);
    if (!inventoryItem) return;
    const placement: ShelterPlacement = {
      id: inventoryItem.id,
      itemId: inventoryItem.itemId,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
      role: activeRole,
      slotId: slot.id,
      stage: displayStageIndex,
    };
    const remainingAfter = remainingMaterialCount(activeMaterial, [...placements, placement]);
    onSave([...placements, placement]);
    setSelectedPlacementId(placement.id);
    if (remainingAfter <= 0) {
      setActiveMaterial(null);
      setActiveRole(null);
    }
  }

  function canvasPoint(event: MouseEvent<HTMLDivElement>) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    return {
      x: clampSchematicPoint(((event.clientX - rect.left) / rect.width) * 100),
      y: clampSchematicPoint(((event.clientY - rect.top) / rect.height) * 100),
    };
  }

  function onCanvasClick(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-slot], [data-piece]")) return;
    if (locked) return;
    const point = canvasPoint(event);

    if (activeMaterial && activeRole && EXTRA_SHELTER_ROLES.includes(activeRole)) {
      const inventoryItem = nextUnusedInventoryItem(activeMaterial, placements);
      if (!inventoryItem) return;
      const placement: ShelterPlacement = {
        id: inventoryItem.id,
        itemId: inventoryItem.itemId,
        x: point.x,
        y: point.y,
        rotation: 0,
        role: activeRole,
        stage: displayStageIndex,
      };
      const remainingAfter = remainingMaterialCount(activeMaterial, [...placements, placement]);
      onSave([...placements, placement]);
      setSelectedPlacementId(placement.id);
      if (remainingAfter <= 0) {
        setActiveMaterial(null);
        setActiveRole(null);
      }
      return;
    }

    if (selectedPlacement && !selectedPlacement.slotId) {
      onSave(
        placements.map((placement) =>
          placement.id === selectedPlacement.id
            ? { ...placement, x: point.x, y: point.y }
            : placement,
        ),
      );
    }
  }

  function rotateSelected(delta: number) {
    if (locked || !selectedPlacement) return;
    onSave(
      placements.map((placement) =>
        placement.id === selectedPlacement.id
          ? { ...placement, rotation: (((placement.rotation + delta) % 360) + 360) % 360 }
          : placement,
      ),
    );
  }

  function removeSelected() {
    if (locked || !selectedPlacement) return;
    onSave(placements.filter((placement) => placement.id !== selectedPlacement.id));
    setSelectedPlacementId(null);
  }

  function startAnimation(committedStageIndex: number) {
    const committedStage = shelterStage(committedStageIndex);
    const total = committedStage.slots.length;
    setActiveMaterial(null);
    setActiveRole(null);
    setSelectedPlacementId(null);
    setPreviewStageIndex(null);
    setReveal(0);
    setAnimation({
      stage: committedStageIndex,
      startedAt: Date.now(),
      duration: 2100 + total * 460,
      total,
    });
  }

  async function commitStage() {
    if (locked || previewing || !stageComplete || committing) return;
    const committedStageIndex = state.you.stageIndex;
    setCommitting(true);
    try {
      await onCommit(placements);
      startAnimation(committedStageIndex);
    } catch {
      // The parent surfaces the error banner and refreshes room state.
    } finally {
      setCommitting(false);
    }
  }

  const animationStage = animation ? shelterStage(animation.stage) : null;
  const animationProgress = animation ? Math.min(1, reveal / Math.max(1, animation.total)) : 0;
  const flashOpponent =
    state.flash.active && state.flash.snapshots?.length ? state.flash.snapshots[0] : null;
  const flashRemaining = state.flash.endsAt ? Math.max(0, state.flash.endsAt - serverNow) : 0;
  const nextFlashIn = state.flash.nextAt ? Math.max(0, state.flash.nextAt - serverNow) : null;
  const completedStages = Math.min(state.you.stageIndex, SHELTER_STAGES.length);

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[248px_minmax(0,1fr)_400px]">
        {/* Materials + purpose picker */}
        <aside className="order-2 rounded-2xl border border-white/10 bg-[#0b202b] p-3 xl:order-1">
          <div className="flex items-center justify-between px-1 pb-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Beach materials
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Pick a piece, then say what it is for
              </p>
            </div>
            <span className="text-lg">🪵</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SHELTER_MATERIALS.map((material) => {
              const remaining = remainingMaterialCount(material.id, placements);
              const rolesNow = rolesForMaterialInStage(material.id, currentStageIndex);
              const unlockedNow = rolesNow.length > 0;
              const selectable = remaining > 0 && !locked;
              const selected = activeMaterial === material.id;
              const firstRole = MATERIAL_ROLES[material.id][0]!;
              const firstRoleStage = shelterStage(roleStageIndex(firstRole));
              return (
                <button
                  key={material.id}
                  type="button"
                  disabled={!selectable}
                  onClick={() => selectMaterial(material.id)}
                  className={`group rounded-xl border p-2 text-left transition ${
                    selected
                      ? "border-cyan-200/70 bg-cyan-200/10 ring-2 ring-cyan-200/20"
                      : selectable
                        ? unlockedNow
                          ? "border-white/10 bg-slate-950/35 hover:border-white/25 hover:bg-white/[0.06]"
                          : "border-amber-200/25 bg-amber-200/[0.05] hover:border-amber-200/45 hover:bg-amber-200/[0.09]"
                        : "border-white/5 bg-black/20 opacity-40"
                  }`}
                  title={
                    remaining <= 0
                      ? `${material.name}: all pieces used`
                      : unlockedNow
                        ? `${material.name}: ${material.description}`
                        : `${material.name}: ${material.description}. Unlocks in the ${firstRoleStage.shortTitle} stage.`
                  }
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
                  <span className="mt-0.5 flex items-center justify-between gap-1 text-[9px] text-slate-500">
                    <span>{remaining} left</span>
                    {remaining > 0 && !unlockedNow ? (
                      <span className="text-right text-amber-200/80">
                        {firstRoleStage.shortTitle}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {previewing ? (
            <p className="mt-3 rounded-xl border border-cyan-200/20 bg-cyan-950/25 p-3 text-[10px] leading-4 text-cyan-100/80">
              Previewing the {stage.shortTitle} stage. Return to the {currentStage.shortTitle}{" "}
              stage to place pieces.
            </p>
          ) : activeMaterial ? (
            <div className="mt-3 rounded-xl border border-cyan-200/30 bg-cyan-950/30 p-3">
              <p className="text-[11px] font-bold text-cyan-50">
                {materialPrefix(shelterMaterial(activeMaterial).name)}{" "}
                {shelterMaterial(activeMaterial).name.toLowerCase()}{" "}
                {materialPrefix(shelterMaterial(activeMaterial).name) === "These"
                  ? "are"
                  : "is"}{" "}
                for…
              </p>
              {activeRoles.length > 0 ? (
                <>
                  <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-cyan-200/75">
                    Available now · {currentStage.shortTitle}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => selectRole(role)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                          activeRole === role
                            ? "border-cyan-200 bg-cyan-200 text-[#07313b]"
                            : "border-white/15 bg-white/[0.05] text-slate-200 hover:bg-white/10"
                        }`}
                        title={SHELTER_ROLE_INFO[role].question}
                      >
                        {SHELTER_ROLE_INFO[role].label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-2 rounded-lg border border-amber-200/25 bg-amber-200/[0.06] p-2 text-[10px] leading-4 text-amber-100/90">
                  Not needed for the {currentStage.shortTitle} stage.
                  {firstFutureStage
                    ? ` Unlocks in the ${firstFutureStage.title} stage.`
                    : ""}
                </p>
              )}
              {laterRoles.length > 0 ? (
                <div className="mt-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Unlocks in later stages
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {laterRoles.map(({ role, stageIndex: roleStage }) => (
                      <button
                        key={role}
                        type="button"
                        disabled
                        className="cursor-not-allowed rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px] font-semibold text-slate-400"
                        title={`${SHELTER_ROLE_INFO[role].question} · Unlocks in the ${shelterStage(roleStage).shortTitle} stage.`}
                      >
                        🔒 {SHELTER_ROLE_INFO[role].label}
                        <span className="text-slate-500">
                          {" "}
                          · {shelterStage(roleStage).shortTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {activeRole ? (
                <p className="mt-2 text-[10px] leading-4 text-cyan-100/80">
                  {EXTRA_SHELTER_ROLES.includes(activeRole)
                    ? "Click anywhere on the blueprint to place this optional extra."
                    : "Click a glowing slot on the blueprint. You can add more of the same piece."}
                  {" "}
                  {activeRemaining} left.
                </p>
              ) : activeRoles.length > 0 ? (
                <p className="mt-2 text-[10px] leading-4 text-slate-400">
                  Choose its job above to start placing it.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-[10px] leading-4 text-slate-400">
              Pick any material to see every job it can do. Unlock roles by finishing the
              current stage: place its pieces on the blueprint, then commit to build it.
            </p>
          )}
        </aside>

        {/* Build-site scene */}
        <div className="order-1 min-w-0 space-y-3 xl:order-2">
          <div className="relative overflow-hidden rounded-[24px] border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,.35)]">
            <ShelterScene
              summary={ownSummary}
              animation={
                animation
                  ? { stage: animation.stage, reveal, total: animation.total }
                  : null
              }
              className="aspect-[16/10] min-h-[300px] w-full"
              label="Your castaway shelter build site"
            />
            <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/25 bg-slate-950/55 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-white/85 backdrop-blur-sm">
              Your build site · {completedStages}/{SHELTER_STAGES.length} stages built
            </div>
            {animation && animationStage ? (
              <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-2xl border border-cyan-200/35 bg-slate-950/75 p-4 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-200">
                      Build in progress · Stage {animation.stage + 1} of {SHELTER_STAGES.length}
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">{animationStage.buildLabel}</p>
                  </div>
                  <span className="font-mono text-sm text-cyan-100">
                    {reveal}/{animation.total}
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-cyan-200 transition-[width] duration-100"
                    style={{ width: `${animationProgress * 100}%` }}
                  />
                </div>
              </div>
            ) : null}
            {!animation && submitted ? (
              <div className="absolute inset-0 grid place-items-center bg-slate-950/50 backdrop-blur-[2px]">
                <div className="rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-5 text-center shadow-2xl">
                  <p className="text-2xl">🔒</p>
                  <p className="mt-2 font-bold">Shelter locked</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {opponent?.submitted
                      ? "Judging both shelters…"
                      : `Waiting for ${opponent?.name ?? "your rival"} to finish. Keep an eye out for the scout flash.`}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b202b] px-4 py-3 text-[11px] text-slate-300">
            <span>
              <strong className="text-amber-200">Scout flash:</strong>{" "}
              {state.flash.active && flashOpponent
                ? `Watching ${flashOpponent.name}'s build right now…`
                : nextFlashIn !== null
                  ? `a 2-second glimpse of your rival's shelter in ${formatCountdown(nextFlashIn)}`
                  : "every 60 seconds for 2 seconds"}
            </span>
            <span className="text-slate-500">Builds stay private until the reveal.</span>
          </div>
        </div>

        {/* Blueprint schematic */}
        <aside className="order-3 space-y-3">
          <section className="rounded-2xl border border-white/10 bg-[#0b202b] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-cyan-200">
                  Blueprint · {previewing ? "Preview stage" : "Stage"}{" "}
                  {displayStageIndex + 1} of {SHELTER_STAGES.length}
                </p>
                <h2 className="mt-1 text-lg font-black text-white">
                  {stage.title}
                  {previewing && !previewStageDone ? (
                    <span className="ml-2 align-middle text-[9px] font-bold uppercase tracking-wider text-amber-200">
                      🔒 Locked preview
                    </span>
                  ) : null}
                </h2>
                <p className="mt-1 text-[11px] leading-5 text-slate-300">{stage.instruction}</p>
              </div>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-200/25 bg-cyan-200/10 text-base">
                📐
              </span>
            </div>

            <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Build stages · tap any stage to preview
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SHELTER_STAGES.map((item) => {
                const done = item.index < state.you.stageIndex;
                const isCurrent =
                  item.index === currentStageIndex && state.you.stageIndex < SHELTER_STAGES.length;
                const viewing = item.index === displayStageIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectStageTab(item.index)}
                    title={
                      done
                        ? "Completed stage — click to preview"
                        : isCurrent
                          ? "Current stage — click to edit"
                          : `Locked — finish ${currentStage.shortTitle} first (click to preview)`
                    }
                    className={`rounded-full border px-2 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
                      done
                        ? "border-emerald-300/35 bg-emerald-300/10 text-emerald-100 hover:bg-emerald-300/20"
                        : isCurrent
                          ? "border-cyan-200/60 bg-cyan-200/15 text-cyan-50 hover:bg-cyan-200/25"
                          : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:bg-white/[0.08] hover:text-slate-200"
                    } ${viewing ? "ring-2 ring-cyan-200/45 ring-offset-2 ring-offset-[#0b202b]" : ""}`}
                  >
                    {done ? "✓ " : isCurrent ? "▶ " : "🔒 "}
                    {item.shortTitle}
                  </button>
                );
              })}
            </div>

            <div
              className={`mt-3 rounded-xl border px-3 py-2 text-[11px] leading-4 ${
                animation
                  ? "border-cyan-200/30 bg-cyan-200/[0.08] text-cyan-50"
                  : previewing
                    ? previewStageDone
                      ? "border-emerald-300/25 bg-emerald-300/[0.07] text-emerald-50"
                      : "border-amber-200/30 bg-amber-200/[0.08] text-amber-50"
                    : stageComplete
                      ? "border-emerald-300/30 bg-emerald-300/[0.08] text-emerald-50"
                      : "border-cyan-200/25 bg-cyan-200/[0.06] text-cyan-50"
              }`}
            >
              {animation ? (
                <>
                  🔨 Building the {stage.shortTitle.toLowerCase()} stage — watch your castaway in
                  the center scene.
                </>
              ) : previewing ? (
                previewStageDone ? (
                  <>
                    ✓ Completed stage preview. Click{" "}
                    <strong>{currentStage.shortTitle}</strong> above to return to the current
                    stage.
                  </>
                ) : (
                  <>
                    🔒 Preview only. <strong>{stage.title}</strong> unlocks after you place{" "}
                    {currentStage.roleSummary} and commit the {currentStage.shortTitle} stage.
                  </>
                )
              ) : stageComplete ? (
                <>
                  ✓ {stage.shortTitle} stage is complete — commit it to build it and unlock{" "}
                  {nextStage ? nextStage.shortTitle : "the final reveal"}.
                </>
              ) : (
                <>
                  Step {currentStageIndex + 1} of {SHELTER_STAGES.length}: place{" "}
                  {stage.roleSummary} on the glowing blueprint slots. Commit to unlock{" "}
                  {nextStage ? nextStage.shortTitle : "the shelter reveal"}.
                </>
              )}
            </div>

            <div
              ref={canvasRef}
              data-schematic="true"
              onClick={onCanvasClick}
              className="relative mx-auto mt-4 aspect-[4/5] w-full max-w-[430px] overflow-hidden rounded-2xl border border-cyan-200/20 bg-[#062334] shadow-inner"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(150,230,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(150,230,255,.08) 1px, transparent 1px)",
                backgroundSize: "22px 22px",
              }}
            >
              <div className="pointer-events-none absolute inset-3 rounded-xl border border-dashed border-cyan-100/15" />
              <span className="pointer-events-none absolute left-3 top-2 font-mono text-[8px] uppercase tracking-widest text-cyan-100/35">
                Schematic · {stage.shortTitle}
              </span>
              <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-[8px] uppercase tracking-widest text-cyan-100/35">
                Scale 1:10
              </span>

              {stage.slots.map((slot) => {
                const placed = filledBySlot.get(slot.id);
                const canPlaceHere = Boolean(
                  !placed &&
                    !locked &&
                    activeMaterial &&
                    activeRole === slot.role &&
                    activeRoles.includes(slot.role) &&
                    activeRemaining > 0,
                );
                const style = {
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                  width: `${slot.width}%`,
                  transform: `translate(-50%, -50%) rotate(${slot.rotation}deg)`,
                } as const;

                if (placed) {
                  const selected = selectedPlacementId === placed.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      data-slot={slot.id}
                      data-piece={placed.id}
                      onClick={(event) => {
                        event.stopPropagation();
                        selectPlaced(placed);
                      }}
                      style={style}
                      className="absolute z-10 block cursor-pointer bg-transparent p-0 leading-none transition disabled:cursor-default"
                      title={`${shelterMaterial(placed.itemId).name} · ${SHELTER_ROLE_INFO[slot.role].label}${selected ? " (selected)" : ""}`}
                    >
                      <ShelterPiece
                        kind={placed.itemId}
                        className={`h-auto w-full transition ${
                          selected
                            ? "brightness-110 drop-shadow-[0_0_10px_rgba(125,232,255,.95)]"
                            : "drop-shadow-[0_8px_7px_rgba(0,0,0,.45)]"
                        }`}
                      />
                    </button>
                  );
                }

                return (
                  <Fragment key={slot.id}>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-0 h-2.5 rounded-full border-2 border-dashed transition ${
                        canPlaceHere
                          ? "border-cyan-200/80 bg-cyan-200/15 shadow-[0_0_16px_rgba(125,232,255,.35)]"
                          : "border-white/20 bg-white/[0.04]"
                      }`}
                      style={{
                        left: `${slot.x}%`,
                        top: `${slot.y}%`,
                        width: `${slot.width}%`,
                        transform: `translate(-50%, -50%) rotate(${slot.rotation}deg)`,
                      }}
                    />
                    <button
                      type="button"
                      data-slot={slot.id}
                      disabled={!canPlaceHere || locked}
                      onClick={(event) => {
                        event.stopPropagation();
                        placeInSlot(slot);
                      }}
                      style={{
                        left: `${slot.x}%`,
                        top: `${slot.y}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                      className={`absolute z-20 grid h-11 w-11 place-items-center rounded-full border-2 border-dashed p-0.5 text-center text-[7px] font-bold uppercase leading-[1.1] tracking-wide transition ${
                        canPlaceHere
                          ? "cursor-pointer border-cyan-200 bg-cyan-200/30 text-cyan-50 shadow-[0_0_20px_rgba(125,232,255,.55)] backdrop-blur-[1px]"
                          : "cursor-default border-white/25 bg-[#062334]/85 text-slate-400"
                      }`}
                      title={`${slot.label} · needs ${SHELTER_ROLE_INFO[slot.role].label}`}
                    >
                      <span className="pointer-events-none block">{SHELTER_ROLE_INFO[slot.role].shortLabel}</span>
                    </button>
                  </Fragment>
                );
              })}

              {extraPlacements.map((placement) => {
                const selected = selectedPlacementId === placement.id;
                return (
                  <button
                    key={placement.id}
                    type="button"
                    data-piece={placement.id}
                    onClick={(event) => {
                      event.stopPropagation();
                      selectPlaced(placement);
                    }}
                    style={{
                      left: `${placement.x}%`,
                      top: `${placement.y}%`,
                      width: "32%",
                      transform: `translate(-50%, -50%) rotate(${placement.rotation}deg)`,
                    }}
                    className="absolute z-10 block cursor-pointer bg-transparent p-0 leading-none"
                    title={`${shelterMaterial(placement.itemId).name} · ${SHELTER_ROLE_INFO[placement.role ?? "table"].label}`}
                  >
                    <ShelterPiece
                      kind={placement.itemId}
                      className={`h-auto w-full transition ${
                        selected
                          ? "brightness-110 drop-shadow-[0_0_10px_rgba(125,232,255,.95)]"
                          : "drop-shadow-[0_8px_7px_rgba(0,0,0,.45)]"
                      }`}
                    />
                  </button>
                );
              })}

              {animation || (submitted && !animation) ? (
                <div className="absolute inset-0 z-20 grid place-items-center bg-[#062334]/80 px-5 text-center backdrop-blur-[2px]">
                  <div>
                    <p className="text-2xl">{animation ? "🔨" : "✓"}</p>
                    <p className="mt-2 text-sm font-bold text-white">
                      {animation && animationStage
                        ? `Building: ${animationStage.buildLabel}`
                        : "All stages committed"}
                    </p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-400">
                      {animation
                        ? "Your castaway is constructing it in the middle scene."
                        : "Waiting for the reveal…"}
                    </p>
                  </div>
                </div>
              ) : null}

              {previewing ? (
                <div className="absolute inset-0 z-30 grid place-items-center bg-[#062334]/85 px-5 text-center backdrop-blur-[2px]">
                  <div>
                    <p className="text-2xl">{previewStageDone ? "✓" : "🔒"}</p>
                    <p className="mt-2 text-sm font-bold text-white">{stage.title}</p>
                    <p className="mt-1 max-w-[260px] text-[11px] leading-5 text-slate-300">
                      {previewStageDone
                        ? "This stage is already built. Go back to the current stage to keep working."
                        : `Finish ${currentStage.shortTitle} first: place ${currentStage.roleSummary} and press Commit to unlock this stage.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewStageIndex(null)}
                      className="mt-3 rounded-lg bg-cyan-200 px-3 py-1.5 text-[11px] font-bold text-[#07313b] transition hover:bg-cyan-100"
                    >
                      Back to {currentStage.shortTitle} stage
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {selectedPlacement && selectedMaterialInfo && !previewing ? (
              <div className="mt-3 rounded-xl border border-cyan-200/25 bg-cyan-950/25 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      {selectedMaterialInfo.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {selectedRoleInfo?.label ?? "Piece"}
                      {selectedSlot ? ` · ${selectedSlot.label}` : " · optional extra"}
                    </p>
                    {selectedSlot && alignmentDelta !== null ? (
                      <p
                        className={`mt-1 text-[10px] font-semibold ${
                          alignmentDelta <= 8 ? "text-emerald-300" : "text-amber-200"
                        }`}
                      >
                        {alignmentDelta <= 8
                          ? "✓ Aligned with the blueprint"
                          : `Rotate ${Math.round(alignmentDelta)}° to line up`}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => rotateSelected(-15)}
                      className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
                      title="Rotate anti-clockwise 15°"
                    >
                      ↺ 15°
                    </button>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => rotateSelected(15)}
                      className="rounded-lg border border-white/15 px-2 py-1.5 text-[10px] font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-35"
                      title="Rotate clockwise 15°"
                    >
                      ↻ 15°
                    </button>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={removeSelected}
                      className="rounded-lg border border-rose-200/25 px-2 py-1.5 text-[10px] font-semibold text-rose-100 hover:bg-rose-200/10 disabled:opacity-35"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                {!selectedSlot && !locked ? (
                  <p className="mt-2 text-[10px] text-slate-400">
                    Click a blank spot on the blueprint to move this extra there.
                  </p>
                ) : null}
              </div>
            ) : previewing ? null : (
              <p className="mt-3 text-[10px] leading-4 text-slate-500">
                Pieces snap to the blueprint slots. Pick a placed piece to rotate or remove it
                before committing the stage.
              </p>
            )}

            {previewing ? (
              <button
                type="button"
                onClick={() => setPreviewStageIndex(null)}
                className="mt-3 w-full rounded-xl border border-cyan-200/40 bg-cyan-200/10 px-4 py-3 text-sm font-bold text-cyan-50 transition hover:bg-cyan-200/20"
              >
                ← Back to {currentStage.shortTitle} stage
              </button>
            ) : (
              <button
                type="button"
                disabled={!stageComplete || locked || committing || busy}
                onClick={() => void commitStage()}
                className="mt-3 w-full rounded-xl bg-amber-200 px-4 py-3 text-sm font-extrabold text-[#33210b] shadow-lg shadow-amber-950/20 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {committing
                  ? "Committing stage…"
                  : currentStageIndex === SHELTER_FINAL_STAGE_INDEX
                    ? "Commit final stage & lock shelter"
                    : `Commit ${currentStage.shortTitle.toLowerCase()} & unlock ${nextStage?.shortTitle ?? "next stage"} →`}
              </button>
            )}
            <p className="mt-2 text-center text-[10px] text-slate-500">
              {previewing
                ? previewStageDone
                  ? "Completed stage · click Back to keep building"
                  : `Locked — finish ${currentStage.shortTitle} to unlock this stage`
                : stageComplete
                  ? `Stage complete — commit it to build & unlock ${nextStage ? nextStage.shortTitle : "the reveal"}.`
                  : `${filledBySlot.size}/${stage.slots.length} ${stage.roleSummary} placed`}
            </p>
          </section>
        </aside>
      </div>

      {/* Synchronised opponent scout flash */}
      {state.flash.active && flashOpponent && flashRemaining > 0 ? (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="shelter-pop w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-cyan-200/60 bg-[#071b25] shadow-[0_0_90px_rgba(103,232,249,.3)]">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.24em] text-cyan-200">
                  Scout flash · 2 seconds
                </p>
                <h2 className="mt-1 text-lg font-black text-white sm:text-xl">
                  {flashOpponent.name}&apos;s shelter
                </h2>
              </div>
              <div className="text-right text-[10px] text-slate-300">
                <p className="font-bold text-cyan-100">
                  Stage {Math.min(flashOpponent.stageIndex + 1, SHELTER_STAGES.length)} of{" "}
                  {SHELTER_STAGES.length}
                </p>
                <p className="mt-0.5">
                  {flashOpponent.submitted
                    ? "Shelter locked"
                    : `${Math.min(flashOpponent.stageIndex, SHELTER_STAGES.length - 1) + 0} stages built`}
                </p>
              </div>
            </div>
            <ShelterScene
              summary={summarizeShelterPlacements(flashOpponent.placements)}
              className="aspect-[16/10] w-full"
              label={`${flashOpponent.name}'s shelter scout flash`}
              flash
            />
            <div className="h-1.5 bg-white/10">
              <div
                className="h-full bg-cyan-200 transition-[width] duration-100"
                style={{ width: `${Math.min(100, (flashRemaining / 2000) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
