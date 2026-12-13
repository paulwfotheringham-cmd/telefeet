import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { FEATURES } from "../lib/draw-the-geography/features";
import { GeographyPicture } from "../app/draw-the-geography/geography-picture";

buildDrawMasks({
  items: FEATURES,
  picture: (title) => createElement(GeographyPicture, { name: title }),
  output: "lib/draw-the-geography/masks.json",
  key: "features",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
