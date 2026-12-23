import assert from "node:assert/strict";

import {
  BODY_PARTS,
  BODY_PART_REGIONS,
  BODY_PART_ROUND_NAMES,
  BODY_PART_ROUNDS,
  BODY_REGIONS,
  bodyPartRoundTitle,
  bodyPartsForRound,
} from "../lib/position-body-parts/data";
import {
  bodyTargetForTest,
  bodyTargetsForTest,
  judgeBodyParts,
} from "../lib/position-body-parts/judge";
import {
  addBodyPartsPlayer,
  createBodyPartsRoom,
  nextBodyPartsRound,
  normalizeBodyPartsRoom,
  saveBodyPartsBuild,
  submitBodyPartsBuild,
  tickBodyPartsRoom,
  toBodyPartsClientState,
  validateBodyPartPlacements,
} from "../lib/position-body-parts/room";
import { ROOM_DIRECTORIES } from "../lib/room-directory";

const partIds = BODY_PARTS.map((part) => part.id);
assert.equal(new Set(partIds).size, partIds.length, "body part IDs are unique");
assert.equal(BODY_PARTS.length, 95, "pool covers the full body across systems");
assert.equal(BODY_PART_ROUNDS.length, 10, "ten system rounds are configured");
assert.equal(BODY_PART_ROUND_NAMES.length, BODY_PART_ROUNDS.length);
assert.equal(
  new Set(BODY_PART_ROUNDS.flat()).size,
  BODY_PARTS.length,
  "every body part appears in at least one system round",
);
for (const round of BODY_PART_ROUNDS) {
  assert.ok(round.length >= 10, "each round has a full set of parts");
  assert.ok(round.every((id) => partIds.includes(id)), "rounds only contain valid parts");
}
assert.equal(bodyPartsForRound(1), BODY_PART_ROUNDS[0]);
assert.equal(bodyPartsForRound(BODY_PART_ROUNDS.length + 1), BODY_PART_ROUNDS[0]);
assert.equal(bodyPartRoundTitle(1), "Nervous & sensory");

assert.equal(BODY_REGIONS.length, 13, "zoomed front and back regions are available");
const regionIds = new Set(BODY_REGIONS.map((region) => region.id));
assert.equal(Object.keys(BODY_PART_REGIONS).length, BODY_PARTS.length, "every part maps to a zoom region");
for (const part of BODY_PARTS) {
  assert.ok(regionIds.has(BODY_PART_REGIONS[part.id]), `${part.id} has a valid zoom region`);
  assert.ok(bodyTargetsForTest(part.id).length > 0, `${part.id} has at least one anatomical target`);
}
assert.equal(BODY_PART_REGIONS.scapula, "back-shoulders");
for (const id of ["spine", "sacrum", "coccyx", "spinal-cord"] as const) {
  assert.equal(BODY_PART_REGIONS[id], "back-spine");
}
for (const id of ["calcaneus", "achilles-tendon"] as const) {
  assert.equal(BODY_PART_REGIONS[id], "back-ankle");
}
for (const region of BODY_REGIONS.filter((entry) => entry.image)) {
  assert.match(region.image ?? "", /body-board-back\.svg$/, "back-view regions use the neutral back board");
}
assert.deepEqual(
  ROOM_DIRECTORIES.find((entry) => entry.id === "position-body-parts"),
  {
    id: "position-body-parts",
    path: "/funquiz?game=position-body-parts",
    nameKey: "position-body-parts-player-name",
  },
  "global join-code lookup routes to Position the Body Parts",
);

const perfect = BODY_PARTS.map((part) => ({ id: part.id, ...bodyTargetForTest(part.id) }));
const perfectResult = judgeBodyParts(perfect);
assert.equal(perfectResult.score, 100);
assert.ok(perfectResult.parts.every((part) => part.score === 100));

