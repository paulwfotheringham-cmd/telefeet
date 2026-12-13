export type JudgeStroke = {
  color: string;
  size: number;
  points: number[];
};

type PointMask = Record<string, string>;

export type ShapeJudgeOptions = {
  width: number;
  height: number;
  /** Base64 bitmasks, keyed by item id. */
  masks: PointMask;
  /** Title (as shown in the game) to mask id. */
  titles: Map<string, string>;
  /**
   * "line" masks already contain the picture outline. "fill" masks contain the
   * solid silhouette, so the outline is derived from them.
   */
  maskKind?: "line" | "fill";
  /** Highest distance (in mask pixels) that still counts as a match. */
  tolerance?: number;
  /** Below this score nobody scores a point. */
  minScore?: number;
  /** Scores within this margin are treated as too close to call. */
  tieMargin?: number;
  /** Keep the drawing's aspect ratio when fitting it to the reference. */
  lockAspect?: boolean;
};

export type ShapeScore = { playerId: string; score: number };

type Prepared = {
  points: number[];
  distance: Float32Array;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const INF = 1e9;

function unpack(packed: string, width: number, height: number): Uint8Array {
  const bytes = Buffer.from(packed, "base64");
  const bits = new Uint8Array(width * height);
  for (let index = 0; index < bits.length; index++) {
    bits[index] = (bytes[index >> 3]! >> (index & 7)) & 1;
  }
  return bits;
}

function outline(bits: Uint8Array, width: number, height: number): number[] {
  const points: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (!bits[index]) continue;
      const border =
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        !bits[index - 1] ||
        !bits[index + 1] ||
        !bits[index - width] ||
        !bits[index + width];
      if (border) points.push(index);
    }
  }
  return points;
}

/** Two-pass chamfer distance transform in pixels. */
function distanceField(target: Uint8Array, width: number, height: number): Float32Array {
  const distance = new Float32Array(width * height);
  for (let index = 0; index < distance.length; index++) {
    distance[index] = target[index] ? 0 : INF;
  }
  const diagonal = Math.SQRT2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      let best = distance[index]!;
      if (x > 0) best = Math.min(best, distance[index - 1]! + 1);
      if (y > 0) {
        best = Math.min(best, distance[index - width]! + 1);
        if (x > 0) best = Math.min(best, distance[index - width - 1]! + diagonal);
        if (x < width - 1) best = Math.min(best, distance[index - width + 1]! + diagonal);
      }
      distance[index] = best;
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const index = y * width + x;
      let best = distance[index]!;
      if (x < width - 1) best = Math.min(best, distance[index + 1]! + 1);
      if (y < height - 1) {
        best = Math.min(best, distance[index + width]! + 1);
        if (x < width - 1) best = Math.min(best, distance[index + width + 1]! + diagonal);
        if (x > 0) best = Math.min(best, distance[index + width - 1]! + diagonal);
      }
      distance[index] = best;
    }
  }
  return distance;
}

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.round(fraction * (sorted.length - 1))),
  );
  return sorted[index]!;
}

