import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { APPLIANCES } from "../lib/draw-the-appliance/appliances";
import { AppliancePicture } from "../app/draw-the-appliance/appliance-picture";

buildDrawMasks({
  items: APPLIANCES,
  picture: (title) => createElement(AppliancePicture, { name: title }),
  output: "lib/draw-the-appliance/masks.json",
  key: "appliances",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
