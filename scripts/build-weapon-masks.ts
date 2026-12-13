import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { WEAPONS } from "../lib/draw-the-weapon/weapons";
import { WeaponPicture } from "../app/draw-the-weapon/weapon-picture";

buildDrawMasks({
  items: WEAPONS,
  picture: (title) => createElement(WeaponPicture, { name: title }),
  output: "lib/draw-the-weapon/masks.json",
  key: "weapons",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
