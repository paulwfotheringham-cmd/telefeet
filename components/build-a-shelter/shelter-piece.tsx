"use client";

import { useId } from "react";

import type { ShelterItemId } from "@/lib/build-a-shelter/data";

/**
 * Detailed transparent cut-out artwork for every build material. Nothing here
 * paints a card or square behind the piece: it is a drop-in SVG cutout.
 */
export function ShelterPiece({
  kind,
  className = "",
  title,
}: {
  kind: ShelterItemId;
  className?: string;
  title?: string;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const bamboo = `bamboo-${uid}`;
  const wood = `wood-${uid}`;
  const leaf = `leaf-${uid}`;
  const tarp = `tarp-${uid}`;

  const leaflets = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    const x = 22 + t * 170;
    const y = 35 - t * 9;
    const lift = 18 - Math.sin(t * Math.PI) * 7;
    const drop = 13 - Math.sin(t * Math.PI) * 4;
    return {
      top: `M${x} ${y} Q${x + 7} ${y - lift * 1.4} ${x + 16} ${y - lift} Q${x + 11} ${y - lift * 0.3} ${x + 4} ${y + 1}Z`,
      bottom: `M${x + 3} ${y + 2} Q${x + 9} ${y + drop * 1.3} ${x + 19} ${y + drop} Q${x + 13} ${y + drop * 0.25} ${x + 7} ${y + 2}Z`,
    };
  });

  return (
    <svg
      viewBox="0 0 220 60"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      {kind === "bamboo" ? (
        <>
          <defs>
            <linearGradient id={bamboo} x1="0" y1="22" x2="0" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D8C27A" />
              <stop offset=".5" stopColor="#B39A55" />
              <stop offset="1" stopColor="#7D6737" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="46" rx="98" ry="6" fill="#0B2B33" opacity=".18" />
          <rect x="7" y="22" width="206" height="16" rx="8" fill="url(#bamboo)" stroke="#66542D" strokeWidth="2" />
          <path d="M14 26h192" stroke="#F2E1A7" strokeOpacity=".65" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 35c42 2 111 2 191 0" stroke="#5F4D28" strokeOpacity=".45" strokeWidth="1.6" />
          {[40, 77, 114, 151, 188].map((x) => (
            <g key={x}>
              <rect x={x - 2.5} y="20.5" width="5" height="19" rx="2.2" fill="#8C753F" stroke="#5F4D28" strokeWidth="1.2" />
              <path d={`M${x} 22v16`} stroke="#E9D797" strokeOpacity=".75" strokeWidth="1.1" />
            </g>
          ))}
          <path d="M199 23c7-7 14-8 18-4-3 6-9 9-16 7" fill="#5D9656" stroke="#31673D" strokeWidth="1.4" />
          <ellipse cx="9" cy="30" rx="3" ry="8" fill="#9C8448" stroke="#5F4D28" strokeWidth="1.4" />
        </>
      ) : null}

      {kind === "palm-leaves" ? (
        <>
          <defs>
            <linearGradient id={leaf} x1="30" y1="8" x2="185" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6DB26E" />
              <stop offset=".55" stopColor="#3F8650" />
              <stop offset="1" stopColor="#245C3C" />
            </linearGradient>
          </defs>
          <ellipse cx="112" cy="48" rx="90" ry="5" fill="#0B2B33" opacity=".16" />
          {leaflets.map((pair, index) => (
            <g key={index}>
              <path d={pair.top} fill="#4C9660" stroke="#2C6842" strokeWidth=".8" />
              <path d={pair.bottom} fill="url(#leaf)" stroke="#245836" strokeWidth=".8" />
            </g>
          ))}
          <path d="M9 39C58 33 143 27 213 24" stroke="#8B7845" strokeWidth="5" strokeLinecap="round" />
          <path d="M10 37C62 31 143 25 213 22" stroke="#D9C98F" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M20 36c42-4 116-7 183-9" stroke="#3B7B4B" strokeOpacity=".65" strokeWidth="1.2" />
          <path d="M17 37c10-2 14-5 19-9M178 25c12-1 21 0 30 3" stroke="#2E6842" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ) : null}

      {kind === "twine" ? (
        <>
          <defs>
            <linearGradient id={wood} x1="70" y1="10" x2="150" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D6B07A" />
              <stop offset="1" stopColor="#8B6339" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="51" rx="43" ry="5" fill="#0B2B33" opacity=".16" />
          <path d="M70 31c0-12 18-22 40-22s40 10 40 22-18 21-40 21-40-9-40-21Z" fill="none" stroke="#7D5A35" strokeWidth="9" />
          <path d="M70 31c0-12 18-22 40-22s40 10 40 22-18 21-40 21-40-9-40-21Z" fill="none" stroke="#C79F65" strokeWidth="5" />
          <path d="M79 32c0-8 14-15 31-15s31 7 31 15-14 15-31 15-31-7-31-15Z" fill="none" stroke="#8B6339" strokeWidth="6" />
          <path d="M79 32c0-8 14-15 31-15s31 7 31 15-14 15-31 15-31-7-31-15Z" fill="none" stroke="#E0BD82" strokeWidth="2.5" />
          <path d="M69 33c-13 3-23 8-29 16M145 20c14-5 24-4 33 2" stroke="#8B6339" strokeWidth="5" strokeLinecap="round" />
          <path d="M69 33c-13 3-23 8-29 16M145 20c14-5 24-4 33 2" stroke="#D2AC74" strokeWidth="2" strokeLinecap="round" />
          <path d="M90 25l6 15m10-20 4 20m12-17 1 19m12-12-4 14" stroke="#6F4E2D" strokeOpacity=".55" strokeWidth="1.3" />
        </>
      ) : null}

      {kind === "plastic-sheet" ? (
        <>
          <defs>
            <linearGradient id={tarp} x1="20" y1="8" x2="198" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9FE3EA" stopOpacity=".82" />
              <stop offset=".5" stopColor="#4AA6C4" stopOpacity=".78" />
              <stop offset="1" stopColor="#237A9D" stopOpacity=".86" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="50" rx="95" ry="5" fill="#0B2B33" opacity=".16" />
          <path d="M14 15c24-7 38 2 60-2s38-8 60-2 38 9 72 3v33c-25 6-42-2-66 2s-40 6-66 1-36-7-60-1V15Z" fill={`url(#${tarp})`} stroke="#1C6986" strokeWidth="2" />
          <path d="M14 15c24-7 38 2 60-2s38-8 60-2 38 9 72 3" stroke="#D9F7F2" strokeOpacity=".75" strokeWidth="2" />
          <path d="M43 17c4 13 12 23 24 33m33-36c6 15 2 25-7 35m42-37c9 11 16 19 28 33m25-31c1 10-3 19-10 28" stroke="#D5F4EF" strokeOpacity=".55" strokeWidth="1.6" />
          <path d="M73 20c-3 11-2 20 4 28m62-27c3 12 7 20 16 26" stroke="#1A5E7B" strokeOpacity=".45" strokeWidth="1.4" />
          <circle cx="35" cy="21" r="2" fill="#F3FBF6" opacity=".8" />
          <circle cx="170" cy="39" r="1.8" fill="#F3FBF6" opacity=".7" />
        </>
      ) : null}

      {kind === "driftwood" ? (
        <>
          <ellipse cx="110" cy="50" rx="96" ry="6" fill="#0B2B33" opacity=".18" />
          <path d="M8 31c3-9 12-13 25-12l38 2 27-8c15-4 30 1 43 5l35 4c10 1 17 6 17 13 0 8-8 12-20 13l-49 3-31 5c-15 2-26-1-40-3l-35-1C14 51 4 43 8 31Z" fill="#9B6C43" stroke="#5F4027" strokeWidth="2.2" />
          <path d="M18 30c12-6 27-6 43-4l47 3 39-8c14-2 27 2 40 7l15 4" stroke="#D0A274" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 41c18 2 30 1 45-1l33 3 45 1 42-3" stroke="#6D472B" strokeOpacity=".65" strokeWidth="2" />
          <path d="M43 29c3-4 10-5 14-2 4 3 2 8-3 9-6 1-13-3-11-7Zm58-6c4-3 10-2 12 2 2 4-2 8-7 7-5 0-8-5-5-9Zm52 11c3-3 8-2 10 1 2 3-1 6-5 6-4 0-7-4-5-7Z" fill="#7A5233" stroke="#5C3D24" strokeWidth="1.3" />
          <path d="M164 28c8-8 17-10 26-6l-3 9c-6-2-12-1-18 3M19 35c-5 2-9 6-11 11l8 2c2-4 5-7 9-9" fill="#B88758" stroke="#5F4027" strokeWidth="1.8" />
          <path d="M60 22c4-2 9-1 12 1m70 2c4-2 8-1 11 2" stroke="#E3BE91" strokeOpacity=".7" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : null}

      {kind === "stones" ? (
        <>
          <ellipse cx="110" cy="51" rx="66" ry="6" fill="#0B2B33" opacity=".18" />
          <path d="M49 42c-1-10 8-18 21-18 10 0 17 5 20 12 6-10 20-15 34-12 13 3 21 11 22 20-8 6-22 8-37 6-14 4-34 4-48 1-8 0-12-4-12-9Z" fill="#7D8A85" stroke="#4F5E59" strokeWidth="2.2" />
          <path d="M57 35c6-7 17-8 26-4M94 32c9-8 22-10 33-5 6 3 10 7 12 12" stroke="#C5D0C7" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M79 45c6-3 14-4 22-2m26-5c6 1 11 0 16-3" stroke="#56645F" strokeOpacity=".7" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M63 26c5-6 14-9 22-7 8 2 13 8 14 15-9 4-22 4-31 0-3-2-5-5-5-8Z" fill="#99A6A0" stroke="#53625D" strokeWidth="1.8" />
          <path d="M137 40c2-9 11-15 22-14 8 1 14 6 15 13-8 4-18 5-27 3l-10-2Z" fill="#6F7D78" stroke="#4F5E59" strokeWidth="1.8" />
        </>
      ) : null}

      {kind === "plank" ? (
        <>
          <defs>
            <linearGradient id={wood} x1="0" y1="17" x2="0" y2="46" gradientUnits="userSpaceOnUse">
              <stop stopColor="#D8A870" />
              <stop offset=".55" stopColor="#B37A45" />
              <stop offset="1" stopColor="#825630" />
            </linearGradient>
          </defs>
          <ellipse cx="110" cy="48" rx="98" ry="6" fill="#0B2B33" opacity=".18" />
          <path d="M8 18 203 13l9 8-3 22-196 5-8-8 3-22Z" fill={`url(#${wood})`} stroke="#684524" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M9 18 17 26l194-5M17 26l-2 22" stroke="#E7BD88" strokeOpacity=".7" strokeWidth="2" />
          <path d="M37 24c29-3 55-1 82-3m12 14c28-2 47-3 69-4M43 39c25 1 47-2 70-2" stroke="#7E542F" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
          <path d="M59 30c8-3 15-2 21 1m46 3c6-2 13-2 18 0" stroke="#F1D0A0" strokeOpacity=".65" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="19" cy="24" r="1.8" fill="#4F331C" />
          <circle cx="196" cy="21" r="1.8" fill="#4F331C" />
          <circle cx="15" cy="41" r="1.8" fill="#4F331C" />
          <circle cx="197" cy="37" r="1.8" fill="#4F331C" />
        </>
      ) : null}

      {kind === "crate" ? (
        <>
          <ellipse cx="110" cy="53" rx="55" ry="5" fill="#0B2B33" opacity=".2" />
          <rect x="67" y="10" width="88" height="40" rx="2.5" fill="#B9854E" stroke="#5F3F25" strokeWidth="2.2" />
          <rect x="72" y="15" width="78" height="30" rx="1.5" fill="#D2A56D" stroke="#8B6038" strokeWidth="1.4" />
          <path d="M79 15v30m15-30v30m16-30v30m16-30v30m16-30v30" stroke="#8B6038" strokeOpacity=".6" strokeWidth="1.3" />
          <path d="M72 15l78 30m0-30-78 30" stroke="#E6BF8B" strokeOpacity=".75" strokeWidth="4.2" />
          <path d="M72 15l78 30m0-30-78 30" stroke="#8B6038" strokeOpacity=".5" strokeWidth="1.2" />
          {[71, 146].map((x) => [14, 43].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#5A3B22" />))}
          <path d="M91 35h41v9H91z" fill="#E8D3A8" stroke="#7C5B39" strokeWidth="1.2" />
          <path d="M96 39h31" stroke="#7C5B39" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : null}

      {kind === "cup" ? (
        <>
          <ellipse cx="110" cy="52" rx="34" ry="5" fill="#0B2B33" opacity=".18" />
          <path d="M78 18h64v26c0 6-14 12-32 12S78 50 78 44V18Z" fill="#D8F0F2" stroke="#4F9FB2" strokeWidth="2.2" />
          <ellipse cx="110" cy="18" rx="32" ry="9" fill="#BFE7EC" stroke="#4F9FB2" strokeWidth="2" />
          <path d="M142 24c16 0 22 8 20 18-2 9-11 12-20 9" fill="none" stroke="#4F9FB2" strokeWidth="4" strokeLinecap="round" />
          <path d="M92 28c10-3 26-3 36 0M90 40c12 3 28 3 40 0" stroke="#FFFFFF" strokeOpacity=".65" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M98 34h24" stroke="#7DBBC8" strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : null}

      {kind === "food" ? (
        <>
          <ellipse cx="110" cy="52" rx="62" ry="6" fill="#0B2B33" opacity=".18" />
          <path d="M62 34c-4-16 8-26 22-24 4-12 18-16 28-8 10-8 24-4 28 8 14-2 26 8 22 24-4 14-18 18-32 14-6 6-14 9-22 9s-16-3-22-9c-14 4-28 0-24-14Z" fill="#F2C56B" stroke="#9A6A2F" strokeWidth="2.2" />
          <path d="M80 30c6-8 16-10 24-4m24-2c6-6 16-6 22 2m-40 12c8 4 20 4 28 0" stroke="#FFE7A8" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
          <path d="M108 18l4-12m-2 0c6-4 14-3 18 2" stroke="#6F9A45" strokeWidth="3" strokeLinecap="round" />
          <circle cx="92" cy="36" r="3" fill="#D98A4B" />
          <circle cx="128" cy="38" r="3" fill="#D98A4B" />
        </>
      ) : null}
    </svg>
  );
}
