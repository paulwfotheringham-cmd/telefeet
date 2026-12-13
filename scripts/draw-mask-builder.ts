import { writeFileSync } from "node:fs";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "@playwright/test";

export const MASK_WIDTH = 120;
export const MASK_HEIGHT = 80;
const SCALE = 4;
/** Colour difference (0-255) that counts as a visible outline in the picture. */
const EDGE_THRESHOLD = 16;

type MaskItem = { id: string; title: string };

function pack(bits: number[]): string {
  const bytes = Buffer.alloc(Math.ceil(bits.length / 8));
  bits.forEach((bit, index) => {
    if (bit) bytes[index >> 3] |= 1 << (index & 7);
  });
  return bytes.toString("base64");
}

/**
 * Renders every picture and stores the visible outlines (all colour
 * boundaries), not the solid silhouette. That is what players actually draw,
 * so the judge can line the drawing up with the answer.
 */
export async function buildDrawMasks(options: {
  items: ReadonlyArray<MaskItem>;
  picture: (title: string) => ReactElement;
  output: string;
  /** Property name used in the JSON file (animals, countries, ...). */
  key: string;
}) {
  const { items, picture, output, key } = options;
  const browser = await chromium.launch({ headless: true, channel: "chrome" });
  const page = await browser.newPage();
  const masks: Record<string, string> = {};

  try {
    for (const item of items) {
      const svg = renderToStaticMarkup(picture(item.title));
      if (!svg.includes("<svg")) throw new Error(`No picture for ${item.title}`);
      await page.setContent(
        `<!doctype html><body style="margin:0;background:#f8fafc">${svg}</body>`,
      );
      const bits = await page.evaluate(
        ({ width, height, scale, threshold }) => {
          const source = document.querySelector("svg");
          if (!source) throw new Error("missing svg");
          const sourceWidth = width * scale;
          const sourceHeight = height * scale;
          source.setAttribute("width", String(sourceWidth));
          source.setAttribute("height", String(sourceHeight));
          const xml = new XMLSerializer().serializeToString(source);
          const image = new Image();
          const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
          return new Promise<number[]>((resolve, reject) => {
            const guard = setTimeout(() => reject(new Error("svg render timed out")), 15000);
            image.onload = () => {
              clearTimeout(guard);
              const canvas = document.createElement("canvas");
              canvas.width = sourceWidth;
              canvas.height = sourceHeight;
              const context = canvas.getContext("2d");
              if (!context) {
                reject(new Error("no canvas"));
                return;
              }
              context.fillStyle = "#f8fafc";
              context.fillRect(0, 0, sourceWidth, sourceHeight);
              context.drawImage(image, 0, 0, sourceWidth, sourceHeight);
              const data = context.getImageData(0, 0, sourceWidth, sourceHeight).data;
              const edges = new Uint8Array(sourceWidth * sourceHeight);
              for (let y = 0; y < sourceHeight; y++) {
                for (let x = 0; x < sourceWidth; x++) {
                  const index = (y * sourceWidth + x) * 4;
                  const red = data[index]!;
                  const green = data[index + 1]!;
                  const blue = data[index + 2]!;
                  let edge = 0;
                  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
                    const nx = x + dx;
                    const ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= sourceWidth || ny >= sourceHeight) continue;
                    const neighbour = (ny * sourceWidth + nx) * 4;
                    if (
                      Math.max(
                        Math.abs(red - data[neighbour]!),
                        Math.abs(green - data[neighbour + 1]!),
                        Math.abs(blue - data[neighbour + 2]!),
                      ) > threshold
                    ) {
                      edge = 1;
                      break;
                    }
                  }
                  edges[y * sourceWidth + x] = edge;
                }
              }
              const next: number[] = [];
              for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                  let hit = 0;
                  for (let dy = 0; dy < scale && !hit; dy++) {
                    for (let dx = 0; dx < scale; dx++) {
                      if (edges[(y * scale + dy) * sourceWidth + x * scale + dx]) {
                        hit = 1;
                        break;
                      }
                    }
                  }
                  next.push(hit);
                }
              }
              URL.revokeObjectURL(url);
              resolve(next);
            };
            image.onerror = () => reject(new Error("svg failed"));
            image.src = url;
          });
        },
        { width: MASK_WIDTH, height: MASK_HEIGHT, scale: SCALE, threshold: EDGE_THRESHOLD },
      );
      const filled = bits.reduce((sum, bit) => sum + bit, 0);
      if (filled < 120) throw new Error(`${item.title} outline is almost empty (${filled})`);
      masks[item.id] = pack(bits);
      console.log(item.id, filled);
    }
  } finally {
    await browser.close();
  }

  writeFileSync(
    output,
    JSON.stringify({ width: MASK_WIDTH, height: MASK_HEIGHT, [key]: masks }),
  );
  console.log(`wrote ${Object.keys(masks).length} outlines to ${output}`);
}
