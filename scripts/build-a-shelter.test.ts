import assert from "node:assert/strict";

import {
  SHELTER_FINAL_STAGE_INDEX,
  SHELTER_INVENTORY,
  SHELTER_STAGES,
  SHELTER_STAGE_COUNT,
  buildChallenges,
  nextUnusedInventoryItem,
  rolesForMaterialInStage,
  shelterMaterial,
  type ShelterItemId,
  type ShelterRole,
} from "../lib/build-a-shelter/data";
import { judgeShelter, type ShelterPlacement } from "../lib/build-a-shelter/judge";
import {
  addShelterPlayer,
  commitShelterStage,
  createShelterRoom,
  nextShelterRound,
  saveShelterBuild,
  shelterFlashWindow,
  startShelterRound,
  submitShelterBuild,
  tickShelterRoom,
  toShelterClientState,
} from "../lib/build-a-shelter/room";
import { ROOM_DIRECTORIES } from "../lib/room-directory";

function preferredMaterial(role: ShelterRole): ShelterItemId {
  if (role === "lashing") return "twine";
  if (role === "roof-cover") return "palm-leaves";
  return "bamboo";
}

function addStagePlacements(
  existing: ShelterPlacement[],
  stageIndex: number,
): ShelterPlacement[] {
  const stage = SHELTER_STAGES[stageIndex]!;
  const next = existing.map((placement) => ({ ...placement }));
  for (const slot of stage.slots) {
    const item = nextUnusedInventoryItem(preferredMaterial(slot.role), next);
    assert.ok(item, `inventory has a piece for ${slot.id}`);
    next.push({
      id: item.id,
      itemId: item.itemId,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
      role: slot.role,
      slotId: slot.id,
      stage: stageIndex,
    });
  }
  return next;
}

function addExtra(
  existing: ShelterPlacement[],
  itemId: ShelterItemId,
  role: ShelterRole,
  x: number,
  y: number,
): ShelterPlacement[] {
  const item = nextUnusedInventoryItem(itemId, existing);
  assert.ok(item, `inventory has a spare ${itemId}`);
  return [
    ...existing,
    {
      id: item.id,
      itemId: item.itemId,
      x,
      y,
      rotation: 0,
      role,
      stage: SHELTER_FINAL_STAGE_INDEX,
    },
  ];
}

function fullShelterBuild(): ShelterPlacement[] {
  let placements: ShelterPlacement[] = [];
  for (let stageIndex = 0; stageIndex < SHELTER_STAGE_COUNT; stageIndex++) {
    placements = addStagePlacements(placements, stageIndex);
  }
  placements = addExtra(placements, "plank", "table", 52, 72);
  placements = addExtra(placements, "driftwood", "seat", 32, 76);
  placements = addExtra(placements, "crate", "storage", 68, 76);
  placements = addExtra(placements, "stones", "foundation", 20, 80);
  return placements;
}

// --- Data + inventory -------------------------------------------------------
assert.equal(SHELTER_INVENTORY.length, 37, "shelter kit has 37 pieces");
assert.equal(SHELTER_STAGE_COUNT, 5);
assert.deepEqual(
  SHELTER_STAGES.map((stage) => stage.slots.length),
  [5, 4, 5, 5, 4],
  "5 floor beams, 4 wall posts, ridge + 4 rafters, 5 covers, 4 lashings",
);
assert.equal(shelterMaterial("bamboo").count, 14);
assert.equal(SHELTER_STAGES[2]!.slots[0]!.role, "roof-ridge", "ridge beam has its own role");
assert.ok(
  SHELTER_STAGES[2]!.slots.slice(1).every((slot) => slot.role === "roof-rafter"),
  "the other roof-frame slots are rafters",
);
assert.deepEqual(rolesForMaterialInStage("bamboo", 2), ["roof-ridge", "roof-rafter"]);
assert.deepEqual(rolesForMaterialInStage("bamboo", 0), ["floor-beam"]);
assert.deepEqual(rolesForMaterialInStage("bamboo", 1), ["wall-post"]);
assert.deepEqual(rolesForMaterialInStage("palm-leaves", 3), ["roof-cover"]);
assert.deepEqual(rolesForMaterialInStage("plastic-sheet", 3), ["roof-cover"]);
assert.deepEqual(rolesForMaterialInStage("twine", 4), ["lashing"]);
assert.ok(rolesForMaterialInStage("stones", 4).includes("foundation"));
assert.ok(!rolesForMaterialInStage("stones", 0).includes("foundation"));
assert.equal(buildChallenges("shelter").length, 3);
assert.equal(buildChallenges("raft").length, 2);
assert.deepEqual(
  ROOM_DIRECTORIES.find((entry) => entry.id === "build-a-shelter"),
  {
    id: "build-a-shelter",
    path: "/funquiz?game=castaway-builder",
    nameKey: "build-a-shelter-player-name",
  },
  "global join-code lookup routes to Castaway Builder",
);

