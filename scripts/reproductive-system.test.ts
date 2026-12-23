import assert from "node:assert/strict";

import {
  PANEL_LABELS,
  REPRODUCTIVE_PARTS,
  REPRODUCTIVE_ROUNDS,
  REPRODUCTIVE_ROUND_NAMES,
  panelImage,
  reproductivePart,
  reproductivePartsForRound,
  reproductiveRoundTitle,
} from "../lib/reproductive-system/data";
import {
  judgeReproductive,
  reproductiveTargetForTest,
  reproductiveTargetsForTest,
  type ReproductivePlacement,
} from "../lib/reproductive-system/judge";
import {
  addReproductivePlayer,
  createReproductiveRoom,
  nextReproductiveRound,
  normalizeReproductiveRoom,
  saveReproductiveBuild,
  submitReproductiveBuild,
  tickReproductiveRoom,
  toReproductiveClientState,
  validateReproductivePlacements,
} from "../lib/reproductive-system/room";
import { ROOM_DIRECTORIES } from "../lib/room-directory";

const partIds = REPRODUCTIVE_PARTS.map((part) => part.id);
assert.equal(new Set(partIds).size, partIds.length, "reproductive label IDs are unique");
assert.equal(REPRODUCTIVE_PARTS.length, 28, "28 structures cover the male and female systems");
assert.equal(REPRODUCTIVE_PARTS.filter((part) => part.panel === "male").length, 14);
assert.equal(REPRODUCTIVE_PARTS.filter((part) => part.panel === "female").length, 14);
assert.equal(REPRODUCTIVE_ROUNDS.length, 3, "three rotating rounds are configured");
assert.equal(REPRODUCTIVE_ROUND_NAMES.length, REPRODUCTIVE_ROUNDS.length);
assert.equal(
  new Set(REPRODUCTIVE_ROUNDS.flat()).size,
  REPRODUCTIVE_PARTS.length,
  "every reproductive structure appears in at least one round",
);
for (const round of REPRODUCTIVE_ROUNDS) {
  assert.equal(round.length, 10, "each round has ten labels");
  const male = round.filter((id) => reproductivePart(id).panel === "male").length;
  const female = round.filter((id) => reproductivePart(id).panel === "female").length;
  assert.equal(male, 5, "each round has five male labels");
  assert.equal(female, 5, "each round has five female labels");
  assert.ok(round.every((id) => partIds.includes(id)), "rounds only contain valid labels");
}
assert.equal(reproductivePartsForRound(1), REPRODUCTIVE_ROUNDS[0]);
assert.equal(reproductivePartsForRound(REPRODUCTIVE_ROUNDS.length + 1), REPRODUCTIVE_ROUNDS[0]);
assert.equal(reproductiveRoundTitle(1), "Foundations");
assert.equal(PANEL_LABELS.male, "Male reproductive system");
assert.equal(panelImage("male"), "/reproductive-system/male-reproductive.svg");
assert.equal(panelImage("female"), "/reproductive-system/female-reproductive.svg");

