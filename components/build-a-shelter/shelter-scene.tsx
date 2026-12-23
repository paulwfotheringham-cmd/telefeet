"use client";

import { SHELTER_STAGES } from "@/lib/build-a-shelter/data";
import type { ShelterPlacement } from "@/lib/build-a-shelter/judge";

function poleNodes(x1: number, y1: number, x2: number, y2: number, parts: number) {
  return Array.from({ length: parts }, (_, index) => {
    const t = (index + 0.5) / parts;
    return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
  });
}

export type SceneSummary = {
  counts: number[];
  extras: {
    table: number;
    seat: number;
    storage: number;
    foundation: number;
  };
};

export function createEmptySceneSummary(): SceneSummary {
  return {
    counts: SHELTER_STAGES.map(() => 0),
    extras: { table: 0, seat: 0, storage: 0, foundation: 0 },
  };
}

/**
 * Summarise placements into the visual counts used by the build scene. Works
 * for committed builds, drafts and scout-flash snapshots alike.
 */
export function summarizeShelterPlacements(
  placements: ReadonlyArray<Pick<ShelterPlacement, "role" | "slotId" | "stage" | "itemId">>,
): SceneSummary {
  const summary = createEmptySceneSummary();
  const filled = SHELTER_STAGES.map(() => new Set<string>());
  for (const placement of placements) {
    if (placement.slotId) {
      for (const stage of SHELTER_STAGES) {
        if (stage.slots.some((slot) => slot.id === placement.slotId)) {
          filled[stage.index]!.add(placement.slotId);
          break;
        }
      }
      continue;
    }
    if (placement.role === "table" || placement.role === "seat" || placement.role === "storage" || placement.role === "foundation") {
      summary.extras[placement.role] += 1;
    }
  }
  summary.counts = filled.map((set) => set.size);
  return summary;
}

export type SceneAnimation = {
  stage: number;
  reveal: number;
  total: number;
};

function postArt(x: number, top: number, bottom: number, key: string) {
  const nodes = poleNodes(x, top, x, bottom, 4);
  return (
    <g key={key} className="shelter-pop">
      <line x1={x} y1={top} x2={x} y2={bottom} stroke="#66502a" strokeWidth="17" strokeLinecap="round" />
      <line x1={x} y1={top} x2={x} y2={bottom} stroke="#bf9b57" strokeWidth="11" strokeLinecap="round" />
      <line x1={x - 3} y1={top + 5} x2={x - 3} y2={bottom - 5} stroke="#f0dc9c" strokeOpacity=".65" strokeWidth="2.6" strokeLinecap="round" />
      {nodes.map((node, index) => (
        <path key={index} d={`M${node.x - 7} ${node.y} h14`} stroke="#6c552d" strokeWidth="2.4" strokeLinecap="round" />
      ))}
    </g>
  );
}