// --- Judge ------------------------------------------------------------------
const fullBuild = fullShelterBuild();
const judgeResult = judgeShelter("high-tide-camp", fullBuild);
assert.equal(judgeResult.mode, "shelter");
assert.equal(judgeResult.score, 100, "fully aligned staged shelter with extras reaches 100");
assert.equal(judgeResult.criteria.length, 5);
assert.ok(judgeResult.criteria.every((criterion) => criterion.max === 16));
assert.ok(judgeResult.bonuses.every((bonus) => bonus.earned));

const floorOnly = addStagePlacements([], 0);
const floorJudge = judgeShelter("high-tide-camp", floorOnly);
assert.ok(floorJudge.score < 100, "unfinished blueprint does not max the score");
assert.ok(floorJudge.bonuses.find((bonus) => bonus.id === "raised-floor")?.earned);
assert.equal(floorJudge.bonuses.find((bonus) => bonus.id === "dry-storage")?.earned, false);

const crooked = fullBuild.map((placement) =>
  placement.slotId === "floor-1" ? { ...placement, rotation: (placement.rotation + 90) % 360 } : placement,
);
const crookedJudge = judgeShelter("high-tide-camp", crooked);
assert.ok(
  crookedJudge.criteria.find((criterion) => criterion.id === "floor")!.score < 16,
  "a badly rotated beam loses floor points",
);
assert.ok(crookedJudge.score < judgeResult.score);

// --- Staged room lifecycle --------------------------------------------------
let room = createShelterRoom("host", " Host ", "ABC234", "shelter", 1000);
assert.equal(room.phase, "lobby");
assert.equal(room.roundStartedAt, null);
assert.equal(room.players[0]!.stageIndex, 0);
room = addShelterPlayer(room, "guest", "Guest", 2000);
assert.equal(room.phase, "build", "joining player two starts the round automatically");
assert.equal(room.buildDeadlineAt, 2000 + 5 * 60_000);
assert.equal(room.roundStartedAt, 2000);

const hostFloor = addStagePlacements([], 0);
room = saveShelterBuild(room, "host", hostFloor, 3000);
const guestView = toShelterClientState(room, "guest", 3500);
assert.equal(guestView.you.placements.length, 0);
assert.equal(guestView.builds, null, "builds are private while the round is live");
assert.ok(
  !JSON.stringify(guestView).includes('"slotId":"floor-1"'),
  "a rival's placements never leak through normal polling",
);
assert.equal(guestView.flash.active, false);
assert.equal(guestView.flash.snapshots, null);

assert.throws(
  () => commitShelterStage(room, "host", hostFloor.slice(0, 3), 3600),
  /Complete 5 floor beams/,
  "stage cannot be committed before every required slot is filled",
);
const futureBamboo = nextUnusedInventoryItem("bamboo", hostFloor)!;
assert.throws(
  () =>
    saveShelterBuild(
      room,
      "host",
      [
        ...hostFloor,
        {
          id: futureBamboo.id,
          itemId: futureBamboo.itemId,
          x: 18,
          y: 52,
          rotation: 90,
          role: "wall-post",
          slotId: "wall-1",
          stage: 1,
        },
      ],
      3600,
    ),
  /not open yet/,
  "future-stage pieces cannot be placed early",
);
assert.throws(
  () => saveShelterBuild(room, "host", addExtra(hostFloor, "plank", "table", 50, 50), 3600),
  /not open yet|final finishing stage/,
  "extras only unlock in the final stage",
);

