import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { LANDMARKS } from "../lib/draw-the-landmark/landmarks";
import { LandmarkPicture } from "../app/draw-the-landmark/landmark-picture";

buildDrawMasks({
  items: LANDMARKS,
  picture: (title) => createElement(LandmarkPicture, { name: title }),
  output: "lib/draw-the-landmark/masks.json",
  key: "landmarks",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
