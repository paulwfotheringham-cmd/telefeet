import { createElement } from "react";
import { buildDrawMasks } from "./draw-mask-builder";
import { COUNTRIES } from "../lib/draw-the-country/countries";
import { CountryPicture } from "../app/draw-the-country/country-picture";

buildDrawMasks({
  items: COUNTRIES,
  picture: (title) => createElement(CountryPicture, { name: title }),
  output: "lib/draw-the-country/masks.json",
  key: "countries",
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
