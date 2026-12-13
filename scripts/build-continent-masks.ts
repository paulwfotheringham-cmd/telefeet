import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { CONTINENTS } from "../lib/draw-the-continent/continents";
import { ContinentPicture } from "../app/draw-the-continent/continent-picture";

buildDrawMasks({
  items: CONTINENTS,
  picture: (title) => createElement(ContinentPicture, { name: title }),
  output: "lib/draw-the-continent/masks.json",
  key: "continents",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