for (const part of REPRODUCTIVE_PARTS) {
  assert.ok(part.hint.length > 10, `${part.id} has a helpful hint`);
  assert.match(part.color, /^#[0-9A-Fa-f]{6}$/);
  const targets = reproductiveTargetsForTest(part.id);
  assert.ok(targets.length > 0, `${part.id} has at least one anatomical target`);
  for (const target of targets) {
    assert.ok(target.x >= 3 && target.x <= 97 && target.y >= 3 && target.y <= 97, `${part.id} target is on the panel`);
  }
}
assert.deepEqual(
  ROOM_DIRECTORIES.find((entry) => entry.id === "reproductive-system"),
  {
    id: "reproductive-system",
    path: "/funquiz?game=reproductive-system",
    nameKey: "reproductive-system-player-name",
  },
  "global join-code lookup routes to Reproductive Systems",
);
const directoryIds = ROOM_DIRECTORIES.map((entry) => entry.id);
assert.ok(
  directoryIds.indexOf("reproductive-system") === directoryIds.indexOf("position-body-parts") + 1,
  "reproductive game follows Position the Body Parts in routing",
);

const perfect = REPRODUCTIVE_PARTS.map((part) => ({ id: part.id, ...reproductiveTargetForTest(part.id) }));
const perfectResult = judgeReproductive(perfect);
assert.equal(perfectResult.score, 100);
assert.ok(perfectResult.parts.every((part) => part.score === 100));

for (const part of REPRODUCTIVE_PARTS) {
  const targets = reproductiveTargetsForTest(part.id);
  for (const target of targets) {
    const result = judgeReproductive([{ id: part.id, panel: part.panel, x: target.x, y: target.y }], [part.id]);
    assert.equal(result.score, 100, `${part.id} scores 100 on each accepted anatomical site`);
  }
}

const wrongPanel: ReproductivePlacement[] = REPRODUCTIVE_PARTS.map((part) => ({
  id: part.id,
  panel: part.panel === "male" ? "female" : "male",
  x: reproductiveTargetForTest(part.id).x,
  y: reproductiveTargetForTest(part.id).y,
}));
assert.equal(judgeReproductive(wrongPanel).score, 0, "labels on the wrong diagram score zero");
const swapped: ReproductivePlacement[] = [{ id: "uterus", panel: "male", x: 50, y: 26.5 }];
assert.equal(judgeReproductive(swapped, ["uterus"]).parts[0]?.score, 0, "a female label on the male diagram fails");

const inaccurate = perfect.map((part) => ({ ...part, x: 90, y: 90 }));
assert.ok(judgeReproductive(inaccurate).score < 20);
assert.ok(judgeReproductive(perfect.slice(0, 4)).score < 100, "missing labels reduce the average");
assert.equal(judgeReproductive([], []).score, 0);

assert.throws(
  () => validateReproductivePlacements([
    { id: "uterus", panel: "female", x: 50, y: 30 },
    { id: "uterus", panel: "female", x: 60, y: 40 },
  ]),
  /duplicate/,
);
assert.throws(
  () => validateReproductivePlacements([{ id: "uterus", panel: "female", x: 50, y: 99 }]),
  /outside/,
);
assert.throws(
  () => validateReproductivePlacements([{ id: "uterus", panel: "side", x: 50, y: 30 }]),
  /male or female/,
);
assert.throws(
  () => validateReproductivePlacements([{ id: "not-a-part", panel: "male", x: 50, y: 50 }]),
  /Invalid/,
);
assert.throws(
  () => validateReproductivePlacements([{ id: "uterus", panel: "female", x: 50, y: 30 }], ["prostate"]),
  /Invalid/,
  "placements outside the active round are rejected",
);

let room = createReproductiveRoom("host", "Host", "ABC234", 1000);
assert.equal(room.phase, "lobby");
assert.deepEqual(room.partIds, [...reproductivePartsForRound(1)]);
room = addReproductivePlayer(room, "guest", "Guest", 2000);
assert.equal(room.phase, "build", "second player automatically starts the game");
assert.equal(room.buildDeadlineAt, 2000 + 5 * 60_000);
assert.throws(
  () => addReproductivePlayer(room, "third", "Third", 2100),
  /already started/,
  "the two-player room is closed once play begins",
);

const roundPerfect = room.partIds.map((id) => ({ id, ...reproductiveTargetForTest(id) }));
const roundWrongPanel: ReproductivePlacement[] = room.partIds.map((id) => ({
  id,
  panel: reproductivePart(id).panel === "male" ? "female" : "male",
  x: 50,
  y: 50,
}));
room = saveReproductiveBuild(room, "host", roundPerfect, 3000);
room = submitReproductiveBuild(room, "host", 4000);
assert.equal(room.phase, "build", "wait for the other player to submit");
assert.throws(
  () => saveReproductiveBuild(room, "host", roundPerfect, 4500),
  /already been submitted/,
);
room = saveReproductiveBuild(room, "guest", roundWrongPanel, 5000);
room = submitReproductiveBuild(room, "guest", 6000);
assert.equal(room.phase, "finished");
assert.deepEqual(room.winnerIds, ["host"]);
assert.equal(room.players.find((player) => player.id === "guest")?.result?.score, 0);
assert.equal(toReproductiveClientState(room, "guest").builds?.length, 2);
assert.equal(toReproductiveClientState(room, "host").winnerIds[0], "host");
assert.throws(() => nextReproductiveRound(room, "guest", 6500), /host/);

room = nextReproductiveRound(room, "host", 7000);
assert.equal(room.phase, "build");
assert.equal(room.round, 2);
assert.deepEqual(room.partIds, [...reproductivePartsForRound(2)]);
assert.equal(room.buildDeadlineAt, 7000 + 5 * 60_000);
assert.notDeepEqual(reproductivePartsForRound(1), reproductivePartsForRound(2), "new rounds rotate to another label set");
assert.throws(() => nextReproductiveRound(room, "host"), /Finish the current round/);
assert.throws(() => nextReproductiveRound(createReproductiveRoom("h", "H", "ZZZ234"), "h"), /Finish the current round/);

const timedOut = tickReproductiveRoom(
  addReproductivePlayer(createReproductiveRoom("timer-host", "Timer", "DEF234", 7000), "timer-guest", "Guest", 8000),
  8000 + 5 * 60_000 + 1,
);
assert.equal(timedOut.phase, "finished", "timer judges incomplete builds at five minutes");

const legacy = {
  ...createReproductiveRoom("legacy-host", "Legacy", "GHJ234", 1000),
  partIds: undefined as unknown as typeof room.partIds,
};
assert.deepEqual(normalizeReproductiveRoom(legacy).partIds, [...reproductivePartsForRound(1)]);
assert.deepEqual(normalizeReproductiveRoom({ ...legacy, round: 3 }).partIds, [...reproductivePartsForRound(3)]);
assert.deepEqual(
  normalizeReproductiveRoom({ ...legacy, partIds: [] }).partIds,
  [...reproductivePartsForRound(1)],
  "empty room label lists fall back to the round's set",
);

console.log("reproductive-system tests passed");
