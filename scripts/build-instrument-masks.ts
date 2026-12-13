import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { INSTRUMENTS } from "../lib/draw-the-instrument/instruments";
import { InstrumentPicture } from "../app/draw-the-instrument/instrument-picture";

buildDrawMasks({
  items: INSTRUMENTS,
  picture: (title) => createElement(InstrumentPicture, { name: title }),
  output: "lib/draw-the-instrument/masks.json",
  key: "instruments",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