export function createShapeJudge(options: ShapeJudgeOptions) {
  const {
    width,
    height,
    masks,
    titles,
    maskKind = "line",
    tolerance = 2.6,
    minScore = 0.3,
    tieMargin = 0.02,
    lockAspect = false,
  } = options;

  const prepared = new Map<string, Prepared>();
  for (const [id, packed] of Object.entries(masks)) {
    const bits = unpack(packed, width, height);
    let points: number[];
    if (maskKind === "line") {
      points = [];
      for (let index = 0; index < bits.length; index++) if (bits[index]) points.push(index);
    } else {
      points = outline(bits, width, height);
    }
    if (points.length === 0) continue;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (const index of points) {
      const x = index % width;
      const y = Math.floor(index / width);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const edgeBits = new Uint8Array(width * height);
    for (const index of points) edgeBits[index] = 1;
    prepared.set(id, {
      points,
      distance: distanceField(edgeBits, width, height),
      minX,
      minY,
      maxX,
      maxY,
    });
  }

  function strokePathLength(strokes: JudgeStroke[]): number {
    let total = 0;
    for (const stroke of strokes) {
      if (stroke.color.toLowerCase() === "#f8fafc") continue;
      for (let index = 2; index + 1 < stroke.points.length; index += 2) {
        total += Math.hypot(
          stroke.points[index]! - stroke.points[index - 2]!,
          stroke.points[index + 1]! - stroke.points[index - 1]!,
        );
      }
    }
    return total;
  }

  function rasterize(strokes: JudgeStroke[]): Uint8Array {
    const grid = new Uint8Array(width * height);
    for (const stroke of strokes) {
      if (stroke.color.toLowerCase() === "#f8fafc") continue;
      const radius = Math.max(1, Math.round((stroke.size / 1000) * width));
      const radiusSquared = radius * radius;
      for (let index = 0; index + 1 < stroke.points.length; index += 2) {
        const x = Math.round((stroke.points[index]! / 1000) * (width - 1));
        const y = Math.round((stroke.points[index + 1]! / 1000) * (height - 1));
        if (index >= 2) {
          const previousX = Math.round((stroke.points[index - 2]! / 1000) * (width - 1));
          const previousY = Math.round((stroke.points[index - 1]! / 1000) * (height - 1));
          const steps = Math.max(Math.abs(x - previousX), Math.abs(y - previousY));
          for (let step = 0; step <= steps; step++) {
            const t = steps === 0 ? 0 : step / steps;
            const cx = Math.round(previousX + (x - previousX) * t);
            const cy = Math.round(previousY + (y - previousY) * t);
            for (let dy = -radius; dy <= radius; dy++) {
              for (let dx = -radius; dx <= radius; dx++) {
                if (dx * dx + dy * dy > radiusSquared) continue;
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx >= 0 && ny >= 0 && nx < width && ny < height) grid[ny * width + nx] = 1;
              }
            }
          }
        } else {
          for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              if (dx * dx + dy * dy > radiusSquared) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && ny >= 0 && nx < width && ny < height) grid[ny * width + nx] = 1;
            }
          }
        }
      }
    }
    return grid;
  }

  function evaluateId(id: string, strokes: JudgeStroke[]): number {
    const template = prepared.get(id);
    if (!template || template.points.length === 0) return 0;

    const base = rasterize(strokes);
    const ink: number[] = [];
    const xs: number[] = [];
    const ys: number[] = [];
    for (let index = 0; index < base.length; index++) {
      if (!base[index]) continue;
      ink.push(index);
      xs.push(index % width);
      ys.push(Math.floor(index / width));
    }
    if (ink.length === 0) return 0;

    const sortedX = xs.sort((a, b) => a - b);
    const sortedY = ys.sort((a, b) => a - b);
    const lowX = percentile(sortedX, 0.02);
    const highX = percentile(sortedX, 0.98);
    const lowY = percentile(sortedY, 0.02);
    const highY = percentile(sortedY, 0.98);
    const inkWidth = Math.max(3, highX - lowX);
    const inkHeight = Math.max(3, highY - lowY);
    const inkCenterX = (lowX + highX) / 2;
    const inkCenterY = (lowY + highY) / 2;
    const templateCenterX = (template.minX + template.maxX) / 2;
    const templateCenterY = (template.minY + template.maxY) / 2;
    const templateWidth = Math.max(3, template.maxX - template.minX);
    const templateHeight = Math.max(3, template.maxY - template.minY);

    const scales = [0.9, 1, 1.1];
    const offsets: Array<[number, number]> = [
      [0, 0],
      [0.04 * width, 0],
      [-0.04 * width, 0],
      [0, 0.04 * height],
      [0, -0.04 * height],
    ];

    let best = 0;
    // Players often draw a picture facing the other way, and some organs are
    // just as valid mirrored (a heart pointing left or right). Try both axes.
    const flips: Array<[number, number]> = [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (const factor of scales) {
      const freeX = (templateWidth / inkWidth) * factor;
      const freeY = (templateHeight / inkHeight) * factor;
      const scaleX = lockAspect ? (freeX + freeY) / 2 : freeX;
      const scaleY = lockAspect ? (freeX + freeY) / 2 : freeY;
      for (const [offsetX, offsetY] of offsets) {
        for (const [flipX, flipY] of flips) {
          const grid = new Uint8Array(width * height);
          for (const index of ink) {
            const x = index % width;
            const y = Math.floor(index / width);
            const mapX = (value: number) =>
              Math.round(templateCenterX + flipX * (value - inkCenterX) * scaleX + offsetX);
            const mapY = (value: number) =>
              Math.round(templateCenterY + flipY * (value - inkCenterY) * scaleY + offsetY);
            const left = mapX(x);
            const right = mapX(x + 1);
            const top = mapY(y);
            const bottom = mapY(y + 1);
            const x0 = Math.max(0, Math.min(width - 1, Math.min(left, right)));
            const x1 = Math.max(0, Math.min(width - 1, Math.max(left, right)));
            const y0 = Math.max(0, Math.min(height - 1, Math.min(top, bottom)));
            const y1 = Math.max(0, Math.min(height - 1, Math.max(top, bottom)));
            for (let py = y0; py <= y1; py++) {
              for (let px = x0; px <= x1; px++) grid[py * width + px] = 1;
            }
          }

          let inkCount = 0;
          let precisionSum = 0;
          for (let index = 0; index < grid.length; index++) {
            if (!grid[index]) continue;
            inkCount += 1;
            precisionSum += Math.exp(-template.distance[index]! / tolerance);
          }
          if (inkCount === 0) continue;

          const inkDistance = distanceField(grid, width, height);
          let recallSum = 0;
          for (const index of template.points) {
            recallSum += Math.exp(-inkDistance[index]! / tolerance);
          }
          const precision = precisionSum / inkCount;
          const recall = recallSum / template.points.length;
          if (precision + recall === 0) continue;
          const f1 = (2 * precision * recall) / (precision + recall);
          if (f1 > best) best = f1;
        }
      }
    }

    // Scribbles cover the whole frame: their total line length is far longer
    // than any real drawing of the picture. Compare the pen centre line with
    // the reference outline so the thickness of the pen does not matter.
    const pathPixels = strokePathLength(strokes) * ((width - 1) / 1000);
    const expected = Math.max(12, template.points.length);
    const ratio = pathPixels / expected;
    const lengthPenalty = Math.min(1, 1.35 / Math.max(0.001, ratio));
    return Math.max(0, Math.min(1, best * lengthPenalty));
  }

  function scoreDrawing(title: string, strokes: JudgeStroke[]): number {
    const id = titles.get(title);
    return id ? evaluateId(id, strokes) : 0;
  }

  function compareDrawings(
    title: string,
    drawings: Array<{ playerId: string; strokes: JudgeStroke[] }>,
  ): { scores: ShapeScore[]; winnerIds: string[] } {
    const scores = drawings.map((drawing) => ({
      playerId: drawing.playerId,
      score: scoreDrawing(title, drawing.strokes),
    }));
    const best = Math.max(0, ...scores.map((entry) => entry.score));
    const winnerIds =
      best < minScore
        ? []
        : scores.filter((entry) => best - entry.score <= tieMargin).map((entry) => entry.playerId);
    return { scores, winnerIds };
  }

  return { scoreDrawing, compareDrawings };
}
