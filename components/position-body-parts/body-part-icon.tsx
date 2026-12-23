"use client";

import type { CSSProperties } from "react";
import type { BodyPartId } from "@/lib/position-body-parts/data";

const CUSTOM_ICON_PARTS = new Set<BodyPartId>([
  "brain", "mandible", "hyoid", "nasal-bone", "nasal-septum", "ear-canal",
  "malleus", "incus", "stapes", "tympanic-membrane", "achilles-tendon", "trachea",
  "sacrum", "coccyx", "lungs", "heart", "liver", "stomach", "kidneys",
  "adrenal-glands", "thymus", "appendix", "rectum", "femur", "calcaneus", "metatarsals",
]);

const BONE_ICON_PARTS = new Set<BodyPartId>([
  "skull", "mandible", "hyoid", "nasal-bone", "clavicle", "scapula", "ribs", "sternum",
  "spine", "sacrum", "coccyx", "humerus", "radius", "ulna", "hand-bones", "pelvis",
  "femur", "patella", "tibia", "fibula", "calcaneus", "metatarsals", "foot-bones",
  "malleus", "incus", "stapes",
]);

export function BodyPartIcon({
  part,
  className = "",
  style,
}: {
  part: BodyPartId;
  className?: string;
  style?: CSSProperties;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      style={style}
      viewBox="0 0 72 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {part === "brain" ? (
        <g {...common}>
          <path d="M35 10c-5-7-16-5-18 4-8 0-12 9-7 15-6 7-2 17 7 18 2 9 12 12 19 6 6 6 17 3 19-6 9-1 13-11 7-18 5-7 1-15-7-15-2-9-13-11-19-4Z" fill="currentColor" fillOpacity=".2" strokeWidth="3" />
          <path d="M35 11v40M17 16c5 0 8 4 7 8m-14 8c5-2 10 1 11 6m5 10c-1-5 2-9 8-10M54 16c-5 0-8 4-7 8m14 8c-5-2-10 1-11 6m-5 10c1-5-2-9-8-10" strokeWidth="2.5" />
          <path d="M22 18c4 1 6 4 5 7m22-7c-4 1-6 4-5 7M14 35c4-1 7 1 8 5m28-5c-4-1-7 1-8 5" strokeWidth="2" opacity=".65" />
        </g>
      ) : null}
      {part === "mandible" ? (
        <g {...common}>
          <path d="M12 15c2-6 8-9 14-7 6 2 14 2 20 0 6-2 12 1 14 7l-4 18c-2 8-7 14-13 17l-3-10H32l-3 10c-6-3-11-9-13-17l-4-18Z" fill="currentColor" fillOpacity=".22" strokeWidth="3" />
          <path d="M18 29c7 5 29 5 36 0m-28 3 2 7m8-7v8m8-8-2 7m-20-24 2 8m28-8-2 8" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "hyoid" ? (
        <g {...common}>
          <path d="M11 25c7-8 15-10 25-8 10-2 18 0 25 8-5 8-14 12-25 10-11 2-20-2-25-10Z" fill="currentColor" fillOpacity=".25" strokeWidth="3" />
          <path d="M18 25c5 4 11 5 18 4 7 1 13 0 18-4" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "nasal-bone" ? (
        <g {...common}>
          <path d="M29 9c-2 8-3 15-3 22l7 8-4 14m14-44c2 8 3 15 3 22l-7 8 4 14" strokeWidth="5" />
          <path d="M26 30c6 4 14 4 20 0" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "nasal-septum" ? (
        <g {...common}>
          <path d="M35 8c-2 10-1 18 2 25 3 8 3 15 0 23" strokeWidth="7" />
          <path d="M20 17c5-4 9-5 14-4m4 0c5-1 9 0 14 4M20 45c7 5 25 5 32 0" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "ear-canal" ? (
        <g {...common}>
          <path d="M13 30c0-14 10-22 23-22s23 8 23 22c0 11-7 14-13 18-5 3-7 7-7 11H25c0-10 4-17 12-22 6-4 9-6 9-11 0-6-4-10-10-10s-10 4-10 10" strokeWidth="5" />
          <path d="M29 27c4-5 11-4 14 0 3 5-1 10-6 13-5 3-8 7-8 12" strokeWidth="3" />
        </g>
      ) : null}
      {part === "malleus" ? (
        <g {...common}>
          <path d="M18 14c6-4 14-2 17 4l5 8 13 3c6 1 9 6 6 11-2 4-6 5-11 3l-13-7-8 13c-3 5-8 6-12 3-4-3-4-8-1-12l9-13-7-7c-3-3-2-7 2-9Z" fill="currentColor" fillOpacity=".22" strokeWidth="3" />
          <path d="m25 26 15 4m-9 5-7 10" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "incus" ? (
        <g {...common}>
          <path d="M14 16c6-5 15-4 19 2l6 10 16-2c5 0 8 4 7 8-1 4-5 6-10 5l-16-2-6 14c-2 5-7 7-11 5-5-2-6-7-4-11l7-15-10-6c-4-2-4-6-1-8Z" fill="currentColor" fillOpacity=".22" strokeWidth="3" />
          <circle cx="34" cy="27" r="4" fill="currentColor" fillOpacity=".4" />
        </g>
      ) : null}
      {part === "stapes" ? (
        <g {...common}>
          <path d="M17 15c7-5 15-2 17 5l2 8 14 3c7 2 10 7 8 12-2 5-7 6-13 3l-12-7-9 14c-3 4-8 5-12 2-4-3-4-8-1-12l8-12-5-7c-3-4-1-8 3-9Z" strokeWidth="3.5" />
          <path d="M36 28c6-8 17-6 18 2 2 8-7 13-15 9l-7 6" strokeWidth="3.5" />
        </g>
      ) : null}
      {part === "tympanic-membrane" ? (
        <g {...common}>
          <ellipse cx="36" cy="32" rx="22" ry="25" fill="currentColor" fillOpacity=".2" strokeWidth="3" />
          <path d="M21 39c7-12 21-18 31-17m-30 6c8-3 17-3 26 1m-21 17c8-5 16-7 24-6" strokeWidth="2" />
          <circle cx="36" cy="32" r="3" fill="currentColor" />
        </g>
      ) : null}
      {part === "achilles-tendon" ? (
        <g {...common}>
          <path d="M25 8c4 13 6 20 5 28-1 7-7 12-8 18m25-46c-4 13-6 20-5 28 1 7 7 12 8 18" strokeWidth="5" />
          <path d="M26 54c5 3 15 4 20 0M24 59c7 4 17 4 24 0" strokeWidth="3" />
          <path d="M31 19h10m-11 7h12m-12 7h12" strokeWidth="2" />
        </g>
      ) : null}
      {part === "trachea" ? (
        <g {...common}>
          <path d="M29 8v36c0 6 3 10 7 10s7-4 7-10V8" strokeWidth="5" />
          <path d="M27 15h18m-18 7h18m-18 7h18m-18 7h18m-14 8 14 8m0-8-14 8" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "sacrum" ? (
        <g {...common}>
          <path d="M20 10c8-5 24-5 32 0l7 21c-6 14-15 22-23 27-8-5-17-13-23-27l7-21Z" fill="currentColor" fillOpacity=".22" strokeWidth="3" />
          <path d="M26 17h20m-23 9h26m-20 9h14m-10 9h6" strokeWidth="2.5" />
          <g fill="currentColor" stroke="none"><circle cx="29" cy="21" r="1.8"/><circle cx="43" cy="21" r="1.8"/><circle cx="28" cy="29" r="1.8"/><circle cx="44" cy="29" r="1.8"/><circle cx="31" cy="37" r="1.8"/><circle cx="41" cy="37" r="1.8"/></g>
        </g>
      ) : null}
      {part === "coccyx" ? (
        <g {...common}>
          <path d="M22 10c10-4 20 0 24 9 4 8 2 15-5 19-4 3-5 8-3 13-8 1-15-3-15-10 0-5 3-9 7-12 5-4 4-10-1-12-3-1-6 0-9 2l2-9Z" fill="currentColor" fillOpacity=".2" strokeWidth="3" />
          <path d="M25 14c7 1 11 5 11 10m-8 9c5 0 8 3 8 7" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "lungs" ? (
        <g {...common}>
          <path d="M33 8v22c-4-8-8-13-13-11-7 3-11 17-11 27 0 8 7 11 15 7 7-4 11-11 12-20m1-25v22c4-8 8-13 13-11 7 3 11 17 11 27 0 8-7 11-15 7-7-4-11-11-12-20" fill="currentColor" fillOpacity=".18" strokeWidth="3" />
          <path d="M36 9v35m-2-13-9 10m11-10 9 10M24 28l-4 15m28-15 4 15" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "heart" ? (
        <g {...common}>
          <path d="M36 54 13 32C2 21 9 8 21 9c7 0 12 5 15 11 3-6 8-11 15-11 12-1 19 12 8 23L36 54Z" fill="currentColor" fillOpacity=".25" strokeWidth="3" />
          <path d="M36 20v31m0-19 9-7m-9 17-8-7m8-18 6-7m3 18h8" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "liver" ? (
        <g {...common}>
          <path d="M9 29c4-13 16-19 31-17 9 1 17 6 23 14 2 3 0 7-3 10-7 8-19 14-32 15-12 1-21-3-22-10-1-4 0-8 3-12Z" fill="currentColor" fillOpacity=".23" strokeWidth="3" />
          <path d="M39 14c-2 10-2 18 1 25 2 5 6 8 12 9M24 23c7 3 11 8 12 15" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "stomach" ? (
        <g {...common}>
          <path d="M27 8c3 7 2 14-2 20-5 8-10 12-10 20 0 8 7 11 15 10 17-1 29-13 29-26 0-8-5-14-13-15-6-1-9 2-12 7-3-4-3-10-2-16" fill="currentColor" fillOpacity=".2" strokeWidth="3" />
          <path d="M28 18c-1 8 1 13 7 16 6 3 8 9 4 16m-13-5c6-1 12 0 17 4m-17-19c5 1 9 4 11 8" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "kidneys" ? (
        <g {...common}>
          <path d="M25 12c-8-5-16 1-17 11-2 13 4 27 13 29 8 2 12-6 11-16-1-8-2-19-7-24Zm22 0c8-5 16 1 17 11 2 13-4 27-13 29-8 2-12-6-11-16 1-8 2-19 7-24Z" fill="currentColor" fillOpacity=".21" strokeWidth="3" />
          <path d="M31 33c5 2 5 8 5 13m5-13c-5 2-5 8-5 13M21 25c-1 7 1 12 5 15m25-15c1 7-1 12-5 15" strokeWidth="2.5" />
          <path d="M34 45 30 55m8-10 4 10" strokeWidth="2" />
        </g>
      ) : null}
      {part === "adrenal-glands" ? (
        <g {...common}>
          <path d="M8 29c4-12 12-19 22-20 2 10-3 20-12 25-5 3-9 1-10-5Zm56 0C60 17 52 10 42 9c-2 10 3 20 12 25 5 3 9 1 10-5Z" fill="currentColor" fillOpacity=".28" strokeWidth="3" />
          <path d="M18 34 31 51m36-17L54 51" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "thymus" ? (
        <g {...common}>
          <path d="M36 55C23 47 12 37 12 25c0-9 7-14 14-12 5 1 8 5 10 10 2-5 5-9 10-10 7-2 14 3 14 12 0 12-11 22-24 30Z" fill="currentColor" fillOpacity=".28" strokeWidth="3" />
          <path d="M36 24v24m0-11c-5-4-10-5-15-4m15 4c5-4 10-5 15-4" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "appendix" ? (
        <g {...common}>
          <path d="M17 13c-6 0-9 5-9 11v15c0 6 4 10 10 10h17V37H20V24h30v15c0 7-4 11-11 11h-8v6h10c10 0 16-6 16-16V24c0-7-4-11-11-11H17Z" fill="currentColor" fillOpacity=".16" strokeWidth="3" />
          <path d="M20 24h30m-30 13h13m4 0h13M35 13v11m-5 13v12m16-25v13" strokeWidth="2.5" />
          <path d="M24 50c-2 3-2 6 1 8 3 2 6 0 6-3v-4" strokeWidth="3" />
        </g>
      ) : null}
      {part === "rectum" ? (
        <g {...common}>
          <path d="M18 12c0 12 4 18 18 18s18-6 18-18m-36 18v12c0 8 6 13 13 13h10c7 0 13-5 13-13V30" strokeWidth="6" />
          <path d="M27 15v8m9-8v8m9-8v8M31 42v8m10-8v8" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "femur" ? (
        <g {...common}>
          <path d="M23 13c-5-3-11-1-13 4-3 5-1 11 4 14l22 10 22-10c5-3 7-9 4-14-2-5-8-7-13-4l-13 7-13-7Z" fill="currentColor" fillOpacity=".3" strokeWidth="3" />
          <path d="M26 23 46 51m-20 1c-5 3-7 9-4 14 3 5 9 7 14 4l13-8 13 8c5 3 11 1 14-4 3-5 1-11-4-14L36 41" transform="translate(-8 -4) scale(.92)" fill="currentColor" fillOpacity=".16" strokeWidth="3" />
          <path d="m25 25 21 27" strokeWidth="4" />
        </g>
      ) : null}
      {part === "calcaneus" ? (
        <g {...common}>
          <path d="M22 10c6-3 15-2 20 3l8 13c4 7 11 11 12 18 2 9-5 14-14 11L23 47c-8-3-12-10-10-18l3-12c1-3 3-5 6-7Z" fill="currentColor" fillOpacity=".24" strokeWidth="3" />
          <path d="M25 19c8 2 13 8 15 15m-17 1 17 2m4 8 10 5" strokeWidth="2.5" />
        </g>
      ) : null}
      {part === "metatarsals" ? (
        <g {...common}>
          <path d="M12 16c3-4 7-5 10-2l8 11 3-18c1-5 8-5 9 0l1 18 8-15c3-5 10-2 8 4l-9 23c-2 6-8 9-15 8l-14-2c-8-1-12-7-11-14l2-13Z" fill="currentColor" fillOpacity=".22" strokeWidth="3" />
          <path d="m22 18 11 22m9-23-1 22m17-18-11 20m-26-8 34 3" strokeWidth="2.5" />
        </g>
      ) : null}
      {!CUSTOM_ICON_PARTS.has(part) && BONE_ICON_PARTS.has(part) ? (
        <g {...common}>
          <path
            d="M19 11c-6-4-13 0-13 7 0 5 4 9 9 10l22 10 20-10c5-2 9-6 9-11 0-8-8-11-14-6l-15 9-18-9Zm15 16 16 25c-1 7 4 12 10 12 6 0 10-5 9-11-1-5-5-8-10-9L40 19"
            fill="currentColor"
            fillOpacity=".22"
            strokeWidth="3"
          />
          <path d="m25 21 22 12m-5-8 9-5m-4 23 10 8" strokeWidth="2.5" />
        </g>
      ) : null}
      {!CUSTOM_ICON_PARTS.has(part) && !BONE_ICON_PARTS.has(part) ? (
        <g {...common}>
          <path
            d="M36 8c-8 0-12 7-11 14-10-3-18 4-17 14 1 11 11 14 19 10 2 8 8 13 16 10 7-3 9-11 7-17 9-1 14-8 11-17-2-8-10-11-18-7-1-4-4-7-7-7Z"
            fill="currentColor"
            fillOpacity=".22"
            strokeWidth="3"
          />
          <path d="M20 31c8-6 16-6 24 0m-21 9c8-5 17-5 25 0m-15-23v35m14-28 8-7" strokeWidth="2.5" />
        </g>
      ) : null}
    </svg>
  );
}