room = commitShelterStage(room, "host", hostFloor, 4000);
assert.equal(room.players.find((player) => player.id === "host")!.stageIndex, 1);
assert.equal(room.phase, "build");

let hostBuild = hostFloor;
assert.throws(
  () =>
    saveShelterBuild(
      room,
      "host",
      hostBuild.map((placement, index) => (index === 0 ? { ...placement, rotation: 90 } : placement)),
      4500,
    ),
  /Committed stages are locked/,
  "committed floor beams are locked",
);
assert.throws(
  () => saveShelterBuild(room, "host", hostBuild.slice(1), 4500),
  /Committed stages are locked/,
  "committed pieces cannot be removed",
);

for (let stageIndex = 1; stageIndex < SHELTER_STAGE_COUNT; stageIndex++) {
  hostBuild = addStagePlacements(hostBuild, stageIndex);
  if (stageIndex === SHELTER_FINAL_STAGE_INDEX) {
    hostBuild = addExtra(hostBuild, "plank", "table", 50, 74);
    hostBuild = addExtra(hostBuild, "driftwood", "seat", 32, 76);
    hostBuild = addExtra(hostBuild, "crate", "storage", 68, 76);
    hostBuild = addExtra(hostBuild, "stones", "foundation", 20, 80);
  }
  room = commitShelterStage(room, "host", hostBuild, 5000 + stageIndex * 1000);
}

assert.equal(room.players.find((player) => player.id === "host")!.submitted, true);
assert.equal(room.players.find((player) => player.id === "host")!.stageIndex, SHELTER_STAGE_COUNT);
assert.equal(room.phase, "build", "round waits for the other player to finish");
assert.equal(toShelterClientState(room, "guest", 8000).builds, null);
assert.throws(
  () => saveShelterBuild(room, "host", hostBuild, 8500),
  /already been submitted/,
);

let guestBuild: ShelterPlacement[] = [];
for (let stageIndex = 0; stageIndex < SHELTER_STAGE_COUNT; stageIndex++) {
  guestBuild = addStagePlacements(guestBuild, stageIndex);
  if (stageIndex === SHELTER_FINAL_STAGE_INDEX) {
    guestBuild = addExtra(guestBuild, "plank", "table", 50, 74);
    guestBuild = addExtra(guestBuild, "driftwood", "seat", 32, 76);
    guestBuild = addExtra(guestBuild, "crate", "storage", 68, 76);
    guestBuild = addExtra(guestBuild, "stones", "foundation", 20, 80);
  }
  room = commitShelterStage(room, "guest", guestBuild, 9000 + stageIndex * 1000);
}

assert.equal(room.phase, "finished");
assert.equal(room.players.filter((player) => player.result).length, 2);
const finishedGuestView = toShelterClientState(room, "guest", 15_000);
assert.equal(finishedGuestView.builds?.length, 2);
assert.equal(finishedGuestView.you.result?.score, 100);
assert.equal(finishedGuestView.flash.snapshots, null);

// --- Flash window timing ----------------------------------------------------
let flashRoom = createShelterRoom("host", "Host", "FLASH2", "shelter", 500);
flashRoom = addShelterPlayer(flashRoom, "guest", "Guest", 1000);
flashRoom = saveShelterBuild(flashRoom, "host", addStagePlacements([], 0), 1500);

const beforeFlash = toShelterClientState(flashRoom, "guest", 60_999);
assert.equal(beforeFlash.flash.active, false);
assert.equal(beforeFlash.flash.nextAt, 61_000);
assert.equal(beforeFlash.flash.snapshots, null);
assert.ok(!JSON.stringify(beforeFlash).includes('"slotId":"floor-1"'));

const duringFlash = toShelterClientState(flashRoom, "guest", 61_000);
assert.equal(duringFlash.flash.active, true);
assert.equal(duringFlash.flash.endsAt, 63_000);
assert.equal(duringFlash.flash.nextAt, 121_000);
assert.equal(duringFlash.flash.snapshots?.length, 1);
assert.equal(duringFlash.flash.snapshots?.[0]?.name, "Host");
assert.equal(duringFlash.flash.snapshots?.[0]?.placements.length, 5);
assert.equal(duringFlash.flash.snapshots?.[0]?.placements[0]?.slotId, "floor-1");