function floorBeamArt(
  beam: { x1: number; y1: number; x2: number; y2: number },
  index: number,
) {
  const nodes = poleNodes(beam.x1 + 16, beam.y1, beam.x2 - 16, beam.y2, 5);
  return (
    <g key={`floor-${index}`} className="shelter-pop">
      <line x1={beam.x1} y1={beam.y1 + 6} x2={beam.x2} y2={beam.y2 + 6} stroke="#3d3020" strokeOpacity=".28" strokeWidth="15" strokeLinecap="round" />
      <line x1={beam.x1} y1={beam.y1} x2={beam.x2} y2={beam.y2} stroke="#66502a" strokeWidth="17" strokeLinecap="round" />
      <line x1={beam.x1} y1={beam.y1} x2={beam.x2} y2={beam.y2} stroke="#c6a25b" strokeWidth="11" strokeLinecap="round" />
      <line x1={beam.x1 + 8} y1={beam.y1 - 3} x2={beam.x2 - 8} y2={beam.y2 - 3} stroke="#f1dc9b" strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round" />
      {nodes.map((node, nodeIndex) => (
        <g key={nodeIndex}>
          <line x1={node.x} y1={node.y - 8} x2={node.x} y2={node.y + 8} stroke="#6c552d" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

export function ShelterScene({
  summary,
  animation = null,
  className = "aspect-[16/10]",
  label = "Castaway shelter build site",
  flash = false,
}: {
  summary: SceneSummary;
  animation?: SceneAnimation | null;
  className?: string;
  label?: string;
  flash?: boolean;
}) {
  const counts = summary.counts.map((count, index) =>
    animation && animation.stage === index ? Math.max(0, Math.min(count, animation.reveal)) : count,
  );
  const floorCount = counts[0] ?? 0;
  const wallCount = counts[1] ?? 0;
  const roofFrameCount = counts[2] ?? 0;
  const thatchCount = counts[3] ?? 0;
  const lashingCount = counts[4] ?? 0;
  const { extras } = summary;

  const beams = [
    { x1: 636, y1: 612, x2: 964, y2: 612 },
    { x1: 620, y1: 630, x2: 980, y2: 630 },
    { x1: 604, y1: 648, x2: 996, y2: 648 },
    { x1: 588, y1: 666, x2: 1012, y2: 666 },
    { x1: 572, y1: 684, x2: 1028, y2: 684 },
  ];
  const posts = {
    frontLeft: { x: 596, top: 432, bottom: 686 },
    frontRight: { x: 1004, top: 432, bottom: 686 },
    backLeft: { x: 650, top: 366, bottom: 614 },
    backRight: { x: 950, top: 366, bottom: 614 },
  };
  const rafters = [
    { x1: 596, y1: 432, x2: 706, y2: 292 },
    { x1: 650, y1: 366, x2: 758, y2: 292 },
    { x1: 1004, y1: 432, x2: 894, y2: 292 },
    { x1: 950, y1: 366, x2: 842, y2: 292 },
  ];
  const lashingJoints = [
    { x: 596, y: 432 },
    { x: 1004, y: 432 },
    { x: 650, y: 366 },
    { x: 950, y: 366 },
  ];

  const thatchShapes = [
    {
      d: "M708 292 C658 300 620 354 588 434 C642 424 690 380 726 304 Z",
      vein: "M704 300 C662 322 628 368 600 424 M662 334 C652 356 640 380 628 404",
      fill: "#3F8050",
    },
    {
      d: "M736 288 C688 292 648 338 620 404 C670 396 714 352 752 302 Z",
      vein: "M728 294 C692 316 662 350 638 392 M682 321 C670 340 656 360 646 378",
      fill: "#4C9460",
    },
    {
      d: "M800 284 C764 298 734 350 718 416 C768 400 802 350 814 292 Z",
      vein: "M798 292 C776 320 752 356 734 396 M774 318 C764 338 752 360 742 380",
      fill: "#58A56B",
    },
    {
      d: "M864 288 C912 292 952 338 980 404 C930 396 886 352 848 302 Z",
      vein: "M872 294 C908 316 938 350 962 392 M918 321 C930 340 944 360 954 378",
      fill: "#4C9460",
    },
    {
      d: "M892 292 C942 300 980 354 1012 434 C958 424 910 380 874 304 Z",
      vein: "M896 300 C938 322 972 368 1000 424 M938 334 C948 356 960 380 972 404",
      fill: "#3F8050",
    },
  ];

  const castawayClass = animation
    ? `shelter-castaway shelter-castaway-stage-${animation.stage}`
    : "shelter-castaway shelter-castaway-idle";
  const showLadder = roofFrameCount > 0 || thatchCount > 0 || (animation ? animation.stage >= 2 : false);

  return (
    <div
      className={`relative overflow-hidden bg-[#0b536f] ${className}`}
      style={{
        backgroundImage: "url('/build-a-shelter/island-board.svg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <svg
        viewBox="0 0 1600 960"
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={label}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="shelter-pole" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#E4CE8C" />
            <stop offset=".5" stopColor="#BE9B55" />
            <stop offset="1" stopColor="#8F733C" />
          </linearGradient>
          <radialGradient id="shelter-ground" cx=".5" cy=".5" r=".5">
            <stop stopColor="#152F2C" stopOpacity=".42" />
            <stop offset="1" stopColor="#152F2C" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Grounding shadow for the whole site */}
        <ellipse cx="800" cy="698" rx="310" ry="54" fill="url(#shelter-ground)" />
        {floorCount === 0 && !animation ? (
          <g opacity=".55">
            <path d="M588 690h424" stroke="#FFF3C8" strokeWidth="5" strokeLinecap="round" strokeDasharray="14 18" />
            <path d="M640 704h320" stroke="#FFF3C8" strokeWidth="3" strokeLinecap="round" strokeDasharray="8 16" />
          </g>
        ) : null}

        {/* Foundation footings */}
        {Array.from({ length: Math.min(2, extras.foundation) }, (_, index) => (
          <g key={`footing-${index}`} className="shelter-pop">
            <path
              d={index === 0 ? "M554 700c1-13 15-21 29-17 11 3 18 12 16 22-12 8-32 8-45-5Z" : "M1012 700c-1-13 13-20 27-17 12 3 20 12 18 22-13 8-33 8-45-5Z"}
              fill="#7F8C86"
              stroke="#4D5B56"
              strokeWidth="4"
            />
            <path
              d={index === 0 ? "M568 692c8-4 18-4 26 0" : "M1024 692c8-4 18-4 26 0"}
              stroke="#CDD6CC"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Back posts (behind the floor) */}
        {wallCount >= 3 ? postArt(posts.backLeft.x, posts.backLeft.top, posts.backLeft.bottom, "post-back-left") : null}
        {wallCount >= 4 ? postArt(posts.backRight.x, posts.backRight.top, posts.backRight.bottom, "post-back-right") : null}

        {/* Floor beams */}
        {beams.slice(0, floorCount).map((beam, index) => floorBeamArt(beam, index))}

        {/* Front posts */}
        {wallCount >= 1 ? postArt(posts.frontLeft.x, posts.frontLeft.top, posts.frontLeft.bottom, "post-front-left") : null}
        {wallCount >= 2 ? postArt(posts.frontRight.x, posts.frontRight.top, posts.frontRight.bottom, "post-front-right") : null}

        {/* Roof ridge + rafters */}
        {roofFrameCount >= 1 ? (
          <g className="shelter-pop">
            <line x1="688" y1="292" x2="912" y2="292" stroke="#66502a" strokeWidth="15" strokeLinecap="round" />
            <line x1="688" y1="292" x2="912" y2="292" stroke="#C7A25B" strokeWidth="9" strokeLinecap="round" />
            <line x1="696" y1="288" x2="904" y2="288" stroke="#F0DC9C" strokeOpacity=".7" strokeWidth="2.4" strokeLinecap="round" />
            {[730, 770, 810, 850, 890].map((x) => (
              <path key={x} d={`M${x} 285v14`} stroke="#6C552D" strokeWidth="2.4" strokeLinecap="round" />
            ))}
          </g>
        ) : null}
        {rafters.slice(0, Math.max(0, roofFrameCount - 1)).map((rafter, index) => (
          <g key={`rafter-${index}`} className="shelter-pop">
            <line x1={rafter.x1} y1={rafter.y1} x2={rafter.x2} y2={rafter.y2} stroke="#66502a" strokeWidth="13" strokeLinecap="round" />
            <line x1={rafter.x1} y1={rafter.y1} x2={rafter.x2} y2={rafter.y2} stroke="#BE9A55" strokeWidth="8" strokeLinecap="round" />
            <line x1={rafter.x1 - 2} y1={rafter.y1 - 2} x2={rafter.x2 - 2} y2={rafter.y2 - 2} stroke="#F0DC9C" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}

        {/* Palm thatch */}
        {thatchShapes.slice(0, thatchCount).map((shape, index) => (
          <g key={`thatch-${index}`} className="shelter-pop">
            <path d={shape.d} fill={shape.fill} stroke="#225734" strokeWidth="3" strokeLinejoin="round" />
            <path d={shape.vein} stroke="#B7D98C" strokeOpacity=".62" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}

        {/* Lashings at the joints */}
        {lashingJoints.slice(0, lashingCount).map((joint, index) => (
          <g key={`lash-${index}`} className="shelter-pop" transform={`translate(${joint.x} ${joint.y})`}>
            <path d="M-13 5l26-10M-13 0l26-10M-13-5l26-10" stroke="#5B4025" strokeWidth="7" strokeLinecap="round" />
            <path d="M-13 5l26-10M-13 0l26-10M-13-5l26-10" stroke="#D4AA70" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M9-11c9 2 13 8 12 16M-10 8c-7 2-11 7-12 13" stroke="#8A633B" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}

        {/* Optional extras: work table, seats, dry storage crate */}
        {extras.seat > 0 ? (
          <g className="shelter-pop" transform="translate(474 686)">
            <ellipse cx="0" cy="8" rx="32" ry="7" fill="#0B2B33" opacity=".22" />
            <path d="M-28-10h56v20c0 7-12 12-28 12S-28 17-28 10v-20Z" fill="#A67545" stroke="#5F4025" strokeWidth="4" />
            <ellipse cx="0" cy="-10" rx="28" ry="10" fill="#D2A56D" stroke="#5F4025" strokeWidth="4" />
            <path d="M-17-10c7-4 23-4 30 0M-17 8c7 4 23 4 30 0" stroke="#E8C28F" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : null}
        {extras.seat > 1 ? (
          <g className="shelter-pop" transform="translate(424 670) scale(.82)">
            <ellipse cx="0" cy="8" rx="32" ry="7" fill="#0B2B33" opacity=".2" />
            <path d="M-28-10h56v20c0 7-12 12-28 12S-28 17-28 10v-20Z" fill="#9A6B3F" stroke="#5F4025" strokeWidth="4" />
            <ellipse cx="0" cy="-10" rx="28" ry="10" fill="#C89A62" stroke="#5F4025" strokeWidth="4" />
          </g>
        ) : null}
        {extras.table > 0 ? (
          <g className="shelter-pop" transform="translate(1104 664)">
            <ellipse cx="0" cy="24" rx="62" ry="12" fill="#0B2B33" opacity=".22" />
            <path d="M-50-12h100l10 12h-100z" fill="#9B6C40" stroke="#5F4025" strokeWidth="4" strokeLinejoin="round" />
            <path d="M-40 0L-44 28M40 0l4 28" stroke="#6A4829" strokeWidth="8" strokeLinecap="round" />
            <path d="M-40 0L-44 28M40 0l4 28" stroke="#B78654" strokeWidth="4" strokeLinecap="round" />
            <path d="M-40-5c22-4 52-4 80 0" stroke="#E7BD88" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : null}
        {extras.storage > 0 ? (
          <g className="shelter-pop" transform="translate(896 646)">
            <ellipse cx="0" cy="36" rx="42" ry="9" fill="#0B2B33" opacity=".24" />
            <rect x="-35" y="-28" width="70" height="58" rx="4" fill="#B9854E" stroke="#5F3F25" strokeWidth="4" />
            <rect x="-28" y="-21" width="56" height="44" rx="2" fill="#D3A66E" stroke="#8B6038" strokeWidth="2.5" />
            <path d="M-28-21L28 23M28-21L-28 23" stroke="#E8C18E" strokeWidth="7" strokeLinecap="round" />
            <path d="M-28-21L28 23M28-21L-28 23" stroke="#8B6038" strokeOpacity=".55" strokeWidth="2" />
            <path d="M-14 2h28v10h-28z" fill="#EBD8AE" stroke="#7C5B39" strokeWidth="2" />
          </g>
        ) : null}

        {/* Ladder for roof work */}
        {showLadder ? (
          <g opacity=".92">
            <path d="M1048 720 1008 384M1082 720 1042 384" stroke="#6A4A2B" strokeWidth="12" strokeLinecap="round" />
            <path d="M1048 720 1008 384M1082 720 1042 384" stroke="#C59A62" strokeWidth="6" strokeLinecap="round" />
            {Array.from({ length: 8 }, (_, index) => {
              const y = 690 - index * 40;
              const xLeft = 1044 - index * 4.8;
              const xRight = 1078 - index * 4.8;
              return <path key={index} d={`M${xLeft} ${y} L${xRight} ${y}`} stroke="#B88B56" strokeWidth="7" strokeLinecap="round" />;
            })}
          </g>
        ) : null}

        {/* The castaway */}
        <g transform="translate(760 704)">
          <ellipse cx="0" cy="4" rx="22" ry="6" fill="#0B2B33" opacity=".25" />
          <g className={castawayClass}>
            {/* Legs */}
            <path d="M-5-2 -3-30M5-2 3-30" stroke="#6C4B2E" strokeWidth="8" strokeLinecap="round" />
            <path d="M-8 0h8M2 0h8" stroke="#3E2B1D" strokeWidth="6" strokeLinecap="round" />
            {/* Torso + ragged shirt */}
            <path d="M-12-30 -10-58 Q0-62 10-58 L13-30 -13-30Z" fill="#B5523A" stroke="#6F2D20" strokeWidth="3" />
            <path d="M-12-32l5 5 4-5 5 5 4-5 5 5 3-5" fill="#D7B48D" stroke="#6F2D20" strokeWidth="2" strokeLinejoin="round" />
            {/* Back arm */}
            <path d="M-10-54 -21-42 -18-31" stroke="#D39A64" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {/* Head */}
            <circle cx="0" cy="-70" r="12" fill="#D7A06B" stroke="#7A4E31" strokeWidth="3" />
            <path d="M-12-74c1-10 8-15 15-14 7 1 11 6 11 13-5-5-10-5-15-3-5-2-8-1-11 4Z" fill="#3A2A1D" />
            <path d="M-9-64c4 3 10 3 15 0" stroke="#4B3422" strokeWidth="3" strokeLinecap="round" />
            <circle cx="-4.5" cy="-70" r="1.5" fill="#2E2118" />
            <circle cx="4" cy="-70" r="1.5" fill="#2E2118" />
            {/* Tool arm (animated) */}
            <g className="shelter-arm">
              <path d="M9-55 23-46 29-34" stroke="#D39A64" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M29-34 40-52" stroke="#7C5733" strokeWidth="5" strokeLinecap="round" />
              <path d="M35-55 47-48 36-43Z" fill="#8C9993" stroke="#4E5C57" strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      </svg>

      {flash ? <div className="pointer-events-none absolute inset-0 bg-cyan-100/[0.04]" /> : null}

      <style>{`
        .shelter-pop { animation: shelter-pop .32s ease-out both; }
        @keyframes shelter-pop {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        .shelter-castaway { transform-box: fill-box; transform-origin: 50% 100%; }
        .shelter-castaway-idle { animation: shelter-idle 2.6s ease-in-out infinite; }
        @keyframes shelter-idle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .shelter-castaway-stage-0 { animation: shelter-stage-0 4.2s ease-in-out both; }
        @keyframes shelter-stage-0 {
          0% { transform: translate(150px, -12px) rotate(-4deg); }
          25% { transform: translate(70px, -2px) rotate(-10deg); }
          55% { transform: translate(-50px, -2px) rotate(5deg); }
          80% { transform: translate(-170px, -2px) rotate(-8deg); }
          100% { transform: translate(-130px, 0) rotate(0); }
        }
        .shelter-castaway-stage-1 { animation: shelter-stage-1 3.8s ease-in-out both; }
        @keyframes shelter-stage-1 {
          0% { transform: translate(-200px, -4px) rotate(0); }
          35% { transform: translate(-70px, -2px) rotate(6deg); }
          70% { transform: translate(70px, -2px) rotate(-5deg); }
          100% { transform: translate(160px, 0) rotate(0); }
        }
        .shelter-castaway-stage-2 { animation: shelter-stage-2 4.4s ease-in-out both; }
        @keyframes shelter-stage-2 {
          0% { transform: translate(110px, -10px) rotate(0); }
          35% { transform: translate(185px, -118px) rotate(-5deg); }
          70% { transform: translate(160px, -128px) rotate(5deg); }
          100% { transform: translate(200px, -140px) rotate(0); }
        }
        .shelter-castaway-stage-3 { animation: shelter-stage-3 4.2s ease-in-out both; }
        @keyframes shelter-stage-3 {
          0% { transform: translate(200px, -140px) rotate(0); }
          30% { transform: translate(125px, -145px) rotate(-7deg); }
          65% { transform: translate(70px, -140px) rotate(6deg); }
          100% { transform: translate(150px, -142px) rotate(0); }
        }
        .shelter-castaway-stage-4 { animation: shelter-stage-4 4.2s ease-in-out both; }
        @keyframes shelter-stage-4 {
          0% { transform: translate(190px, -135px) rotate(0); }
          30% { transform: translate(70px, -8px) rotate(6deg); }
          65% { transform: translate(-150px, -6px) rotate(-7deg); }
          100% { transform: translate(30px, 0) rotate(0); }
        }
        .shelter-arm { transform-box: fill-box; transform-origin: 21% 18%; animation: shelter-arm-swing .5s ease-in-out infinite; }
        .shelter-castaway-idle .shelter-arm { animation-duration: 2.8s; animation-iteration-count: infinite; }
        @keyframes shelter-arm-swing {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(24deg); }
        }
      `}</style>
    </div>
  );
}
