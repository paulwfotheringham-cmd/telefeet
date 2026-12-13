import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { FOODS } from "../lib/draw-the-fast-food/foods";
import { FastFoodPicture } from "../app/draw-the-fast-food/fast-food-picture";

buildDrawMasks({
  items: FOODS,
  picture: (title) => createElement(FastFoodPicture, { name: title }),
  output: "lib/draw-the-fast-food/masks.json",
  key: "foods",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
