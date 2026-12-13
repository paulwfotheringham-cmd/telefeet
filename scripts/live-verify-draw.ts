import { readFileSync } from "node:fs";
import { ANIMALS } from "../lib/draw-the-animal/animals";
import { ORGANS } from "../lib/draw-the-organ/organs";

const GAME = process.env.GAME === "organ" ? "organ" : "animal";
const CONFIG =
  GAME === "organ"
    ? { path: "/api/draw-the-organ/room", file: "lib/draw-the-organ/masks.json", key: "organs", items: ORGANS }
    : { path: "/api/draw-the-animal/room", file: "lib/draw-the-animal/masks.json", key: "animals", items: ANIMALS };

const base = "https://www.games311.com";
const W = 120;
const H = 80;

type Stroke = { color: string; size: number; points: number[] };

function decode(id: string): Uint8Array {
  const masks = JSON.parse(readFileSync(CONFIG.file, "utf8")) as Record<string, Record<string, string>>;
  const bytes = Buffer.from((masks[CONFIG.key] as Record<string, string>)[id]!, "base64");
  const bits = new Uint8Array(W * H);
  for (let index = 0; index < bits.length; index++) {
    bits[index] = (bytes[index >> 3]! >> (index & 7)) & 1;
  }
  return bits;
}

function toPoint(index: number): [number, number] {
  return [
    Math.round(((index % W) / (W - 1)) * 1000),
    Math.round((Math.floor(index / W) / (H - 1)) * 1000),
  ];
}

function traceStrokes(id: string): Stroke[] {
  const bits = decode(id);
  const seen = new Uint8Array(W * H);
  const components: number[][] = [];
  for (let index = 0; index < bits.length; index++) {
    if (!bits[index] || seen[index]) continue;
    const queue = [index];
    const component: number[] = [];
    seen[index] = 1;
    while (queue.length > 0) {
      const current = queue.pop()!;
      component.push(current);
      const x = current % W;
      const y = Math.floor(current / W);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const neighbour = ny * W + nx;
          if (!bits[neighbour] || seen[neighbour]) continue;
          seen[neighbour] = 1;
          queue.push(neighbour);
        }
      }
    }
    components.push(component);
  }
  components.sort((a, b) => b.length - a.length);

  const strokes: Stroke[] = [];
  for (const component of components) {
    if (strokes.length >= 70) break;
    const remaining = new Set(component);
    const order: number[] = [];
    let current = component[0]!;
    while (remaining.size > 0) {
      remaining.delete(current);
      order.push(current);
      let best = -1;
      let bestDistance = Infinity;
      const cx = current % W;
      const cy = Math.floor(current / W);
      for (const candidate of remaining) {
        const dx = (candidate % W) - cx;
        const dy = Math.floor(candidate / W) - cy;
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = candidate;
        }
      }
      if (best < 0) break;
      current = best;
    }
    let index = 0;
    while (index < order.length && strokes.length < 70) {
      const points: number[] = [];
      const end = Math.min(order.length, index + 280);
      for (let cursor = index; cursor < end; cursor++) {
        const [x, y] = toPoint(order[cursor]!);
        points.push(x, y);
      }
      strokes.push({ color: "#0f172a", size: 8, points });
      index = end;
    }
  }
  return strokes;
}

function scribble(): Stroke[] {
  const points: number[] = [];
  for (let line = 0; line <= 48; line++) {
    const y = Math.round(20 + (line / 48) * 960);
    points.push(line % 2 === 0 ? 20 : 980, y);
  }
  return [{ color: "#0f172a", size: 22, points }];
}

async function post(path: string, body: unknown) {
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as any;
  if (!response.ok) throw new Error(`${path} ${response.status} ${JSON.stringify(json)}`);
  return json;
}

async function main() {
  const host = `live${Date.now().toString(36)}`;
  const guest = `guest${Date.now().toString(36)}`;
  const created = await post(`${CONFIG.path}`, {
    playerId: host,
    playerName: "Verifier",
    mode: "separate",
  });
  const code: string = created.state.code;
  await post(`${CONFIG.path}/join`, { code, playerId: guest, playerName: "Second" });
  const started = await post(`${CONFIG.path}/${code}/start`, { playerId: host });
  const organ: string = started.state.organ;
  const title = CONFIG.items.find((item) => item.title === organ)!;
  console.log("round target:", organ, title.id);
  const trace = traceStrokes(title.id);
  console.log("trace strokes:", trace.length, "points:", trace.reduce((sum, s) => sum + s.points.length / 2, 0));
  console.log("trace bytes:", JSON.stringify(trace).length);

  const other = process.env.DRAW_OTHER;
  const guestStrokes = other ? traceStrokes(other) : scribble();
  console.log("guest draws:", other ?? "scribble", "strokes:", guestStrokes.length);
  await post(`${CONFIG.path}/${code}/drawing`, { playerId: host, strokes: trace });
  const revealed = await post(`${CONFIG.path}/${code}/drawing`, {
    playerId: guest,
    strokes: guestStrokes,
  });
  const state = revealed.state;
  console.log("phase:", state.phase);
  console.log("scores:", JSON.stringify(state.roundScores));
  console.log("winnerIds:", JSON.stringify(state.roundWinnerIds));
  console.log("host won:", state.roundWinnerIds.includes(host), "guest won:", state.roundWinnerIds.includes(guest));
  console.log("status:", state.statusMessage);
  const hostScore = state.roundScores.find((entry: any) => entry.playerId === host)?.score ?? 0;
  const guestScore = state.roundScores.find((entry: any) => entry.playerId === guest)?.score ?? 0;
  if (!state.roundWinnerIds.includes(host) || state.roundWinnerIds.includes(guest)) {
    throw new Error("live judge picked the wrong drawing");
  }
  if (hostScore < 0.5 || hostScore - guestScore < 0.15) {
    throw new Error(`live scores too close: host=${hostScore} guest=${guestScore}`);
  }
  if (!other && guestScore > 0.3) {
    throw new Error(`scribble scored too high: guest=${guestScore}`);
  }
  console.log("LIVE DRAW JUDGE OK", code);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