const lateFlash = toShelterClientState(flashRoom, "guest", 62_999);
assert.equal(lateFlash.flash.active, true);
const afterFlash = toShelterClientState(flashRoom, "guest", 63_000);
assert.equal(afterFlash.flash.active, false);
assert.equal(afterFlash.flash.nextAt, 121_000);
assert.equal(afterFlash.flash.snapshots, null);
assert.ok(!JSON.stringify(afterFlash).includes('"slotId":"floor-1"'));
assert.equal(shelterFlashWindow(flashRoom, 121_000).active, true);
assert.equal(shelterFlashWindow(flashRoom, 121_000).endsAt, 123_000);

// --- Timeout, next round and raft compatibility ----------------------------
let timeoutRoom = createShelterRoom("host", "Host", "TIME22", "shelter", 100);
timeoutRoom = addShelterPlayer(timeoutRoom, "guest", "Guest", 1000);
const partialFloor = addStagePlacements([], 0).slice(0, 2);
timeoutRoom = saveShelterBuild(timeoutRoom, "host", partialFloor, 2000);
const timedOut = tickShelterRoom(timeoutRoom, timeoutRoom.buildDeadlineAt! + 1);
assert.equal(timedOut.phase, "finished");
assert.equal(timedOut.players.filter((player) => player.result).length, 2);
assert.ok(timedOut.players.find((player) => player.id === "host")!.result!.score > 0);

const next = nextShelterRound(room, "host", "shelter", 20_000);
assert.equal(next.phase, "build");
assert.equal(next.roundStartedAt, 20_000);
assert.ok(next.players.every((player) => player.stageIndex === 0 && !player.submitted && player.placements.length === 0));
assert.throws(() => nextShelterRound(room, "guest"), /Only the host/);
assert.throws(() => startShelterRound(room, "guest"), /Only the host/);

// Raft uses the classic free-form validator and judge.
let raftRoom = createShelterRoom("host", "Host", "RAFT22", "raft", 100);
raftRoom = addShelterPlayer(raftRoom, "guest", "Guest", 200);
const raftPlacements: ShelterPlacement[] = [
  { id: "bamboo-1", itemId: "bamboo", x: 35, y: 60, rotation: 0 },
  { id: "bamboo-2", itemId: "bamboo", x: 45, y: 62, rotation: 90 },
  { id: "driftwood-1", itemId: "driftwood", x: 55, y: 64, rotation: 0 },
  { id: "twine-1", itemId: "twine", x: 46, y: 60, rotation: 0 },
  { id: "plank-1", itemId: "plank", x: 50, y: 58, rotation: 0 },
  { id: "bamboo-3", itemId: "bamboo", x: 80, y: 60, rotation: 90 },
  { id: "crate-1", itemId: "crate", x: 50, y: 66, rotation: 0 },
  { id: "plastic-sheet-1", itemId: "plastic-sheet", x: 52, y: 67, rotation: 0 },
];
const raftJudge = judgeShelter("lagoon-crossing", raftPlacements);
assert.equal(raftJudge.mode, "raft");
assert.ok(raftJudge.score > 0);
assert.ok(raftJudge.bonuses.every((bonus) => bonus.earned));

raftRoom = saveShelterBuild(raftRoom, "host", raftPlacements, 300);
raftRoom = submitShelterBuild(raftRoom, "host", 400);
assert.equal(raftRoom.phase, "build");
raftRoom = saveShelterBuild(raftRoom, "guest", raftPlacements.slice(0, 3), 500);
raftRoom = submitShelterBuild(raftRoom, "guest", 600);
assert.equal(raftRoom.phase, "finished");
assert.equal(toShelterClientState(raftRoom, "host", 700).builds?.length, 2);

assert.throws(() => addShelterPlayer(room, "late", "Late"), /already started/);
assert.throws(() => addShelterPlayer(flashRoom, "late", "Late"), /already started/);

console.log("build-a-shelter tests passed");