for (const part of BODY_PARTS) {
  const targets = bodyTargetsForTest(part.id);
  for (const target of targets) {
    const result = judgeBodyParts([{ id: part.id, x: target.x, y: target.y }], [part.id]);
    assert.equal(result.score, 100, `${part.id} scores 100 on each accepted anatomical site`);
  }
}

const inaccurate = perfect.map((part) => ({ ...part, x: 90, y: 90 }));
assert.ok(judgeBodyParts(inaccurate).score < 20);
assert.ok(judgeBodyParts(perfect.slice(0, 4)).score < 100, "missing parts reduce the average");
assert.equal(judgeBodyParts([], []).score, 0);

assert.throws(
  () => validateBodyPartPlacements([{ id: "brain", x: 20, y: 20 }, { id: "brain", x: 30, y: 30 }]),
  /duplicate/,
);
assert.throws(() => validateBodyPartPlacements([{ id: "heart", x: 99, y: 50 }]), /outside/);
assert.throws(() => validateBodyPartPlacements([{ id: "not-a-part", x: 50, y: 50 }]), /Invalid/);
assert.throws(
  () => validateBodyPartPlacements([{ id: "brain", x: 50, y: 10 }], ["heart"]),
  /Invalid/,
  "placements outside the active round are rejected",
);

let room = createBodyPartsRoom("host", "Host", "ABC234", 1000);
assert.equal(room.phase, "lobby");
assert.deepEqual(room.partIds, [...bodyPartsForRound(1)]);
const roundPerfect = room.partIds.map((id) => ({ id, ...bodyTargetForTest(id) }));
const roundInaccurate = room.partIds.map((id) => ({ id, x: 90, y: 90 }));
room = addBodyPartsPlayer(room, "guest", "Guest", 2000);
assert.equal(room.phase, "build", "second player automatically starts the game");
assert.equal(room.buildDeadlineAt, 2000 + 5 * 60_000);

room = saveBodyPartsBuild(room, "host", roundPerfect, 3000);
room = submitBodyPartsBuild(room, "host", 4000);
assert.equal(room.phase, "build", "wait for the other player to submit");
room = saveBodyPartsBuild(room, "guest", roundInaccurate, 5000);
room = submitBodyPartsBuild(room, "guest", 6000);
assert.equal(room.phase, "finished");
assert.deepEqual(room.winnerIds, ["host"]);
assert.equal(toBodyPartsClientState(room, "guest").builds?.length, 2);

room = nextBodyPartsRound(room, "host", 7000);
assert.equal(room.phase, "build");
assert.equal(room.round, 2);
assert.deepEqual(room.partIds, [...bodyPartsForRound(2)]);
assert.equal(room.buildDeadlineAt, 7000 + 5 * 60_000);
assert.notDeepEqual(bodyPartsForRound(1), bodyPartsForRound(2), "new rounds rotate to another system set");
assert.throws(() => nextBodyPartsRound(room, "host"), /Finish the current round/);
assert.throws(() => nextBodyPartsRound(createBodyPartsRoom("h", "H", "ZZZ234"), "h"));
const timedOut = tickBodyPartsRoom(
  addBodyPartsPlayer(createBodyPartsRoom("timer-host", "Timer", "DEF234", 7000), "timer-guest", "Guest", 8000),
  8000 + 5 * 60_000 + 1,
);
assert.equal(timedOut.phase, "finished", "timer judges incomplete builds at five minutes");

const legacy = {
  ...createBodyPartsRoom("legacy-host", "Legacy", "GHJ234", 1000),
  partIds: undefined as unknown as typeof room.partIds,
};
assert.deepEqual(normalizeBodyPartsRoom(legacy).partIds, [...bodyPartsForRound(1)]);
assert.deepEqual(normalizeBodyPartsRoom({ ...legacy, round: 3 }).partIds, [...bodyPartsForRound(3)]);
assert.deepEqual(
  normalizeBodyPartsRoom({ ...legacy, partIds: [] }).partIds,
  [...bodyPartsForRound(1)],
  "empty room part lists fall back to the round's set",
);

console.log("position-body-parts tests passed");
