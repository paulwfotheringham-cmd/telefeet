import assert from "node:assert/strict";
import { compareDrawings, scoreDrawing } from "../lib/draw-the-animal/judge";
import masksFile from "../lib/draw-the-animal/masks.json";
import { mirrorStrokes, moveStrokes, scribble, traceMask } from "./draw-test-helpers";
import { ANIMAL_ROUNDS, ANIMALS } from "../lib/draw-the-animal/animals";
import {
  addDrawPlayer,
  createDrawRoom,
  startDrawGame,
  submitDrawing,
  tickDrawRoom,
  toDrawClientState,
  REVEAL_MS,
} from "../lib/draw-the-animal/room";

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const stroke = { color: "#0f172a", size: 8, points: [10, 10, 40, 80] };

assert.equal(new Set(ANIMALS.map((animal) => animal.id)).size, ANIMALS.length);
assert.equal(new Set(ANIMALS.map((animal) => animal.title)).size, ANIMALS.length);
assert.equal(ANIMAL_ROUNDS, 20);
assert.ok(ANIMALS.length >= ANIMAL_ROUNDS);
for (const title of ["Cat", "Elephant", "Giraffe", "Penguin", "Octopus", "Shark"]) {
  assert.ok(ANIMALS.some((animal) => animal.title === title), title);
}

let room = createDrawRoom("host", "Alex", "ABCDEF", "separate", 1_000);
room = addDrawPlayer(room, "guest", "Sam");
room = startDrawGame(room, "host", mulberry32(4), 2_000);
assert.equal(room.organs.length, ANIMAL_ROUNDS);
assert.equal(new Set(room.organs).size, ANIMAL_ROUNDS);
const hidden = toDrawClientState(room, "guest");
assert.equal(hidden.boards.length, 0);
assert.equal(hidden.organ, room.organs[0]);

room = submitDrawing(room, "host", [stroke], 3_000);
const stillHidden = toDrawClientState(room, "guest");
assert.equal(stillHidden.boards.length, 0);
assert.equal(stillHidden.phase, "draw");
room = submitDrawing(room, "guest", [stroke], 3_100);
const revealed = toDrawClientState(room, "guest");
assert.equal(revealed.phase, "reveal");
assert.equal(revealed.boards.length, 2);
assert.equal(revealed.roundScores.length, 2);
assert.equal(room.players[0]?.score, room.players[1]?.score);
assert.match(revealed.statusMessage ?? "", /closer|close/);
const after = tickDrawRoom(room, 4_100 + REVEAL_MS);
assert.equal(after.phase, "draw");
assert.equal(after.turnIndex, 1);
assert.notEqual(after.organs[1], after.organs[0]);

assert.throws(() => submitDrawing(after, "host", [], 9_000), /Draw something before you submit/);

const traced = traceMask(masksFile.animals, "cat");
assert.ok(scoreDrawing("Cat", traced) > 0.5);
assert.ok(scoreDrawing("Cat", traced) > scoreDrawing("Cat", scribble()) + 0.15);
assert.ok(scoreDrawing("Cat", scribble()) < 0.3);
assert.ok(scoreDrawing("Cat", traced) > scoreDrawing("Cat", traceMask(masksFile.animals, "fish")) + 0.2);

const contest = compareDrawings("Cat", [
  { playerId: "artist", strokes: traced },
  { playerId: "scribbler", strokes: scribble() },
]);
assert.deepEqual(contest.winnerIds, ["artist"]);
assert.ok(contest.scores[0]!.score > contest.scores[1]!.score + 0.2);

const junk = compareDrawings("Cat", [
  { playerId: "one", strokes: scribble() },
  { playerId: "two", strokes: scribble() },
]);
assert.deepEqual(junk.winnerIds, []);

const moved = compareDrawings("Cat", [
  { playerId: "centred", strokes: traced },
  { playerId: "shifted", strokes: moveStrokes(traced, 30, 20, 0.9) },
]);
assert.ok(Math.abs(moved.scores[0]!.score - moved.scores[1]!.score) < 0.08);

const mirrored = compareDrawings("Cat", [
  { playerId: "left", strokes: traced },
  { playerId: "right", strokes: mirrorStrokes(traced) },
]);
assert.ok(Math.abs(mirrored.scores[0]!.score - mirrored.scores[1]!.score) < 0.08);


{
  let four = createDrawRoom("host", "Alex", "FOUR01", "separate", 1_000);
  four = addDrawPlayer(four, "p2", "Sam");
  four = addDrawPlayer(four, "p3", "Jo");
  four = addDrawPlayer(four, "p4", "Kim");
  assert.equal(four.players.length, 4);
  assert.throws(() => addDrawPlayer(four, "p5", "Extra"), /full/i);
  four = startDrawGame(four, "host", mulberry32(9), 2_000);
  assert.equal(four.phase, "draw");
  const mark = { color: "#0f172a", size: 8, points: [10, 10, 40, 80] };
  four = submitDrawing(four, "host", [mark], 3_000);
  four = submitDrawing(four, "p2", [mark], 3_100);
  four = submitDrawing(four, "p3", [mark], 3_200);
  assert.equal(four.phase, "draw");
  four = submitDrawing(four, "p4", [mark], 3_300);
  const view = toDrawClientState(four, "host");
  assert.equal(view.phase, "reveal");
  assert.equal(view.boards.length, 4);
  assert.equal(view.roundScores.length, 4);
  console.log("draw-the-animal four-player OK");
}

console.log("draw-the-animal.test.ts OK");
