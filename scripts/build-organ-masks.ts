import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { ORGANS } from "../lib/draw-the-organ/organs";
import { OrganPicture } from "../app/draw-the-organ/organ-picture";

buildDrawMasks({
  items: ORGANS,
  picture: (title) => createElement(OrganPicture, { name: title }),
  output: "lib/draw-the-organ/masks.json",
  key: "organs",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
