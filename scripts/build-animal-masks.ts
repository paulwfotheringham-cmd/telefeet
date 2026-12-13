import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { ANIMALS } from "../lib/draw-the-animal/animals";
import { AnimalPicture } from "../app/draw-the-animal/animal-picture";

buildDrawMasks({
  items: ANIMALS,
  picture: (title) => createElement(AnimalPicture, { name: title }),
  output: "lib/draw-the-animal/masks.json",
  key: "animals",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
