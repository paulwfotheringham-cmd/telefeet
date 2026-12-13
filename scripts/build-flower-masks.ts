import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { FLOWERS } from "../lib/draw-the-flower/flowers";
import { FlowerPicture } from "../app/draw-the-flower/flower-picture";

buildDrawMasks({
  items: FLOWERS,
  picture: (title) => createElement(FlowerPicture, { name: title }),
  output: "lib/draw-the-flower/masks.json",
  key: "flowers",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
