import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { CREATURES } from "../lib/draw-the-myth/creatures";
import { MythPicture } from "../app/draw-the-myth/myth-picture";

buildDrawMasks({
  items: CREATURES,
  picture: (title) => createElement(MythPicture, { name: title }),
  output: "lib/draw-the-myth/masks.json",
  key: "creatures",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
